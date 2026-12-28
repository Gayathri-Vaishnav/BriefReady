"""BriefReady FastAPI backend — stateless, zero-login, CORS-open."""

from __future__ import annotations

import os
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

from extractor import analyze_request, build_deliverables_checklist
from reply_parser import apply_client_reply
from schemas import (
    AnalyzeRequest,
    ApplyReplyRequest,
    ApplyReplyResponse,
    BriefResponse,
    ChecklistItem,
    ChecklistRequest,
)

load_dotenv()

app = FastAPI(
    title="BriefReady API",
    description=(
        "Evidence-grounded project brief reviewer by Team AI Troops "
        "(Amrita Vishwa Vidyapeetham, Coimbatore)."
    ),
    version="1.0.0",
)

# Open CORS for deployed frontend-to-backend communication
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health_check() -> dict:
    has_key = bool(os.getenv("LLM_API_KEY", "").strip())
    return {
        "status": "ok",
        "service": "BriefReady API",
        "team": "Team AI Troops",
        "llm_configured": has_key,
        "provider": os.getenv("LLM_PROVIDER", "auto"),
        "storage": "stateless (no database)",
    }


@app.post("/api/analyze", response_model=BriefResponse)
async def analyze_brief(payload: AnalyzeRequest) -> BriefResponse:
    if not payload.text.strip():
        raise HTTPException(status_code=400, detail="Request text cannot be empty.")
    return await analyze_request(
        text=payload.text,
        project_type=payload.project_type,
        force_fallback=payload.force_fallback,
    )


@app.post("/api/apply-reply", response_model=ApplyReplyResponse)
async def apply_reply(payload: ApplyReplyRequest) -> ApplyReplyResponse:
    if not payload.reply_text.strip():
        raise HTTPException(status_code=400, detail="Client reply text cannot be empty.")
    return apply_client_reply(payload.reply_text, payload.brief)


@app.post("/api/checklist", response_model=list[ChecklistItem])
async def regenerate_checklist(payload: ChecklistRequest) -> list[ChecklistItem]:
    return build_deliverables_checklist(payload.project_type, payload.items)
