from __future__ import annotations

from typing import List, Literal, Optional
from pydantic import BaseModel, Field

Classification = Literal["confirmed", "unclear", "missing"]
ProjectType = Literal["Website", "App", "Design", "Content"]
ScopePolarity = Literal["required", "excluded", "tentative", "unspecified"]
ContradictionResolution = Literal[
    "pending", "accepted_reply", "kept_original", "to_be_confirmed"
]


class EvidenceRecord(BaseModel):
    original_question: str
    chosen_option_label: Optional[str] = None
    chosen_option_text: str
    client_reply_snippet: str
    resolved_at: str


class BriefItem(BaseModel):
    id: str
    field: str
    label: str
    classification: Classification
    polarity: ScopePolarity = "unspecified"
    quote: Optional[str] = None
    verification_warning: Optional[str] = None
    needs_verification: bool = False
    is_negated: bool = False
    is_tentative: bool = False
    notes: Optional[str] = None
    evidence_history: List[EvidenceRecord] = Field(default_factory=list)


class ClarificationOption(BaseModel):
    key: Literal["A", "B", "C"]
    text: str
    allows_custom_input: bool = False


class ClarificationQuestion(BaseModel):
    id: str
    number: int
    item_id: str
    flagged_phrase: str
    question: str
    reason: str
    priority: int = 1
    options: List[ClarificationOption] = Field(default_factory=list)
    resolved_option_key: Optional[str] = None
    resolved_text: Optional[str] = None
    evidence_record: Optional[EvidenceRecord] = None


class ChecklistItem(BaseModel):
    id: str
    title: str
    checked: bool = False
    status_label: Literal["Confirmed", "To be confirmed", "Excluded"] = (
        "To be confirmed"
    )
    source_item_id: Optional[str] = None
    quote: Optional[str] = None


class ContradictionFlag(BaseModel):
    id: str
    topic: str
    original_quote: str
    reply_quote: str
    explanation: str
    severity: Literal["high", "medium"] = "high"
    resolution: ContradictionResolution = "pending"
    related_item_id: Optional[str] = None


class VerificationStats(BaseModel):
    total_items: int
    confirmed_count: int
    unclear_count: int
    missing_count: int
    downgraded_quotes: int = 0
    tentative_flagged: int = 0
    negations_detected: int = 0


class BriefResponse(BaseModel):
    source_text: str
    project_type: ProjectType
    project_summary: str
    engine_used: str
    fallback_reason: Optional[str] = None
    items: List[BriefItem]
    questions: List[ClarificationQuestion]
    checklist: List[ChecklistItem]
    contradictions: List[ContradictionFlag] = Field(default_factory=list)
    stats: VerificationStats
    verification_note: str = (
        "Automated checks verify quote existence to reduce false confirmations. "
        "Please review before sending."
    )


class AnalyzeRequest(BaseModel):
    text: str = Field(..., min_length=3, max_length=15000)
    project_type: Optional[ProjectType] = None
    force_fallback: bool = False


class ChecklistRequest(BaseModel):
    project_type: ProjectType
    items: List[BriefItem]


class ApplyReplyRequest(BaseModel):
    reply_text: str = Field(..., min_length=1, max_length=10000)
    brief: BriefResponse


class ApplyReplyResponse(BaseModel):
    brief: BriefResponse
    applied_updates: List[str]
    new_contradictions: List[ContradictionFlag]
    unparsed_segments: List[str]
