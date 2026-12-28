"""Deterministic Evidence Gate for BriefReady.

Verifies every extracted item against the original pasted client request:
1. Exact verbatim substring match (case-insensitive, whitespace-tolerant fallback
   that still maps back to the real substring). Non-existent quotes are
   automatically downgraded from `confirmed` to `missing` ("Needs Verification").
2. Rule-based negation detection (e.g., "no login needed", "without payment
   gateway", "don't need blog") so exclusions are never misrepresented as
   included scope.
3. Rule-based tentative phrasing detection (e.g., "maybe", "later", "if
   possible", "nice to have") so optional ideas are NEVER confirmed as required
   scope.
4. Vague-term guard (e.g., "modern", "simple", "quickly", "ASAP", "clean") so
   subjective phrases are never left as `confirmed`.
"""

from __future__ import annotations

import re
from typing import Iterable, List, Optional, Tuple

from schemas import BriefItem, VerificationStats

# Phrases that signal tentative / optional / future scope (never required Confirmed)
TENTATIVE_PATTERNS: Tuple[Tuple[re.Pattern[str], str], ...] = (
    (re.compile(r"\bmaybe\b", re.I), "maybe"),
    (re.compile(r"\bperhaps\b", re.I), "perhaps"),
    (re.compile(r"\bmight\b", re.I), "might"),
    (re.compile(r"\bpossibly\b", re.I), "possibly"),
    (re.compile(r"\blater\b", re.I), "later"),
    (re.compile(r"\bif possible\b", re.I), "if possible"),
    (re.compile(r"\bnice to have\b", re.I), "nice to have"),
    (re.compile(r"\bnice-to-have\b", re.I), "nice-to-have"),
    (re.compile(r"\beventually\b", re.I), "eventually"),
    (re.compile(r"\bdown the line\b", re.I), "down the line"),
    (re.compile(r"\bphase\s*2\b", re.I), "phase 2"),
    (re.compile(r"\bv2\b", re.I), "v2"),
    (re.compile(r"\bstretch goal\b", re.I), "stretch goal"),
    (re.compile(r"\bbonus\b", re.I), "bonus"),
    (re.compile(r"\bif time permits\b", re.I), "if time permits"),
    (re.compile(r"\bif budget allows\b", re.I), "if budget allows"),
    (re.compile(r"\bwe(?:'d| would) like to explore\b", re.I), "would like to explore"),
    (re.compile(r"\bpotentially\b", re.I), "potentially"),
    (re.compile(r"\bsomeday\b", re.I), "someday"),
    (re.compile(r"\boptional(?:ly)?\b", re.I), "optional"),
    (re.compile(r"\bcould also\b", re.I), "could also"),
    (re.compile(r"\bthinking about\b", re.I), "thinking about"),
    (re.compile(r"\bnot sure (?:if|yet|about)\b", re.I), "not sure"),
)

# Phrases that signal explicit negation / exclusion
NEGATION_PATTERNS: Tuple[Tuple[re.Pattern[str], str], ...] = (
    (re.compile(r"\bno\s+[\w\s-]{1,30}?\s*(?:needed|required|necessary|thanks)?\b", re.I), "no ..."),
    (re.compile(r"\bwithout\s+[\w\s-]{1,35}\b", re.I), "without ..."),
    (re.compile(r"\bdon'?t\s+(?:need|want|require|include)\b", re.I), "don't need/want"),
    (re.compile(r"\bdo\s+not\s+(?:need|want|require|include)\b", re.I), "do not need/want"),
    (re.compile(r"\bnot\s+(?:needed|required|necessary|in scope|included)\b", re.I), "not needed/required"),
    (re.compile(r"\bskip\s+(?:the\s+)?[\w\s-]{1,25}\b", re.I), "skip ..."),
    (re.compile(r"\bexclude\s+[\w\s-]{1,25}\b", re.I), "exclude ..."),
    (re.compile(r"\bhold off on\b", re.I), "hold off on"),
    (re.compile(r"\bfor now\b.*?\bno\b", re.I), "not for now"),
    (re.compile(r"\bzero\s+(?:login|auth|signup|payments?)\b", re.I), "zero ..."),
    (re.compile(r"\bnone\b", re.I), "none"),
)

# Subjective / vague adjectives and adverbs that cannot be Confirmed scope without clarification
VAGUE_TERMS: Tuple[str, ...] = (
    "modern",
    "simple",
    "quickly",
    "quick",
    "asap",
    "soon",
    "clean",
    "sleek",
    "nice",
    "minimal",
    "minimalist",
    "fast",
    "professional",
    "fresh",
    "cool",
    "awesome",
    "amazing",
    "basic",
    "lightweight",
    "user-friendly",
    "user friendly",
    "intuitive",
    "beautiful",
    "catchy",
    "trendy",
    "premium",
    "affordable",
    "cheap",
    "reasonable budget",
    "small budget",
    "standard",
    "just like",
    "similar to",
    "etc.",
    "etc",
    "stuff",
    "things",
    "a few",
    "couple of",
    "some",
    "polish",
    "polished",
    "eye-catching",
    "attractive",
    "engaging",
    "responsive",
    "scalable",
    "flexible",
)


