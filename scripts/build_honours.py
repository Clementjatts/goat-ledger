#!/usr/bin/env python3
"""Pull team trophies, individual awards, and record lines from Wikipedia.

Team trophies and individual awards come from the Honours section of each
player's Wikipedia article. Record lines come from the Records section of
each career-achievements article. Wiki markup, references, and templates are
removed. Lines that are media listicles ("Listed in …") or nominations are
kept out of the records file so the two players are not padded by roundup
articles. The same filters are used for both.

Re-run after build_dataset.py. Output is data/generated/honours.json and
data/generated/records.json.
"""

from __future__ import annotations

import json
import os
import re
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / "data" / "cache"
OUT = ROOT / "data" / "generated"
UA = "TheGOATLedger/1.0 (career records dataset; local research build)"

PLAYERS = {
    "messi": {
        "article": "Lionel_Messi",
        "records_article": "List_of_career_achievements_by_Lionel_Messi",
        "honours_url": "https://en.wikipedia.org/wiki/Lionel_Messi#Honours",
        "records_url": "https://en.wikipedia.org/wiki/List_of_career_achievements_by_Lionel_Messi#Records",
    },
    "ronaldo": {
        "article": "Cristiano_Ronaldo",
        "records_article": "List_of_career_achievements_by_Cristiano_Ronaldo",
        "honours_url": "https://en.wikipedia.org/wiki/Cristiano_Ronaldo#Honours",
        "records_url": "https://en.wikipedia.org/wiki/List_of_career_achievements_by_Cristiano_Ronaldo#Records",
    },
}

SKIP_RECORD = re.compile(
    r"^(listed in|ranked|nominated|shortlisted|included in|named in|voted)\b",
    re.I,
)


def fetch_wikitext(page: str) -> str:
    CACHE.mkdir(parents=True, exist_ok=True)
    cache = CACHE / f"wiki-text-{page}.json"
    max_age = float(os.environ.get("GOAT_CACHE_HOURS", "12")) * 3600
    if cache.exists() and time.time() - cache.stat().st_mtime < max_age:
        payload = json.loads(cache.read_text(encoding="utf-8"))
    else:
        url = "https://en.wikipedia.org/w/api.php?" + urllib.parse.urlencode({
            "action": "parse",
            "page": page,
            "prop": "wikitext",
            "format": "json",
            "redirects": 1,
        })
        request = urllib.request.Request(url, headers={"User-Agent": UA})
        for attempt in range(5):
            try:
                with urllib.request.urlopen(request, timeout=90) as response:
                    payload = json.loads(response.read().decode("utf-8"))
                break
            except urllib.error.HTTPError as exc:
                # Wikipedia rate-limits with 429: wait and retry, anything else fails.
                if exc.code != 429 or attempt == 4:
                    raise
                time.sleep(15 * (attempt + 1))
        cache.write_text(json.dumps(payload), encoding="utf-8")
    return payload["parse"]["wikitext"]["*"]


def section_text(wikitext: str, titles: set[str], page: str) -> str:
    """Return one top-level section, found by its heading.

    Section numbers move whenever an editor adds or removes a heading, so they
    can't be stored here. A missing heading stops the build.
    """
    lines = wikitext.splitlines()
    start = None
    for number, raw in enumerate(lines):
        line = re.sub(r"<!--.*?-->", "", raw).strip()
        heading = re.match(r"^==([^=].*?)==$", line)
        if not heading:
            continue
        if start is not None:
            return "\n".join(lines[start:number])
        if heading.group(1).strip().lower() in titles:
            start = number
    if start is None:
        raise SystemExit(f"{page}: no top-level section named {' or '.join(sorted(titles))}")
    return "\n".join(lines[start:])


def strip_templates(text: str) -> str:
    output = []
    index = 0
    while index < len(text):
        if text.startswith("{{", index):
            depth = 0
            cursor = index
            while cursor < len(text):
                if text.startswith("{{", cursor):
                    depth += 1
                    cursor += 2
                elif text.startswith("}}", cursor):
                    depth -= 1
                    cursor += 2
                    if depth == 0:
                        break
                else:
                    cursor += 1
            index = cursor
        else:
            output.append(text[index])
            index += 1
    return "".join(output)


def clean_inline(text: str) -> str:
    text = re.sub(r"<ref[^>]*>.*?</ref>", " ", text, flags=re.S | re.I)
    text = re.sub(r"<ref[^>]*/>", " ", text, flags=re.I)
    text = re.sub(r"<!--.*?-->", " ", text, flags=re.S)
    text = strip_templates(text)
    text = re.sub(r"\[\[(?:[^|\]]+\|)?([^\]]+)\]\]", r"\1", text)
    text = re.sub(r"\[https?://[^\s\]]+\s+([^\]]+)\]", r"\1", text)
    text = re.sub(r"'{2,}", "", text)
    text = text.replace("&nbsp;", " ")
    text = re.sub(r"\s+", " ", text).strip(" *:— \n")
    return strip_table_attr_leak(text)


