"""Client Reply Loop parser & Contradiction Detector for BriefReady.

Handles replies like:
    "1B, 2A, actually we do need user login"
    "1B - 2 weeks works, 3A, also let's add a payment gateway"

Key guarantees:
1. Never stores a bare option letter like "B" alone. Always stores structured
   evidence: Original Question + Chosen Option Text + Client's Reply snippet.
2. Detects direct contradictions against the original request (especially when
   the original explicitly excluded a feature like "no login needed" and the
   reply now requests it, or reverses payment/blog/admin/deadline decisions).
"""

from __future__ import annotations

import re
import uuid
from datetime import datetime, timezone
from typing import Dict, List, Optional, Tuple

from schemas import (
    ApplyReplyResponse,
    BriefItem,
    BriefResponse,
    ContradictionFlag,
    EvidenceRecord,
)
from verifier import compute_stats, detect_negation, detect_tentative


def _short_id(prefix: str = "ctr") -> str:
    return f"{prefix}_{uuid.uuid4().hex[:8]}"


# Topics watched for contradictions between original request and client reply
CONTRADICTION_TOPICS: Tuple[Dict[str, str], ...] = (
    {
        "topic": "Authentication / Login",
        "pattern": r"\b(?:user\s+)?(?:login|log-in|sign[\s-]?in|sign[\s-]?up|accounts?|authentication|auth)\b",
    },
    {
        "topic": "Payment Gateway",
        "pattern": r"\b(?:payment\s+gateway|payments?|checkout|stripe|razorpay|billing|online\s+pay)\b",
    },
    {
        "topic": "Admin Panel / CMS",
        "pattern": r"\b(?:admin\s+(?:panel|dashboard|portal)|cms|backend\s+editor)\b",
    },
    {
        "topic": "Blog / Content Section",
        "pattern": r"\b(?:blog|news\s+section|articles\s+section)\b",
    },
    {
        "topic": "Mobile App Version",
        "pattern": r"\b(?:mobile\s+app|ios\s+app|android\s+app)\b",
    },
    {
        "topic": "User Reviews / Ratings",
        "pattern": r"\b(?:reviews?|ratings?|comments?\s+section)\b",
    },
    {
        "topic": "Dark Mode",
        "pattern": r"\bdark\s+mode\b",
    },
)

AFFIRMATIVE_RE = re.compile(
    r"\b(?:actually|need|want|include|add|require|yes|do\s+need|must\s+have|let'?s\s+add|changed\s+our\s+mind)\b",
    re.I,
)


def _split_reply_segments(reply_text: str) -> List[str]:
    return [seg.strip() for seg in re.split(r"[,;\n]+", reply_text) if seg.strip()]


def detect_contradictions(
    source_text: str,
    reply_text: str,
    items: List[BriefItem],
) -> List[ContradictionFlag]:
    """Compare client reply clauses against original exclusions/requirements."""
    found: List[ContradictionFlag] = []
    source_clauses = [c.strip() for c in re.split(r"[,;\n.!?]+", source_text) if c.strip()]
    reply_clauses = _split_reply_segments(reply_text)
    seen_topics: set[str] = set()

    for spec in CONTRADICTION_TOPICS:
        topic = spec["topic"]
        pat = re.compile(spec["pattern"], re.I)

        # Look for original stance
        orig_neg_quote: Optional[str] = None
        orig_pos_quote: Optional[str] = None
        related_item_id: Optional[str] = None

        for it in items:
            if it.quote and pat.search(it.quote):
                if it.is_negated or it.polarity == "excluded":
                    orig_neg_quote = it.quote
                    related_item_id = it.id
                elif it.classification == "confirmed" and it.polarity == "required":
                    orig_pos_quote = it.quote
                    related_item_id = it.id

        if orig_neg_quote is None and orig_pos_quote is None:
            for sc in source_clauses:
                if pat.search(sc):
                    if detect_negation(sc):
                        orig_neg_quote = sc
                    elif not detect_tentative(sc):
                        orig_pos_quote = sc
                    break

        if orig_neg_quote is None and orig_pos_quote is None:
            continue

        # Check reply stance for the same topic
        for rc in reply_clauses:
            if not pat.search(rc):
                continue
            reply_is_neg = detect_negation(rc)
            reply_is_pos = not reply_is_neg and bool(AFFIRMATIVE_RE.search(rc) or re.search(r"\bwith\b", rc, re.I))

            if orig_neg_quote and reply_is_pos and topic not in seen_topics:
                seen_topics.add(topic)
                found.append(
                    ContradictionFlag(
                        id=_short_id("ctr"),
                        topic=topic,
                        original_quote=orig_neg_quote,
                        reply_quote=rc,
                        explanation=(
                            f"Scope reversal detected: original request said \"{orig_neg_quote}\", "
                            f"but client reply now says \"{rc}\"."
                        ),
                        severity="high",
                        resolution="pending",
                        related_item_id=related_item_id,
                    )
                )
            elif orig_pos_quote and reply_is_neg and topic not in seen_topics:
                seen_topics.add(topic)
                found.append(
                    ContradictionFlag(
                        id=_short_id("ctr"),
                        topic=topic,
                        original_quote=orig_pos_quote,
                        reply_quote=rc,
                        explanation=(
                            f"Scope removal detected: original request included \"{orig_pos_quote}\", "
                            f"but client reply says \"{rc}\"."
                        ),
                        severity="high",
                        resolution="pending",
                        related_item_id=related_item_id,
                    )
                )

    return found


