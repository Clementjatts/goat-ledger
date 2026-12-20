#!/usr/bin/env python3
"""Exit 0 if data/generated holds a real change against git HEAD, 1 if not.

The scrapers stamp every file with the day they ran (`retrieved_on`), so a
plain `git diff` sees a change every day even when no match was played. This
compares each generated file with its committed copy after dropping those
date stamps, and prints the files whose content really moved. The scheduled
refresh workflow uses it to decide whether to commit and redeploy.
"""

from __future__ import annotations

import json
import subprocess
import sys
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
GENERATED = "data/generated"
DATE_KEYS = {"retrieved_on", "generated_on", "as_of"}


def date_forms(iso: str) -> list[str]:
    day = date.fromisoformat(iso)
    return [iso, f"{day.day} {day:%B %Y}"]


def strip_dates(value, stamps: list[str]):
    """Drop date-stamp keys and blank the run date where prose quotes it."""
    if isinstance(value, dict):
        return {k: strip_dates(v, stamps) for k, v in value.items() if k not in DATE_KEYS}
    if isinstance(value, list):
        return [strip_dates(v, stamps) for v in value]
    if isinstance(value, str):
        for stamp in stamps:
            value = value.replace(stamp, "<date>")
    return value


def committed(path: str) -> bytes | None:
    result = subprocess.run(["git", "show", f"HEAD:{path}"], cwd=ROOT, capture_output=True)
    return result.stdout if result.returncode == 0 else None


def run_dates() -> list[str]:
    """The retrieval dates of the committed and the new summary, in ISO and long form."""
    stamps = []
    path = f"{GENERATED}/summary.json"
    for raw in (committed(path), (ROOT / path).read_bytes()):
        try:
            stamps += date_forms(json.loads(raw)["retrieved_on"])
        except (TypeError, ValueError, KeyError):
            pass
    return stamps


def same(path: str, old: bytes, new: bytes, stamps: list[str]) -> bool:
    if old == new:
        return True
    if path.endswith(".json"):
        try:
            return strip_dates(json.loads(old), stamps) == strip_dates(json.loads(new), stamps)
        except ValueError:
            return False
    return False


def main() -> int:
    changed = []
    stamps = run_dates()
    for file in sorted((ROOT / GENERATED).iterdir()):
        if not file.is_file():
            continue
        path = f"{GENERATED}/{file.name}"
        old = committed(path)
        if old is None or not same(path, old, file.read_bytes(), stamps):
            changed.append(path)
    for path in changed:
        print(path)
    return 0 if changed else 1


if __name__ == "__main__":
    sys.exit(main())