def strip_table_attr_leak(text: str) -> str:
    """Drop wiki table attributes that leaked in front of the cell text.

    A section header sometimes arrives as
    'colspan="3" style="..." class="table-na" |World records'.
    When the text before the first pipe is attribute markup, or the cell
    starts with colspan=, everything up to and including that pipe is removed.
    """
    if "|" not in text:
        return text
    head, _, tail = text.partition("|")
    if re.match(r"(?i)colspan\s*=", head.strip()) or re.search(
        r"(?i)(?:^|[\s;])(?:colspan|rowspan|style|class|align|valign|width|bgcolor|scope|abbr)\s*=",
        head,
    ):
        return strip_table_attr_leak(tail.strip())
    return text


def parse_honours(wikitext: str) -> dict:
    team = None
    kind = "team"
    groups: list[dict] = []
    index = {}

    def group_for(name: str) -> dict:
        key = (kind, name)
        if key not in index:
            row = {"kind": kind, "team": name, "items": []}
            index[key] = row
            groups.append(row)
        return index[key]

    for raw in wikitext.splitlines():
        line = raw.strip()
        if not line or line.startswith("[[File:") or line.startswith("=="):
            heading = re.match(r"^(=+)\s*(.*?)\s*\1$", line)
            if heading:
                title = clean_inline(heading.group(2))
                if re.search(r"individual", title, re.I):
                    kind = "individual"
                    team = "Individual"
                elif title.lower() not in {"honours", "honors"}:
                    team = title
            continue
        stripped = strip_templates(re.sub(r"<ref[^>]*>.*?</ref>", " ", line, flags=re.S | re.I))
        stripped = re.sub(r"<!--.*?-->", " ", stripped, flags=re.S).strip()
        if not stripped:
            continue
        bold = re.match(r"^'''(.+?)'''", stripped)
        if bold and not stripped.startswith("*"):
            team = clean_inline(bold.group(1))
            if re.search(r"individual", team, re.I):
                kind = "individual"
                team = "Individual"
            continue
        if stripped.startswith("*") and not stripped.startswith("**"):
            item = clean_inline(stripped.lstrip("*").strip())
            if not item or item.lower().startswith("see also"):
                continue
            label, _, detail = item.partition(":")
            group_for(team or "Honours")["items"].append({
                "competition": label.strip(),
                "detail": detail.strip() or None,
            })
    return {"groups": groups}


def parse_record_table(wikitext: str) -> tuple[list[dict], str | None]:
    updated = None
    found = re.search(r"\{\{Updated\|([^}]+)\}\}", wikitext)
    if found:
        updated = found.group(1).strip()
    section = "Records"
    records = []
    cells: list[str] = []

    def flush() -> None:
        nonlocal section
        if not cells:
            return
        joined = " ".join(cells)
        if "colspan" in joined.lower() and "'''" in joined:
            # clean_inline strips a leading colspan="…" | attribute leak.
            section = clean_inline(joined) or section
            cells.clear()
            return
        cleaned = [clean_inline(cell) for cell in cells]
        cleaned = [cell for cell in cleaned if cell and cell.lower() not in {"date", "record", "ref.", "reference"}]
        if len(cleaned) >= 2:
            text = cleaned[-1] if len(cleaned) == 2 and len(cleaned[0]) < 40 else cleaned[0]
            # Prefer the longer prose cell as the record, the shorter as the date.
            prose = max(cleaned, key=len)
            when = min(cleaned, key=len) if len(cleaned) > 1 else None
            if when == prose:
                when = None
            if prose and not SKIP_RECORD.search(prose):
                records.append({"section": section, "date": when, "text": prose})
        elif len(cleaned) == 1 and not SKIP_RECORD.search(cleaned[0]):
            records.append({"section": section, "date": None, "text": cleaned[0]})
        cells.clear()

    for raw in wikitext.splitlines():
        line = raw.strip()
        if line.startswith("|-"):
            flush()
            continue
        if line.startswith("|}"):
            flush()
            break
        if line.startswith("|"):
            cells.append(line[1:].strip())
    flush()
    return records, updated


# Headings that say nothing on their own. Most repeat under every group.
RECORD_LEAVES = {"records", "performances", "titles and awards"}


def record_path(path: dict[int, str], level: int, title: str) -> dict[int, str]:
    """The headings a record line sits under, such as National records, Spain."""
    kept = {depth: name for depth, name in path.items() if depth < level}
    if title and title.lower() not in RECORD_LEAVES:
        kept[level] = "European records" if title == "Europe records" else title
    return kept


