from __future__ import annotations

from typing import Any, Literal

from pydantic import BaseModel, Field


SemanticComponentType = Literal[
    "wall",
    "door",
    "window",
    "arched_window",
    "roof",
    "stair",
    "curved_barrier",
    "pillar",
    "room_label",
    "dimension_note",
    "unclassified",
]

TagMethod = Literal[
    "vector-layer-rule",
    "vector-geometry",
    "paddleocr",
    "qwen3-vl",
    "cadtransformer",
    "resnet-unet",
]

ReconciliationStatus = Literal["verified", "unverified", "conflict", "missing"]

JobStatus = Literal[
    "queued",
    "running",
    "paused_confirmation_required",
    "completed",
    "failed",
]


class AIProviderConsent(BaseModel):
    """Explicit privacy and legal-gate flags. All external/restricted flags default to False."""

    allow_external_ai: bool = False
    enable_paddleocr: bool = False
    enable_qwen3_vl: bool = False
    enable_cadtransformer_licensed: bool = False
    enable_resnet_unet_licensed: bool = False


class TaggedEntity(BaseModel):
    entity_id: str
    component_type: SemanticComponentType
    source_layer: str
    source_drawing: str
    layout: str = "Model"
    measured_length_m: float | None = None
    confidence: float = Field(ge=0.0, le=1.0)
    method: TagMethod
    note: str | None = None


class ReconciliationRow(BaseModel):
    id: str
    component: str
    component_type: SemanticComponentType
    region_name: str | None = None
    region_tag: str | None = None
    extracted_value_m: float | None = None
    extracted_display: str
    annotation_value_m: float | None = None
    annotation_text: str | None = None
    source_drawing: str
    entity_ids: list[str] = Field(default_factory=list)
    confidence: float = Field(ge=0.0, le=1.0)
    status: ReconciliationStatus
    conflict_flag: bool = False
    conflict_reason: str | None = None
    user_override_m: float | None = None
    user_confirmed: bool = False
    user_note: str | None = None


class UserConfirmationPatch(BaseModel):
    row_id: str
    user_override_m: float | None = None
    user_confirmed: bool = True
    user_note: str | None = None


class ConfirmJobRequest(BaseModel):
    confirmations: list[UserConfirmationPatch]


class ReconciliationJobRequest(BaseModel):
    isolated_export: dict[str, Any]
    consent: AIProviderConsent = Field(default_factory=AIProviderConsent)


class PrivacyReport(BaseModel):
    external_ai_allowed: bool
    external_calls_made: int = 0
    providers_invoked: list[str] = Field(default_factory=list)
    providers_skipped: list[str] = Field(default_factory=list)
    drawing_left_server: bool = False


class ReconciliationJobState(BaseModel):
    job_id: str
    status: JobStatus
    progress_pct: int = Field(ge=0, le=100)
    stage: str
    source_filename: str
    isolated_entity_count: int
    privacy_report: PrivacyReport
    provider_status: dict[str, Any] = Field(default_factory=dict)
    tagged_entities: list[TaggedEntity] = Field(default_factory=list)
    summary_counts: dict[str, int] = Field(default_factory=dict)
    reconciliation_table: list[ReconciliationRow] = Field(default_factory=list)
    paused_reasons: list[str] = Field(default_factory=list)
    can_proceed_to_phase4: bool = False
    error: str | None = None
    created_at: str
    updated_at: str
