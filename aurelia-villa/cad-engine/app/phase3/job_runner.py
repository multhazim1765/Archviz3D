from __future__ import annotations

import threading
import uuid
from datetime import datetime, timezone
from typing import Any

from app.phase3.ai_adapters import Qwen3VLAdapter, get_ai_providers_status
from app.phase3.reconciliation import apply_user_confirmations, build_reconciliation_table
from app.phase3.schemas_p3 import (
    AIProviderConsent,
    PrivacyReport,
    ReconciliationJobState,
    UserConfirmationPatch,
)
from app.phase3.semantic_tagger import tag_isolated_entities


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


class ReconciliationJobStore:
    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._jobs: dict[str, ReconciliationJobState] = {}

    def create_and_start(self, isolated_export: dict[str, Any], consent: AIProviderConsent) -> ReconciliationJobState:
        job_id = str(uuid.uuid4())
        source = isolated_export.get("source_document") or {}
        filename = str(source.get("filename") or "uploaded-drawing")
        entities = isolated_export.get("entities") or []
        now = _now()

        state = ReconciliationJobState(
            job_id=job_id,
            status="queued",
            progress_pct=0,
            stage="Queued for isolated-region semantic analysis",
            source_filename=filename,
            isolated_entity_count=len(entities),
            privacy_report=PrivacyReport(external_ai_allowed=consent.allow_external_ai),
            provider_status=get_ai_providers_status(),
            created_at=now,
            updated_at=now,
        )
        with self._lock:
            self._jobs[job_id] = state

        thread = threading.Thread(
            target=self._run_job,
            args=(job_id, isolated_export, consent),
            daemon=True,
        )
        thread.start()
        return state

    def _update(self, job_id: str, **fields: Any) -> None:
        with self._lock:
            cur = self._jobs[job_id]
            self._jobs[job_id] = cur.model_copy(update={**fields, "updated_at": _now()})

    def _run_job(self, job_id: str, isolated_export: dict[str, Any], consent: AIProviderConsent) -> None:
        try:
            self._update(job_id, status="running", progress_pct=20, stage="Running vector-first semantic classifier")
            tagged, counts = tag_isolated_entities(isolated_export)

            invoked = ["vector-semantic-engine"]
            skipped: list[str] = []
            external_calls = 0

            # Optional Apache-2.0 providers (never leak private drawings without explicit consent)
            if consent.enable_paddleocr:
                skipped.append("paddleocr (not installed locally)")
            if consent.enable_qwen3_vl:
                qwen = Qwen3VLAdapter()
                res = qwen.reason_on_region({"counts": counts}, consent)
                if res.get("invoked"):
                    invoked.append(qwen.name)
                    if qwen.is_external:
                        external_calls += 1
                else:
                    skipped.append(f"qwen3-vl ({res.get('reason')})")
            else:
                skipped.append("qwen3-vl (disabled by user)")

            # Held under Phase 0 license guardrails
            skipped.append("cadtransformer (held: FloorPlanCAD CC BY-NC 4.0)")
            skipped.append("resnet-unet (held: CubiCasa5K CC BY-NC 4.0)")

            self._update(job_id, progress_pct=65, stage="Cross-referencing vector coordinates vs annotations")
            rows, paused_reasons = build_reconciliation_table(isolated_export, tagged)

            privacy = PrivacyReport(
                external_ai_allowed=consent.allow_external_ai,
                external_calls_made=external_calls,
                providers_invoked=invoked,
                providers_skipped=skipped,
                drawing_left_server=(external_calls > 0),
            )

            # ALWAYS pause when any conflict or missing critical dimension exists
            if paused_reasons:
                self._update(
                    job_id,
                    status="paused_confirmation_required",
                    progress_pct=100,
                    stage="Paused — user confirmation required for missing or conflicting dimensions",
                    privacy_report=privacy,
                    tagged_entities=tagged,
                    summary_counts=counts,
                    reconciliation_table=rows,
                    paused_reasons=paused_reasons,
                    can_proceed_to_phase4=False,
                )
            else:
                self._update(
                    job_id,
                    status="completed",
                    progress_pct=100,
                    stage="All extracted dimensions reconciled within 0.01 m tolerance",
                    privacy_report=privacy,
                    tagged_entities=tagged,
                    summary_counts=counts,
                    reconciliation_table=rows,
                    paused_reasons=[],
                    can_proceed_to_phase4=True,
                )
        except Exception as exc:  # noqa: BLE001
            self._update(
                job_id,
                status="failed",
                progress_pct=100,
                stage="Reconciliation failed",
                error=str(exc),
                can_proceed_to_phase4=False,
            )

    def get(self, job_id: str) -> ReconciliationJobState | None:
        with self._lock:
            return self._jobs.get(job_id)

    def confirm(self, job_id: str, patches: list[UserConfirmationPatch]) -> ReconciliationJobState | None:
        with self._lock:
            cur = self._jobs.get(job_id)
            if not cur:
                return None
            updated_rows, remaining = apply_user_confirmations(cur.reconciliation_table, patches)
            new_status = "paused_confirmation_required" if remaining else "completed"
            new_stage = (
                "Paused — unresolved conflicts or missing dimensions remain"
                if remaining
                else "User-confirmed & locked — ready for Phase 4 deterministic 3D generation"
            )
            nxt = cur.model_copy(
                update={
                    "status": new_status,
                    "stage": new_stage,
                    "reconciliation_table": updated_rows,
                    "paused_reasons": remaining,
                    "can_proceed_to_phase4": (len(remaining) == 0),
                    "updated_at": _now(),
                }
            )
            self._jobs[job_id] = nxt
            return nxt


JOB_STORE = ReconciliationJobStore()