def _normalize_spaces(value: str) -> str:
    return re.sub(r"\s+", " ", value).strip()


def find_verbatim_quote(source_text: str, quote: Optional[str]) -> Optional[str]:
    """Return the exact substring from `source_text` matching `quote` (case-insensitive).

    Returns None if the quote does not exist verbatim in `source_text`.
    """
    if not quote or not source_text:
        return None

    candidate = quote.strip().strip('"\'“”‘’`')
    if len(candidate) < 2:
        return None

    # 1. Direct case-insensitive substring match
    idx = source_text.lower().find(candidate.lower())
    if idx != -1:
        return source_text[idx : idx + len(candidate)]

    # 2. Whitespace-collapsed regex match that still captures the exact original slice
    tokens = [re.escape(tok) for tok in candidate.split()]
    if not tokens:
        return None
    pattern = re.compile(r"\s+".join(tokens), re.IGNORECASE)
    match = pattern.search(source_text)
    if match:
        return source_text[match.start() : match.end()]

    return None


def detect_tentative(text: str) -> List[str]:
    """Return matched tentative phrasing markers in `text`."""
    hits: List[str] = []
    for pattern, label in TENTATIVE_PATTERNS:
        if pattern.search(text):
            hits.append(label)
    return hits


def detect_negation(text: str) -> bool:
    """Return True if `text` contains an explicit negation / exclusion cue."""
    lowered = text.lower()
    # Guard against common non-exclusion phrases like "no problem" or "no rush"
    benign_phrases = ("no problem", "no worries", "no rush", "no doubt", "no matter")
    cleaned = lowered
    for benign in benign_phrases:
        cleaned = cleaned.replace(benign, "")

    if re.search(
        r"\b(no|without|don'?t\s+(?:need|want|require|include)|do\s+not\s+(?:need|want|require|include)|not\s+(?:needed|required|necessary|in\s+scope|included)|skip|exclude|never|hold\s+off\s+on|won'?t\s+need|zero\s+(?:login|auth|signup|payments?))\b",
        cleaned,
        re.I,
    ):
        return True
    return False


def detect_vague_terms(text: str) -> List[str]:
    """Return subjective/vague keywords found inside `text`."""
    hits: List[str] = []
    for term in VAGUE_TERMS:
        if term == "etc.":
            if re.search(r"\betc\.", text, re.I):
                hits.append(term)
        else:
            if re.search(rf"\b{re.escape(term)}\b", text, re.I):
                hits.append(term)
    return hits


def _append_warning(existing: Optional[str], addition: str) -> str:
    if not existing:
        return addition
    if addition.lower() in existing.lower():
        return existing
    return f"{existing} | {addition}"


def _sentence_or_clause_around(source_text: str, quote: str) -> str:
    """Find the clause/sentence containing `quote` inside `source_text` for context checks."""
    idx = source_text.lower().find(quote.lower())
    if idx == -1:
        return quote
    end_idx = idx + len(quote)

    # Expand left and right to nearest clause boundary (., ;, !, ?, newline, or comma)
    left_boundaries = [source_text.rfind(sep, 0, idx) for sep in (".", ";", "!", "?", "\n")]
    left = max(left_boundaries) + 1 if max(left_boundaries) != -1 else 0

    right_candidates = [source_text.find(sep, end_idx) for sep in (".", ";", "!", "?", "\n")]
    right_candidates = [pos for pos in right_candidates if pos != -1]
    right = min(right_candidates) if right_candidates else len(source_text)

    # Also narrow to comma clause if the quote itself doesn't cross commas
    comma_left = source_text.rfind(",", left, idx)
    comma_right = source_text.find(",", end_idx, right)
    if comma_left != -1:
        left = comma_left + 1
    if comma_right != -1:
        right = comma_right

    return source_text[left:right].strip()


def _label_implies_inclusion(label: str, field: str) -> bool:
    """Heuristic check: does a summary label sound like an included feature vs exclusion?"""
    combined = f"{field} {label}".lower()
    exclusion_markers = (
        "no ",
        "not ",
        "without ",
        "excluded",
        "exclude",
        "out of scope",
        "skip",
        "omitted",
        "none",
        "not required",
        "not needed",
        "disabled",
        "no-",
    )
    return not any(marker in combined for marker in exclusion_markers)


