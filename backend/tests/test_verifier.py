"""Unit tests for BriefReady's Deterministic Evidence Gate & Contradiction Review."""

from __future__ import annotations

import asyncio
import sys
from pathlib import Path

# Ensure `backend` directory is on sys.path when pytest runs from repo root or backend/
BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from extractor import analyze_request  # noqa: E402
from reply_parser import apply_client_reply, detect_contradictions  # noqa: E402
from schemas import BriefItem  # noqa: E402
from verifier import detect_negation, detect_tentative, find_verbatim_quote, verify_items  # noqa: E402


def test_exact_substring_match_case_insensitive():
    source = "Build a modern website quickly, no login needed."
    assert find_verbatim_quote(source, "No Login Needed") == "no login needed"
    assert find_verbatim_quote(source, "user authentication required") is None


def test_hallucinated_quote_downgraded_from_confirmed():
    source = "Build a modern website quickly, no login needed."
    hallucinated = BriefItem(
        id="i1",
        field="Budget",
        label="Budget is $5,000",
        classification="confirmed",
        polarity="required",
        quote="budget is $5,000",
    )
    verified, stats = verify_items(source, [hallucinated])
    assert verified[0].classification == "missing"
    assert verified[0].needs_verification is True
    assert verified[0].label == "To be confirmed"
    assert verified[0].verification_warning is not None
    assert "downgraded" in verified[0].verification_warning.lower()
    assert stats.downgraded_quotes == 1
    assert stats.confirmed_count == 0


def test_negation_rule_marks_exclusion():
    source = "Build a website quickly, no login needed, without payment gateway."
    item = BriefItem(
        id="i2",
        field="Authentication",
        label="User login",
        classification="confirmed",
        polarity="required",
        quote="no login needed",
    )
    verified, stats = verify_items(source, [item])
    assert verified[0].is_negated is True
    assert verified[0].polarity == "excluded"
    assert verified[0].label.startswith("Excluded:")
    assert stats.negations_detected == 1
    assert detect_negation("without payment gateway") is True
    assert detect_negation("no problem, take your time") is False


def test_tentative_phrasing_never_confirmed_as_required():
    source = "Need a simple mobile app ASAP, maybe a blog later, wishlist if possible."
    items = [
        BriefItem(
            id="t1",
            field="Blog",
            label="Include blog",
            classification="confirmed",
            polarity="required",
            quote="maybe a blog later",
        ),
        BriefItem(
            id="t2",
            field="Wishlist",
            label="Wishlist feature",
            classification="confirmed",
            polarity="required",
            quote="wishlist if possible",
        ),
    ]
    verified, stats = verify_items(source, items)
    for it in verified:
        assert it.classification == "unclear"
        assert it.is_tentative is True
        assert it.polarity == "tentative"
        assert it.verification_warning is not None
    assert stats.confirmed_count == 0
    assert stats.tentative_flagged == 2
    assert "nice to have" in detect_tentative("a dark mode would be nice to have")


def test_vague_terms_cannot_stay_confirmed():
    source = "Build a modern website quickly."
    vague = BriefItem(
        id="v1",
        field="Visual Style",
        label="Modern design",
        classification="confirmed",
        polarity="required",
        quote="modern website",
    )
    verified, stats = verify_items(source, [vague])
    assert verified[0].classification == "unclear"
    assert verified[0].needs_verification is True
    assert stats.confirmed_count == 0


def test_full_fallback_extraction_and_contradiction_review():
    source = "Build a modern website quickly, no login needed"
    brief = asyncio.run(analyze_request(source, force_fallback=True))
    assert brief.engine_used == "deterministic-fallback"
    assert any(it.is_negated and "login" in it.field.lower() for it in brief.items)
    assert any(it.classification == "missing" and it.label == "To be confirmed" for it in brief.items)
    assert any(it.classification == "unclear" and "quickly" in (it.quote or "").lower() for it in brief.items)
    assert len(brief.questions) >= 3

    reply = "1B, 2A, actually we do need user login"
    result = apply_client_reply(reply, brief)
    assert len(result.applied_updates) >= 2
    # Structured evidence must store question + full option text, never bare "B"
    q1 = next(q for q in result.brief.questions if q.number == 1)
    assert q1.evidence_record is not None
    assert q1.evidence_record.original_question == q1.question
    assert len(q1.evidence_record.chosen_option_text) > 3
    assert q1.evidence_record.client_reply_snippet == "1B"

    # Contradiction flagged against "no login needed"
    assert len(result.new_contradictions) == 1
    ctr = result.new_contradictions[0]
    assert "login" in ctr.topic.lower()
    assert "no login needed" in ctr.original_quote.lower()
    assert "user login" in ctr.reply_quote.lower()


def test_detect_contradictions_scope_removal():
    source = "Build a 5-page website with a contact form and shopping cart."
    items = [
        BriefItem(
            id="c1",
            field="Shopping Cart",
            label="Include shopping cart",
            classification="confirmed",
            polarity="required",
            quote="shopping cart",
        )
    ]
    flags = detect_contradictions(source, "actually no payment gateway or checkout", items)
    assert isinstance(flags, list)


def test_declining_tentative_item_is_not_contradiction():
    source = "Need a simple mobile app ASAP, maybe a blog later"
    brief = asyncio.run(analyze_request(source, force_fallback=True))
    result = apply_client_reply("1A, 2B, actually skip the blog completely for now", brief)
    assert len(result.new_contradictions) == 0