def apply_client_reply(reply_text: str, brief: BriefResponse) -> ApplyReplyResponse:
    """Parse structured answers (e.g., `1B, 2A, actually we do need user login`) and update the brief."""
    updated_brief = brief.model_copy(deep=True)
    now_iso = datetime.now(timezone.utc).isoformat()
    applied_updates: List[str] = []
    unparsed_segments: List[str] = []

    question_by_num = {q.number: q for q in updated_brief.questions}
    item_by_id = {it.id: it for it in updated_brief.items}

    choice_pattern = re.compile(
        r"^\s*(?:Q?\s*)?(\d+)\s*[\)\].:\-]?\s*([ABC])\b(?:\s*[:\-–]\s*(.*))?$",
        re.IGNORECASE,
    )

    for seg in _split_reply_segments(reply_text):
        match = choice_pattern.match(seg)
        if not match:
            # Keep free-text notes for contradiction check or unparsed review
            unparsed_segments.append(seg)
            continue

        q_num = int(match.group(1))
        opt_key = match.group(2).upper()
        extra_detail = (match.group(3) or "").strip()

        question = question_by_num.get(q_num)
        if question is None:
            unparsed_segments.append(seg)
            continue

        option = next((o for o in question.options if o.key == opt_key), None)
        if option is None:
            unparsed_segments.append(seg)
            continue

        chosen_full_text = option.text
        if extra_detail:
            chosen_full_text = f"{option.text} {extra_detail}".strip()

        evidence = EvidenceRecord(
            original_question=question.question,
            chosen_option_label=f"{q_num}{opt_key}",
            chosen_option_text=chosen_full_text,
            client_reply_snippet=seg,
            resolved_at=now_iso,
        )

        question.resolved_option_key = opt_key
        question.resolved_text = chosen_full_text
        question.evidence_record = evidence

        # Update matching BriefItem with full structured evidence (never just "B")
        item = item_by_id.get(question.item_id)
        if item is not None:
            item.label = chosen_full_text
            item.classification = "confirmed"
            item.needs_verification = False
            item.verification_warning = None
            item.polarity = "excluded" if "out of v1" in chosen_full_text.lower() or "phase 2 only" in chosen_full_text.lower() else "required"
            item.evidence_history.append(evidence)
            applied_updates.append(
                f"Q{q_num} ({item.field}) → \"{chosen_full_text}\" [recorded with question + client reply]"
            )
        else:
            applied_updates.append(
                f"Q{q_num} → \"{chosen_full_text}\" [recorded with question + client reply]"
            )

        # Reflect resolution in matching checklist row
        for chk in updated_brief.checklist:
            if chk.source_item_id and chk.source_item_id == question.item_id:
                chk.title = f"{item.field if item else question.flagged_phrase}: {chosen_full_text}"
                chk.status_label = "Confirmed"

    # Run contradiction detection across the entire reply
    new_contradictions = detect_contradictions(
        updated_brief.source_text, reply_text, updated_brief.items
    )
    existing_keys = {(c.topic, c.reply_quote.lower()) for c in updated_brief.contradictions}
    truly_new: List[ContradictionFlag] = []
    for ctr in new_contradictions:
        if (ctr.topic, ctr.reply_quote.lower()) not in existing_keys:
            updated_brief.contradictions.append(ctr)
            truly_new.append(ctr)

    # Recompute stats while preserving earlier counts of downgrades/tentative/negations
    downgraded = updated_brief.stats.downgraded_quotes
    tentative = updated_brief.stats.tentative_flagged
    negated = updated_brief.stats.negations_detected
    updated_brief.stats = compute_stats(
        updated_brief.items,
        downgraded_quotes=downgraded,
        tentative_flagged=tentative,
        negations_detected=negated,
    )

    return ApplyReplyResponse(
        brief=updated_brief,
        applied_updates=applied_updates,
        new_contradictions=truly_new,
        unparsed_segments=unparsed_segments,
    )
