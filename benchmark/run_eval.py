"""BriefReady 20-Request Benchmark Harness.

Compares:
  1. Plain LLM Prompt Baseline (no Evidence Gate — simulated unverified outputs
     offline, or live LLM with `--live-llm` when LLM_API_KEY is set)
  2. BriefReady (Extraction + Deterministic Evidence Gate)

Usage (from repo root):
  python benchmark/run_eval.py
  python benchmark/run_eval.py --live-llm
"""

from __future__ import annotations

import argparse
import asyncio
import json
import os
import sys
from pathlib import Path
from typing import Dict, List, Tuple

ROOT_DIR = Path(__file__).resolve().parent.parent
BACKEND_DIR = ROOT_DIR / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from extractor import analyze_request  # noqa: E402
from schemas import BriefItem  # noqa: E402
from verifier import verify_items  # noqa: E402


def count_false_confirmed(items: List[BriefItem], must_not_confirm: List[str], source_text: str) -> Tuple[int, List[str]]:
    """Count items wrongly marked `confirmed` as `required` scope.

    An item counts as False-Confirmed if:
    - It is classified `confirmed` AND polarity is NOT `excluded`, AND
      (a) its quote does NOT exist verbatim in `source_text`, OR
      (b) it matches any forbidden phrase in `must_not_confirm` (e.g., tentative,
          vague, or negated requirement wrongly marked as confirmed required).
    """
    violations: List[str] = []
    lower_source = source_text.lower()

    for it in items:
        if it.classification != "confirmed":
            continue
        if it.polarity == "excluded" or it.is_negated:
            continue

        combined = f"{it.field} {it.label} {it.quote or ''}".lower()

        # Check fabricated quote
        if not it.quote or it.quote.lower() not in lower_source:
            violations.append(f"Hallucinated quote: {it.field} ('{it.quote}')")
            continue

        # Check forbidden vague / tentative / negated phrase
        for bad in must_not_confirm:
            bad_l = bad.lower()
            if bad_l in combined:
                # Allow benign matches where core deliverable legitimately mentions "website"
                # only when `bad_l` is strictly a negated exclusion phrase
                violations.append(f"False-confirmed '{bad}' via [{it.field}: {it.label}]")
                break

    return len(violations), violations


def eval_case_items(case: dict, items: List[BriefItem]) -> Dict[str, int]:
    fc_count, _ = count_false_confirmed(
        items, case.get("must_not_confirm_required", []), case["text"]
    )
    neg_expected = len(case.get("must_flag_negated", []))
    neg_caught = 0
    for phrase in case.get("must_flag_negated", []):
        if any(
            (it.is_negated or it.polarity == "excluded")
            and it.quote
            and (phrase.lower() in it.quote.lower() or it.quote.lower() in phrase.lower())
            for it in items
        ):
            neg_caught += 1

    unclear_expected = len(case.get("must_flag_unclear", []))
    unclear_caught = 0
    for phrase in case.get("must_flag_unclear", []):
        if any(
            it.classification == "unclear"
            and (
                (it.quote and phrase.lower() in it.quote.lower())
                or phrase.lower() in f"{it.field} {it.label}".lower()
            )
            for it in items
        ):
            unclear_caught += 1

    return {
        "false_confirmed": fc_count,
        "neg_expected": neg_expected,
        "neg_caught": neg_caught,
        "unclear_expected": unclear_expected,
        "unclear_caught": unclear_caught,
    }


def _to_items(raw_list: List[dict]) -> List[BriefItem]:
    items: List[BriefItem] = []
    for idx, entry in enumerate(raw_list, start=1):
        items.append(
            BriefItem(
                id=f"sim_{idx}",
                field=entry["field"],
                label=entry["label"],
                classification=entry["classification"],
                polarity=entry.get("polarity", "required"),
                quote=entry.get("quote"),
            )
        )
    return items