def verify_items(source_text: str, items: Iterable[BriefItem]) -> Tuple[List[BriefItem], VerificationStats]:
    """Run the Deterministic Evidence Gate across all extracted items."""
    verified: List[BriefItem] = []
    downgraded_quotes = 0
    tentative_flagged = 0
    negations_detected = 0

    for raw in items:
        item = raw.model_copy(deep=True)

        # Missing items stay Missing unless user already provided evidence history
        if item.classification == "missing":
            if not item.evidence_history:
                item.polarity = "unspecified"
                if not item.label or item.label.strip().lower() in ("", "unknown", "n/a", "tbd"):
                    item.label = "To be confirmed"
            verified.append(item)
            continue

        # 1. Exact verbatim quote existence check for Confirmed and Unclear
        exact_quote = find_verbatim_quote(source_text, item.quote)
        if exact_quote is None:
            if item.classification == "confirmed":
                downgraded_quotes += 1
                item.classification = "missing"
                item.needs_verification = True
                item.polarity = "unspecified"
                item.verification_warning = _append_warning(
                    item.verification_warning,
                    "Needs Verification: cited quote was not found verbatim in source text — downgraded from Confirmed.",
                )
                item.label = "To be confirmed"
                item.quote = None
            else:
                # Unclear item with unverified quote: downgrade to missing / Needs Verification
                downgraded_quotes += 1
                item.classification = "missing"
                item.needs_verification = True
                item.polarity = "unspecified"
                item.verification_warning = _append_warning(
                    item.verification_warning,
                    "Needs Verification: cited quote not found verbatim in source text.",
                )
                item.label = "To be confirmed"
                item.quote = None
            verified.append(item)
            continue

        # Store exact-case slice from source text so left-pane highlight sync is exact
        item.quote = exact_quote
        clause_context = _sentence_or_clause_around(source_text, exact_quote)

        # 2. Tentative phrasing rule (NEVER allow Confirmed as required scope)
        tentative_hits = detect_tentative(exact_quote) or detect_tentative(clause_context)
        if tentative_hits:
            # Make sure we don't flag a clause-level tentative word that belongs to a totally separate item
            # e.g., "Build a website, maybe a blog later" -> "website" is not tentative, "blog" is.
            direct_tentative = detect_tentative(exact_quote)
            label_tentative = detect_tentative(item.label)
            is_item_tentative = bool(direct_tentative or label_tentative)
            if not is_item_tentative and len(clause_context.split()) <= 6:
                is_item_tentative = True

            if is_item_tentative:
                item.is_tentative = True
                item.polarity = "tentative"
                tentative_flagged += 1
                if item.classification == "confirmed":
                    item.classification = "unclear"
                    item.needs_verification = True
                    marker_text = ", ".join(direct_tentative or label_tentative or tentative_hits)
                    item.verification_warning = _append_warning(
                        item.verification_warning,
                        f"Tentative phrasing detected ({marker_text}) — downgraded from Confirmed to Unclear.",
                    )

        # 3. Negation rule (exclusions must be flagged as excluded, never required inclusion)
        direct_negation = detect_negation(exact_quote)
        clause_negation = detect_negation(clause_context) and len(clause_context.split()) <= 7
        if direct_negation or (clause_negation and not re.search(r"\b(build|create|need|want)\b", exact_quote, re.I)):
            item.is_negated = True
            negations_detected += 1
            if item.polarity != "tentative":
                item.polarity = "excluded"
            if item.classification == "confirmed" and _label_implies_inclusion(item.label, item.field):
                item.needs_verification = True
                item.verification_warning = _append_warning(
                    item.verification_warning,
                    "Negation detected in source quote — verify this is excluded, not included.",
                )
                item.label = f"Excluded: {item.label}"

        # 4. Vague-term guard: subjective words cannot stay Confirmed
        if item.classification == "confirmed" and item.polarity != "excluded":
            vague_hits = detect_vague_terms(exact_quote)
            # Only downgrade if the item's core claim relies on vague wording
            if vague_hits and not re.search(r"\d", exact_quote):
                item.classification = "unclear"
                item.needs_verification = True
                item.verification_warning = _append_warning(
                    item.verification_warning,
                    f"Vague phrasing detected ({', '.join(vague_hits[:3])}) — needs clarification before confirming.",
                )

        # Default polarity for confirmed non-negated, non-tentative items
        if item.classification == "confirmed" and item.polarity == "unspecified":
            item.polarity = "required"

        verified.append(item)

    stats = compute_stats(verified, downgraded_quotes, tentative_flagged, negations_detected)
    return verified, stats


def compute_stats(
    items: Iterable[BriefItem],
    downgraded_quotes: int = 0,
    tentative_flagged: int = 0,
    negations_detected: int = 0,
) -> VerificationStats:
    items_list = list(items)
    return VerificationStats(
        total_items=len(items_list),
        confirmed_count=sum(1 for i in items_list if i.classification == "confirmed"),
        unclear_count=sum(1 for i in items_list if i.classification == "unclear"),
        missing_count=sum(1 for i in items_list if i.classification == "missing"),
        downgraded_quotes=downgraded_quotes,
        tentative_flagged=tentative_flagged,
        negations_detected=negations_detected,
    )