def parse_records(wikitext: str) -> tuple[list[dict], str | None]:
    if "{|" in wikitext:
        table_rows, updated = parse_record_table(wikitext)
        if table_rows:
            return table_rows, updated
    section = "Records"
    path: dict[int, str] = {}
    records = []
    updated = None
    found = re.search(r"\{\{Updated\|([^}]+)\}\}", wikitext)
    if found:
        updated = found.group(1).strip()
    for raw in wikitext.splitlines():
        line = raw.strip()
        heading = re.match(r"^(=+)\s*(.*?)\s*\1$", line)
        if heading:
            path = record_path(path, len(heading.group(1)), clean_inline(heading.group(2)))
            section = ": ".join(path.values()) or section
            continue
        if not line.startswith("*") or line.startswith("**"):
            continue
        text = clean_inline(line.lstrip("*").strip())
        if not text or SKIP_RECORD.search(text):
            continue
        records.append({"section": section, "date": None, "text": text})
    return records, updated


def award_family(name: str) -> str:
    lowered = name.lower()
    if "dream team" in lowered or "fifpro" in lowered or "world 11" in lowered:
        return "selection"
    if "world player of the year" in lowered or "the best fifa men's player" in lowered:
        return "fifa_best"
    if "ballon" in lowered:
        return "ballon"
    if any(token in lowered for token in ("golden boot", "golden shoe", "pichichi", "top scorer", "top goalscorer")):
        return "boot"
    return "other"


def award_seasons(detail: str | None) -> list[dict]:
    if not detail:
        return []
    seasons = []
    for part in re.split(r",\s*", detail.strip().rstrip(",")):
        part = part.strip()
        span = re.match(r"^(\d{4})\s*[–−-]\s*(\d{2,4})$", part)
        if span:
            start = int(span.group(1))
            end_raw = span.group(2)
            end = int(end_raw) if len(end_raw) == 4 else (start // 100) * 100 + int(end_raw)
            if end < start:
                end += 100
            label = part.replace("−", "–").replace("-", "–")
            seasons.append({"label": label, "sort": end})
            continue
        year = re.match(r"^(\d{4})$", part)
        if year:
            value = int(year.group(1))
            seasons.append({"label": str(value), "sort": value})
    return seasons


def individual_timeline(honours: dict) -> dict:
    events = []
    unparsed = []
    for key, parsed in honours["players"].items():
        source = parsed.get("source_url")
        for group in parsed["groups"]:
            if group.get("kind") != "individual":
                continue
            for item in group["items"]:
                seasons = award_seasons(item.get("detail"))
                if not seasons:
                    unparsed.append({"player": key, "award": item["competition"], "detail": item.get("detail")})
                    continue
                family = award_family(item["competition"])
                for season in seasons:
                    events.append({
                        "player": key,
                        "award": item["competition"],
                        "family": family,
                        "season": season["label"],
                        "sort": season["sort"],
                        "source": source,
                    })
    events.sort(key=lambda row: (row["sort"], row["player"], row["award"]))
    return {
        "retrieved_on": honours["retrieved_on"],
        "note": (
            "Individual awards are the Individual lines in the Honours sections of the English Wikipedia player articles. "
            "A year or a season span in the detail becomes one mark. "
            "Where Wikipedia keeps a renamed award as one heading, the years stay on that heading and are not split. "
            "Runner-up finishes are not added. The same parse is used for both players."
        ),
        "events": events,
        "unparsed": unparsed,
    }


RETRIEVED_ON = os.environ.get("GOAT_RETRIEVED_ON") or date.today().isoformat()


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    honours = {
        "retrieved_on": RETRIEVED_ON,
        "note": "Team trophies and individual awards are the Honours sections of the English Wikipedia player articles, with wiki markup removed. Runner-up notes stay in the detail text when Wikipedia put them there. This is not a recount.",
        "players": {},
    }
    records = {
        "retrieved_on": RETRIEVED_ON,
        "note": "Record lines are taken from the Records sections of the English Wikipedia career-achievements articles. Media listicles and nominations are omitted. The same filter is used for both players. Each line's footnotes live on the Wikipedia page.",
        "players": {},
    }
    for key, meta in PLAYERS.items():
        honour_text = section_text(fetch_wikitext(meta["article"]), {"honours", "honors"}, meta["article"])
        record_text = section_text(fetch_wikitext(meta["records_article"]), {"records"}, meta["records_article"])
        parsed = parse_honours(honour_text)
        parsed["source_url"] = meta["honours_url"]
        record_rows, updated = parse_records(record_text)
        if not parsed["groups"] or not record_rows:
            raise SystemExit(f"{key}: honours or records came back empty, so nothing was written")
        honours["players"][key] = parsed
        records["players"][key] = {
            "source_url": meta["records_url"],
            "updated": updated,
            "items": record_rows,
        }
        print(key, "honour groups", len(parsed["groups"]), "items", sum(len(g["items"]) for g in parsed["groups"]), "records", len(record_rows))
    (OUT / "honours.json").write_text(json.dumps(honours, ensure_ascii=False, indent=2), encoding="utf-8")
    (OUT / "records.json").write_text(json.dumps(records, ensure_ascii=False, indent=2), encoding="utf-8")
    timeline = individual_timeline(honours)
    (OUT / "individual-honours.json").write_text(json.dumps(timeline, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print("individual awards", len(timeline["events"]), "unparsed", len(timeline["unparsed"]))


if __name__ == "__main__":
    main()
