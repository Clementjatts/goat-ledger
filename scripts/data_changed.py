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
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
GENERATED = "data/generated"
DATE_KEYS = {"retrieved_on", "generated_on", "as_of"}


def strip_dates(value):
    if isinstance(value, dict):
        return {k: strip_dates(v) for k, v in value.items() if k not in DATE_KEYS}
    if isinstance(value, list):
        return [strip_dates(v) for v in value]
    return value


def committed(path: str) -> bytes | None:
    result = subprocess.run(["git", "show", f"HEAD:{path}"], cwd=ROOT, capture_output=True)
    return result.stdout if result.returncode == 0 else None


def same(path: str, old: bytes, new: bytes) -> bool:
    if old == new:
        return True
    if path.endswith(".json"):
        try:
            return strip_dates(json.loads(old)) == strip_dates(json.loads(new))
        except ValueError:
            return False
    return False


def main() -> int:
    changed = []
    for file in sorted((ROOT / GENERATED).iterdir()):
        if not file.is_file():
            continue
        path = f"{GENERATED}/{file.name}"
        old = committed(path)
        if old is None or not same(path, old, file.read_bytes()):
            changed.append(path)
    for path in changed:
        print(path)
    return 0 if changed else 1


if __name__ == "__main__":
    sys.exit(main())
