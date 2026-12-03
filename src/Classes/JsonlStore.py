"""JSONL + byte-offset store.

One record per line in a JSONL file, plus a sidecar JSON mapping key -> byte offset.
Reading a record is a seek() and a single readline(), so nothing has to be held in memory.
This is the index-plus-postings pattern from Assignment 1 applied to document storage.

Offsets are recorded using the actual byte position. The writer stages both files
before replacing the live pair. Don't read the store while rebuilding it.
"""
from __future__ import annotations

import json
import os
import shutil
import tempfile
from pathlib import Path
from typing import Any, Dict, Iterator, List

import config


class JsonlWriter:
    """Writes records and records their byte offsets.

    Opened in binary mode because text-mode tell() on Windows does not return a usable
    byte offset for later seek() when newline translation is active.
    """

    def __init__(self, jsonl_path: Path, offsets_path: Path, key_field: str = "id"):
        self.jsonl_path = Path(jsonl_path)
        self.offsets_path = Path(offsets_path)
        self.key_field = key_field
        self._offsets: Dict[str, int] = {}
        self._fh = None

    def __enter__(self) -> "JsonlWriter":
        self.jsonl_path.parent.mkdir(parents=True, exist_ok=True)
        self.offsets_path.parent.mkdir(parents=True, exist_ok=True)
        config.SCRATCH.mkdir(parents=True, exist_ok=True)
        self._temp = tempfile.TemporaryDirectory(prefix="jsonl_", dir=config.SCRATCH)
        self._stage = Path(self._temp.name)
        self._offsets.clear()
        try:
            self._fh = open(self._stage / "records.jsonl", "wb")
        except OSError:
            self._temp.cleanup()
            raise
        return self

    def write(self, record: Dict[str, Any]) -> None:
        key = str(record[self.key_field])
        if key in self._offsets:
            raise ValueError(f"duplicate key in store: {key!r}")
        payload = json.dumps(record, ensure_ascii=False).encode("utf-8")
        self._offsets[key] = self._fh.tell()
        self._fh.write(payload + b"\n")

    def __exit__(self, exc_type, exc_value, traceback) -> None:
        try:
            self._fh.close()
            if exc_type is None:
                if not self._offsets:
                    raise ValueError("refusing to publish an empty store")
                self._publish()
        finally:
            self._temp.cleanup()

    def _publish(self) -> None:
        staged_offsets = self._stage / "offsets.json"
        with staged_offsets.open("w", encoding="utf-8") as f:
            json.dump(self._offsets, f)

        # Only the first replacement needs a backup: if the second fails, the
        # old offsets are still in place. The pair is not crash-atomic.
        backup = self._stage / "previous.jsonl"
        if self.jsonl_path.exists():
            shutil.copyfile(self.jsonl_path, backup)
        os.replace(self._stage / "records.jsonl", self.jsonl_path)
        try:
            os.replace(staged_offsets, self.offsets_path)
        except OSError:
            if backup.exists():
                os.replace(backup, self.jsonl_path)
            else:
                self.jsonl_path.unlink()
            raise

    @property
    def count(self) -> int:
        return len(self._offsets)


class JsonlStore:
    """Random access by key, via byte offset."""

    def __init__(self, jsonl_path: Path, offsets_path: Path):
        self.jsonl_path = Path(jsonl_path)
        self.offsets_path = Path(offsets_path)
        if not self.jsonl_path.exists():
            raise FileNotFoundError(
                f"{self.jsonl_path} not found. Run the cleaning step that builds it."
            )
        if not self.offsets_path.exists():
            raise FileNotFoundError(
                f"{self.offsets_path} not found. Rebuild the store so offsets are written."
            )
        with open(self.offsets_path, encoding="utf-8") as f:
            self._offsets: Dict[str, int] = json.load(f)
        self._fh = open(self.jsonl_path, "rb")

    def keys(self) -> List[str]:
        return list(self._offsets.keys())

    def __len__(self) -> int:
        return len(self._offsets)

    def __contains__(self, key: str) -> bool:
        return str(key) in self._offsets

    def get(self, key: str) -> Dict[str, Any]:
        key = str(key)
        try:
            offset = self._offsets[key]
        except KeyError:
            raise KeyError(f"{key!r} not in {self.jsonl_path.name}") from None
        self._fh.seek(offset)
        return json.loads(self._fh.readline().decode("utf-8"))

    def iter_records(self) -> Iterator[Dict[str, Any]]:
        """Sequential scan, for bulk work like building an index."""
        with open(self.jsonl_path, "rb") as fh:
            for line in fh:
                if line.strip():
                    yield json.loads(line.decode("utf-8"))

    def close(self) -> None:
        self._fh.close()