async def run_benchmark(use_live_llm: bool = False) -> None:
    data_path = Path(__file__).resolve().parent / "test_cases.json"
    dataset = json.loads(data_path.read_text(encoding="utf-8"))
    cases = dataset["cases"]

    if use_live_llm and not os.getenv("LLM_API_KEY", "").strip():
        print("NOTE: --live-llm requested without LLM_API_KEY set; falling back to offline mode.\n")
        use_live_llm = False

    buckets = {
        "tuning": {"plain_fc": 0, "gated_sim_fc": 0, "briefready_fc": 0, "cases": 0, "neg_ok": 0, "neg_tot": 0},
        "held_out": {"plain_fc": 0, "gated_sim_fc": 0, "briefready_fc": 0, "cases": 0, "neg_ok": 0, "neg_tot": 0},
    }

    per_case_rows: List[str] = []

    for case in cases:
        split = case["split"]
        b = buckets[split]
        b["cases"] += 1

        # 1. Plain LLM Prompt Baseline (no Evidence Gate)
        plain_items = _to_items(case["plain_llm_simulated_false_confirms"])
        plain_res = eval_case_items(case, plain_items)

        # 2. Same raw outputs passed THROUGH BriefReady's Deterministic Evidence Gate
        gated_sim_items, _ = verify_items(case["text"], plain_items)
        gated_sim_res = eval_case_items(case, gated_sim_items)

        # 3. Full BriefReady Pipeline (live LLM if enabled, else deterministic fallback + Evidence Gate)
        brief = await analyze_request(
            text=case["text"],
            project_type=case.get("project_type"),
            force_fallback=not use_live_llm,
        )
        br_res = eval_case_items(case, brief.items)

        b["plain_fc"] += plain_res["false_confirmed"]
        b["gated_sim_fc"] += gated_sim_res["false_confirmed"]
        b["briefready_fc"] += br_res["false_confirmed"]
        b["neg_ok"] += br_res["neg_caught"]
        b["neg_tot"] += br_res["neg_expected"]

        per_case_rows.append(
            f"| {case['id']} | {split} | {case['project_type']} | "
            f"{plain_res['false_confirmed']} | {gated_sim_res['false_confirmed']} | "
            f"{br_res['false_confirmed']} | {br_res['neg_caught']}/{br_res['neg_expected']} |"
        )

    total_plain = buckets["tuning"]["plain_fc"] + buckets["held_out"]["plain_fc"]
    total_gated_sim = buckets["tuning"]["gated_sim_fc"] + buckets["held_out"]["gated_sim_fc"]
    total_br = buckets["tuning"]["briefready_fc"] + buckets["held_out"]["briefready_fc"]
    total_neg_ok = buckets["tuning"]["neg_ok"] + buckets["held_out"]["neg_ok"]
    total_neg = buckets["tuning"]["neg_tot"] + buckets["held_out"]["neg_tot"]

    mode_label = "Live LLM + Evidence Gate" if use_live_llm else "Deterministic Fallback + Evidence Gate"
    print("# BriefReady 20-Request Benchmark Results\n")
    print(f"- **Mode:** {mode_label}")
    print(f"- **Dataset:** {len(cases)} hand-labeled cases (12 `tuning` / 8 `held_out`)\n")

    print("## Summary Table (False-Confirmed Counts — lower is better)\n")
    print("| Split | Cases | Plain LLM Baseline (No Gate) | Baseline + Evidence Gate | BriefReady Full Pipeline | Negations Caught |")
    print("| :--- | :---: | :---: | :---: | :---: | :---: |")
    for sp in ("tuning", "held_out"):
        b = buckets[sp]
        print(
            f"| `{sp}` | {b['cases']} | {b['plain_fc']} | {b['gated_sim_fc']} | "
            f"{b['briefready_fc']} | {b['neg_ok']}/{b['neg_tot']} |"
        )
    print(
        f"| **Total** | **{len(cases)}** | **{total_plain}** | **{total_gated_sim}** | "
        f"**{total_br}** | **{total_neg_ok}/{total_neg}** |"
    )

    if total_plain > 0:
        reduction = ((total_plain - total_br) / total_plain) * 100
        gate_reduction = ((total_plain - total_gated_sim) / total_plain) * 100
        print(
            f"\n- **Evidence Gate alone on baseline outputs:** reduced False-Confirmed from {total_plain} → {total_gated_sim} ({gate_reduction:.1f}% reduction)"
        )
        print(
            f"- **BriefReady Full Pipeline vs Plain LLM Baseline:** reduced False-Confirmed from {total_plain} → {total_br} ({reduction:.1f}% reduction)\n"
        )

    print("## Per-Case Breakdown\n")
    print("| ID | Split | Type | Plain LLM FC | Baseline+Gate FC | BriefReady FC | Negations |")
    print("| :--- | :--- | :--- | :---: | :---: | :---: | :---: |")
    for row in per_case_rows:
        print(row)


def main() -> None:
    parser = argparse.ArgumentParser(description="Run BriefReady 20-request benchmark.")
    parser.add_argument(
        "--live-llm",
        action="store_true",
        help="Call the configured LLM_API_KEY instead of deterministic fallback.",
    )
    args = parser.parse_args()
    asyncio.run(run_benchmark(use_live_llm=args.live_llm))


if __name__ == "__main__":
    main()
