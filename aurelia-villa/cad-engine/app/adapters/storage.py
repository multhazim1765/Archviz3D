from __future__ import annotations

import hashlib
import os
from abc import ABC, abstractmethod
from dataclasses import dataclass
from pathlib import Path

from app.config import LOCAL_STORAGE_DIR


@dataclass(frozen=True)
class StoredObject:
    key: str
    path: Path | None
    sha256: str
    size_bytes: int
    backend: str


class StorageAdapter(ABC):
    """Interchangeable private storage interface (local disk now; Cloudflare R2 ready for Phase 6)."""

    backend: str

    @abstractmethod
    def put_bytes(self, key: str, data: bytes) -> StoredObject: ...

    @abstractmethod
    def resolve_local_path(self, key: str) -> Path: ...


class LocalPrivateStorageAdapter(StorageAdapter):
    backend = "local-private"

    def __init__(self, root: Path = LOCAL_STORAGE_DIR):
        self.root = root.resolve()
        self.root.mkdir(parents=True, exist_ok=True)

    def _safe_path(self, key: str) -> Path:
        clean = key.replace("\\", "/").lstrip("/")
        if ".." in clean.split("/") or not clean:
            raise ValueError(f"Unsafe storage key: {key}")
        dest = (self.root / clean).resolve()
        if not str(dest).startswith(str(self.root) + os.sep):
            raise ValueError(f"Storage key escapes root directory: {key}")
        return dest

    def put_bytes(self, key: str, data: bytes) -> StoredObject:
        dest = self._safe_path(key)
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(data)
        digest = hashlib.sha256(data).hexdigest()
        return StoredObject(
            key=key,
            path=dest,
            sha256=digest,
            size_bytes=len(data),
            backend=self.backend,
        )

    def resolve_local_path(self, key: str) -> Path:
        dest = self._safe_path(key)
        if not dest.exists():
            raise FileNotFoundError(f"Stored object not found: {key}")
        return dest


class CloudflareR2StoragePlaceholder(StorageAdapter):
    """Reserved for Phase 6 once R2 credentials and bucket are configured."""

    backend = "cloudflare-r2"

    def put_bytes(self, key: str, data: bytes) -> StoredObject:
        raise NotImplementedError(
            "Cloudflare R2 storage adapter is scheduled for Phase 6. Set STORAGE_BACKEND=local for Phase 1."
        )

    def resolve_local_path(self, key: str) -> Path:
        raise NotImplementedError("Cloudflare R2 storage adapter is scheduled for Phase 6.")


def get_storage_adapter() -> StorageAdapter:
    backend = os.getenv("STORAGE_BACKEND", "local").strip().lower()
    if backend == "r2":
        return CloudflareR2StoragePlaceholder()
    return LocalPrivateStorageAdapter()
