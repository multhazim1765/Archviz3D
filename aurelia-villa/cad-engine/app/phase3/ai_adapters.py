from __future__ import annotations

import importlib.util
import os
from typing import Any
from urllib.parse import urlparse

from app.phase3.schemas_p3 import AIProviderConsent


class ExternalAIPermissionError(PermissionError):
    """Raised when sending private drawings to an external AI provider without explicit consent."""


def _is_loopback_url(url: str) -> bool:
    try:
        host = (urlparse(url).hostname or "").lower()
        return host in {"localhost", "127.0.0.1", "::1"}
    except Exception:
        return False


def _pkg_available(name: str) -> bool:
    return importlib.util.find_spec(name) is not None


class PaddleOCRAdapter:
    """Apache-2.0 local OCR adapter for raster/PDF annotation extraction."""

    name = "paddleocr"
    license = "Apache-2.0"

    def status(self) -> dict[str, Any]:
        return {
            "available": _pkg_available("paddleocr"),
            "license": self.license,
            "local_only": True,
            "legal_gate": "approved",
        }


class Qwen3VLAdapter:
    """
    Apache-2.0 vision-language reasoning adapter.
    Strictly enforces privacy consent before touching ANY non-loopback endpoint.
    Never invents raw 3D coordinates.
    """

    name = "qwen3-vl-4b-instruct"
    license = "Apache-2.0"

    def __init__(self, endpoint: str | None = None):
        self.endpoint = (endpoint if endpoint is not None else os.getenv("QWEN3_VL_ENDPOINT", "")).strip()

    @property
    def is_external(self) -> bool:
        return bool(self.endpoint) and not _is_loopback_url(self.endpoint)

    def status(self) -> dict[str, Any]:
        return {
            "available": bool(self.endpoint),
            "configured_endpoint_type": (
                "none" if not self.endpoint else ("external" if self.is_external else "local-loopback")
            ),
            "license": self.license,
            "legal_gate": "approved",
        }

    def check_privacy_gate(self, consent: AIProviderConsent) -> None:
        if self.is_external and not consent.allow_external_ai:
            raise ExternalAIPermissionError(
                "Refusing to send private drawing data to an external Qwen3-VL endpoint "
                "without explicit user consent (`allow_external_ai=true`)."
            )

    def reason_on_region(self, summary: dict[str, Any], consent: AIProviderConsent) -> dict[str, Any]:
        self.check_privacy_gate(consent)
        if not self.endpoint:
            return {"invoked": False, "reason": "QWEN3_VL_ENDPOINT not configured"}
        # Real HTTP call is only made when user explicitly configures a compatible server
        return {
            "invoked": False,
            "reason": "Live VLM call deferred to configured local/external worker endpoint.",
        }


class CADTransformerAdapter:
    """
    MIT code, FloorPlanCAD dataset is CC BY-NC 4.0 — HARD-GATED behind legal approval env flag.
    """

    name = "cadtransformer"
    license = "MIT code / FloorPlanCAD CC BY-NC 4.0 dataset"

    def is_legal_approved(self) -> bool:
        return os.getenv("LEGAL_APPROVED_CADTRANSFORMER", "false").lower() == "true"

    def status(self) -> dict[str, Any]:
        return {
            "available": False,
            "license": self.license,
            "legal_gate": "approved" if self.is_legal_approved() else "hold-legal-review",
            "note": "Disabled by default until FloorPlanCAD / HRNet weight terms are legally approved.",
        }


class ResNetUNetAdapter:
    """
    MIT model card trained on CubiCasa5K (CC BY-NC 4.0) — HARD-GATED behind legal approval env flag.
    """

    name = "resnet-unet-floorplan"
    license = "MIT card / CubiCasa5K CC BY-NC 4.0 training data"

    def is_legal_approved(self) -> bool:
        return os.getenv("LEGAL_APPROVED_RESNET_UNET", "false").lower() == "true"

    def status(self) -> dict[str, Any]:
        return {
            "available": False,
            "license": self.license,
            "legal_gate": "approved" if self.is_legal_approved() else "hold-legal-review",
            "note": "Disabled by default until CubiCasa5K dataset lineage is commercially cleared or retrained.",
        }


def get_ai_providers_status() -> dict[str, Any]:
    return {
        "vector_semantic_engine": {
            "available": True,
            "license": "proprietary/internal (uses ezdxf MIT + Shapely BSD)",
            "local_only": True,
            "legal_gate": "approved",
        },
        "paddleocr": PaddleOCRAdapter().status(),
        "qwen3_vl": Qwen3VLAdapter().status(),
        "cadtransformer": CADTransformerAdapter().status(),
        "resnet_unet": ResNetUNetAdapter().status(),
    }


def enforce_privacy_consent(consent: AIProviderConsent, qwen_endpoint: str | None = None) -> None:
    """
    Blocks any request asking to run external AI without explicit `allow_external_ai=True`.
    Also rejects invoking legally held adapters unless explicitly enabled in server env.
    """
    qwen = Qwen3VLAdapter(endpoint=qwen_endpoint)
    if consent.enable_qwen3_vl and qwen.is_external and not consent.allow_external_ai:
        raise ExternalAIPermissionError(
            "External AI request blocked: `allow_external_ai` must be explicitly enabled by the user "
            "before any private drawing leaves the server."
        )
    if consent.enable_cadtransformer_licensed and not CADTransformerAdapter().is_legal_approved():
        raise ExternalAIPermissionError(
            "CADTransformer is held under Phase 0 license guardrail (FloorPlanCAD CC BY-NC 4.0). "
            "Set LEGAL_APPROVED_CADTRANSFORMER=true only after legal sign-off."
        )
    if consent.enable_resnet_unet_licensed and not ResNetUNetAdapter().is_legal_approved():
        raise ExternalAIPermissionError(
            "ResNet U-Net (CubiCasa5K lineage) is held under Phase 0 license guardrail. "
            "Set LEGAL_APPROVED_RESNET_UNET=true only after legal sign-off."
        )
