#!/usr/bin/env python3
"""Build The GOAT Ledger datasets from Transfermarkt.

What this downloads
-------------------
* All-goals pages (plus view), one row per goal, including minute, body part
  or penalty, the score at the time, and the teammate credited with the assist:
  https://www.transfermarkt.com/cristiano-ronaldo/alletore/spieler/8198/plus/1
  https://www.transfermarkt.com/lionel-messi/alletore/spieler/28003/plus/1
* Match feeds (appearances, minutes, assist counts, opponent, round code):
  https://www.transfermarkt.com/ceapi/performance-game/8198
  https://www.transfermarkt.com/ceapi/performance-game/28003
* Competition and club names:
  https://tmapi.transfermarkt.technology/competition/{id}
  https://tmapi.transfermarkt.technology/clubs?ids[]=...

Nothing in the output is typed in by hand except the published comparison
totals in PUBLISHED, which are quoted from the pages listed there, and the
competition classification below. Re-run this script to refresh. Cached
responses live in data/cache and are not committed.

Scope (identical for both players)
-----------------------------------
top_level  Senior club and senior national-team matches. This includes
           domestic leagues (MLS Cup Playoffs included; they are the 7 goals
           that bring Messi's league total to the Wikipedia figure), domestic
           cups and super cups, continental club competitions, the Arab Club
           Champions Cup, senior tournament matches, qualifiers and senior
           international friendlies.
youth      Under-17, under-20, under-21 and Olympic matches.
lower_division  Barcelona C in Segunda División B.

The Wikipedia top-level career totals (988 and 937 as of 4 December 2026)
match this classification on the club side exactly. The remaining gap is
senior national-team goals that Transfermarkt lists and that aggregate does
not. Those matches are written into the build report. They are not dropped.

Assist rows come from the match feed's `assists` count. That feed does not
name the scorer. The scorer column is therefore null on every row, on purpose.
`goalsScoredTotalOfficial` and `assistsOfficial` are sparse internal flags
(La Liga goals are almost all unmarked) and are not used as totals.

Watch links come from data/video-links.json. Each goal or assist is
joined on the player, the match id and whether the row is a goal or an
assist. This script copies those URLs. It never builds a search URL and
it never invents a video id.
"""

from __future__ import annotations

import csv
import http.client
import json
import os
import re
import time
import urllib.error
import urllib.parse
import urllib.request
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timedelta
from pathlib import Path

from bs4 import BeautifulSoup

from goal_details import update_details
from goal_distance import attach_distances
from match_events import attach as attach_match_events
from match_events import coverage as match_coverage
from match_events import fetch_events

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / "data" / "cache"
OUT = ROOT / "data" / "generated"
# The day the data was pulled. GOAT_RETRIEVED_ON pins it (YYYY-MM-DD) for a rebuild from cache.
RETRIEVED_ON = os.environ.get("GOAT_RETRIEVED_ON") or date.today().isoformat()
UA = "TheGOATLedger/1.0 (career records dataset; local research build)"

PLAYERS = {
    "messi": {
        "id": "28003",
        "name": "Lionel Messi",
        "short": "Messi",
        "dob": "1987-06-24",
        "country": "Argentina",
        "goals_url": "https://www.transfermarkt.com/lionel-messi/alletore/spieler/28003/plus/1",
        "feed_url": "https://www.transfermarkt.com/ceapi/performance-game/28003",
    },
    "ronaldo": {
        "id": "8198",
        "name": "Cristiano Ronaldo",
        "short": "Ronaldo",
        "dob": "1985-02-05",
        "country": "Portugal",
        "goals_url": "https://www.transfermarkt.com/cristiano-ronaldo/alletore/spieler/8198/plus/1",
        "feed_url": "https://www.transfermarkt.com/ceapi/performance-game/8198",
    },
}

# Competition ids confirmed against tmapi names on 12 Dec 2026.
YOUTH_IDS = {"17EU", "20WC", "2SAM", "AA17", "OLYM", "U17Q", "U21Q"}
LOWER_IDS = {"ES3C"}
FRIENDLY_IDS = {"FS"}
TOURNAMENT_IDS = {
    "FIWC": "world_cup",
    "WMQ4": "world_cup_qualifier",
    "WMQ6": "world_cup_qualifier",
    "POWM": "world_cup_qualifier",
    "EURO": "euros",
    "EMQ": "euro_qualifier",
    "POEM": "euro_qualifier",
    "COPA": "copa_america",
    "CA16": "copa_america",
    "UNLA": "nations_league",
    "UNFI": "nations_league_finals",
    "CONC": "confederations_cup",
    "AFT": "finalissima",
}
KNOCKOUT_ROUNDS = {
    "SZ": "Round of 32",
    "AF": "Round of 16",
    "AFR": "Round of 16",
    "AFH": "Round of 16",
    "VF": "Quarter-final",
    "VFR": "Quarter-final",
    "VFH": "Quarter-final",
    "HF": "Semi-final",
    "HFR": "Semi-final",
    "HFH": "Semi-final",
    "FF": "Final",
    "PD": "Third-place match",
}
KNOCKOUT_COMPETITIONS = {"FIWC", "EURO", "COPA", "CA16", "UNFI", "CONC"}
LEAGUE_NAMES = {
    "GB1": "Premier League",
    "ES1": "La Liga",
    "IT1": "Serie A",
    "SA1": "Saudi Pro League",
    "FR1": "Ligue 1",
    "MLS1": "MLS",
    "POUS": "MLS Cup Playoffs",
    "PO1": "Liga Portugal",
}
TYPE_SIMPLE = {
    "Left-footed shot": "left",
    "Right-footed shot": "right",
    "Header": "header",
    "Penalty": "penalty",
    "Direct free kick": "free_kick",
}
MONTHS = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
]

PUBLISHED = {
    "goals": [
        {
            "id": "wikipedia_toplevel",
            "label": "Wikipedia top-level list",
            "messi": 937,
            "ronaldo": 988,
            "as_of": "2026-12-04",
            "url": "https://en.wikipedia.org/wiki/List_of_footballers_with_500_or_more_goals",
            "note": "As of 4 December 2026. Club and country: Messi 811 + 126, Ronaldo 842 + 146. League / cup / continental: Messi 579 / 71 / 161, Ronaldo 610 / 57 / 175. The same page's RSSSF section uses an older, wider cut and is listed separately.",
            "club_buckets": {
                "messi": {"domestic_league": 579, "domestic_cup": 71, "continental": 161},
                "ronaldo": {"domestic_league": 610, "domestic_cup": 57, "continental": 175},
            },
        },
        {
            "id": "thethousandgoals",
            "label": "The Thousand Goals",
            "messi": None,
            "ronaldo": 988,
            "as_of": "2026-12-04",
            "url": "https://thethousandgoals.com/en/how-many-goals/",
            "note": "Ronaldo only. 842 club + 146 Portugal after the 4 December 2026 goal. Defines official senior goals as league, cups, super cups, continental competitions and senior internationals. Club friendlies and shoot-out kicks are excluded. No paired Messi total on this page.",
        },
        {
            "id": "sporting_news",
            "label": "Sporting News",
            "messi": 937,
            "ronaldo": 988,
            "as_of": "2026-12-08",
            "url": "https://www.sportingnews.com/en/football/news/cristiano-ronaldo-1000-goal-cr7-career-soccer-history-record/fc9619a155e93e866a5871ee",
            "note": "As of 8 December 2026. Ronaldo 988, Messi 937, official matches only. The article includes Ronaldo's six Arab Club Champions Cup goals and notes that some databases leave them out. It also gives Ronaldo 293 assists and 1,347 appearances.",
        },
        {
            "id": "rsssf_all_levels",
            "label": "RSSSF, all official levels",
            "messi": 948,
            "ronaldo": 994,
            "as_of": "2026-07-19",
            "url": "https://www.rsssf.org/players/prolific.html",
            "note": "Last updated after matches on 19 July 2026 (page copyright note also says 29 November 2026). Wider than top-level: RSSSF counts regional, reserve and youth selections. These figures are behind December 2026 and are not a current total.",
        },
        {
            "id": "rsssf_toplevel",
            "label": "RSSSF, top level",
            "messi": 921,
            "ronaldo": 978,
            "as_of": "2026-07-19",
            "url": "https://www.rsssf.org/players/prolific.html",
            "note": "Preliminary top-level list on the same RSSSF page, same July 2026 cutoff. Behind the December Wikipedia top-level figures.",
        },
    ],
    "assists": [
        {
            "id": "wikipedia_goatnumbers",
            "label": "Wikipedia via goatnumbers",
            "messi": 428,
            "ronaldo": 261,
            "as_of": "2026-12-10",
            "url": "https://goatnumbers.com/football/messi-vs-ronaldo/",
            "note": "goatnumbers.com states the figures are from Wikipedia, as of 10 December 2026, and also lists 937 and 988 goals and 1,187 and 1,347 appearances. ESPN's 2 November 2026 tracker had the same assist pair (428 and 261) with an older Ronaldo goal total of 985.",
            "also": "https://www.espn.com.sg/espn/story/_/id/50357130/messi-ronaldo-latest-updates-goat-lionel-messi-winner-937-cristiano-ronaldo-ballon-dor-all-phantom-goal-hattrick-15-away-1000",
        },
        {
            "id": "messivsronaldo_all_types",
            "label": "messivsronaldo.app, all assist types",
            "messi": 534,
            "ronaldo": 354,
            "as_of": "2026-12-12",
            "url": "https://www.messivsronaldo.app/detailed-stats/all-assists/",
            "note": "Career totals displayed when the page was retrieved on 12 December 2026. The page says the list adds Opta assists, deflected passes, goalkeeper and post rebounds, own-goal assists, and penalties or free kicks won. A penalty won counts only if a teammate scores it.",
        },
        {
            "id": "sporting_news_ronaldo",
            "label": "Sporting News (Ronaldo only)",
            "messi": None,
            "ronaldo": 293,
            "as_of": "2026-12-08",
            "url": "https://www.sportingnews.com/en/football/news/cristiano-ronaldo-1000-goal-cr7-career-soccer-history-record/fc9619a155e93e866a5871ee",
            "note": "Ronaldo 293 assists as of 8 December 2026, in the same breakdown as the 988 goals. Messi's assists are not in that table.",
        },
        {
            "id": "messistat",
            "label": "MessiStat (Messi only)",
            "messi": 409,
            "ronaldo": None,
            "as_of": "2026-12-12",
            "url": "https://www.messistat.com/en",
            "note": "The page says it was updated 12 December 2026. Its summary table lists 409 official assists and 451 under Transfermarkt criteria. A later answer on the same page says 407 official and 451 Transfermarkt. Both sentences are on the page; this row keeps the summary-table 409 and does not silently pick 407. No Ronaldo total is published there.",
        },
    ],
    "appearances": [
        {
            "id": "goatnumbers_appearances",
            "label": "goatnumbers / Wikipedia",
            "messi": 1187,
            "ronaldo": 1347,
            "as_of": "2026-12-10",
            "url": "https://goatnumbers.com/football/messi-vs-ronaldo/",
            "note": "Appearances as of 10 December 2026, attributed to Wikipedia. ESPN's 4 December 2026 Ronaldo tracker and Sporting News on 8 December 2026 also say 1,347 Ronaldo appearances. MessiStat on 12 December 2026 says 1,187 Messi appearances.",
        }
    ],
}


# Feeds and all-goals pages change after every match, so their cached copies
# expire after CACHE_HOURS (default 12; set GOAT_CACHE_HOURS=0 to refetch
# everything). Match reports under matches/ describe finished games and are
# kept for good.
CACHE_HOURS = float(os.environ.get("GOAT_CACHE_HOURS", "12"))


def cache_fresh(path: Path, cache_name: str) -> bool:
    if cache_name.startswith("matches/"):
        return True
    return (time.time() - path.stat().st_mtime) < CACHE_HOURS * 3600


def fetch(url: str, cache_name: str, accept: str = "*/*") -> bytes:
    CACHE.mkdir(parents=True, exist_ok=True)
    path = CACHE / cache_name
    if path.exists() and path.stat().st_size > 0 and cache_fresh(path, cache_name):
        return path.read_bytes()
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": accept, "Accept-Language": "en-US,en;q=0.9"})
    last = None
    for attempt in range(4):
        try:
            with urllib.request.urlopen(req, timeout=90) as response:
                data = response.read()
            path.write_bytes(data)
            return data
        except (urllib.error.URLError, TimeoutError, http.client.HTTPException, ConnectionError, OSError) as exc:
            last = exc
            if isinstance(exc, urllib.error.HTTPError) and exc.code == 429:
                # Rate limited (Wikipedia does this): wait as asked, or back off harder.
                retry_after = exc.headers.get("Retry-After") if exc.headers else None
                time.sleep(float(retry_after) if retry_after and retry_after.isdigit() else 15 * (attempt + 1))
                continue
            time.sleep(1.5 * (attempt + 1))
    raise RuntimeError(f"Failed to fetch {url}: {last}")


def fetch_json(url: str, cache_name: str) -> dict:
    return json.loads(fetch(url, cache_name, "application/json").decode("utf-8"))


def parse_score(text: str | None):
    if not text:
        return None
    match = re.search(r"(\d+)\s*:\s*(\d+)", text)
    if not match:
        return None
    lowered = text.lower()
    pens = "pen" in lowered
    return int(match.group(1)), int(match.group(2)), pens


def parse_minute(text: str | None):
    if not text:
        return None
    match = re.search(r"(\d+)", text)
    return int(match.group(1)) if match else None


def parse_tm_date(text: str) -> str:
    day, month, year = [int(part) for part in text.split("/")]
    year += 2000 if year < 80 else 1900
    return f"{year:04d}-{month:02d}-{day:02d}"


def human_date(iso: str) -> str:
    year, month, day = [int(part) for part in iso.split("-")]
    return f"{day} {MONTHS[month - 1]} {year}"


def season_label(season_id: int | None) -> str | None:
    if season_id is None:
        return None
    return f"{season_id}/{(season_id + 1) % 100:02d}"


def season_start(iso: str, category: str, competition: str | None) -> int:
    """Start year of the season a match belongs to, by its date.

    Transfermarkt files the 2022 World Cup under 2021/22 and an MLS year under
    the season before it. The ledger goes by date instead, 1 July to 30 June.
    Keep this the same as seasonStart in lib/periods.ts, where SEASON_RULE
    explains it. tests/periods.test.ts checks that the two agree.
    """
    year, month = int(iso[:4]), int(iso[5:7])
    if month < 7:
        return year - 1
    if month == 7 and (category == "international_tournament" or competition == "FIFA Club World Cup"):
        return year - 1
    if year == 2020 and month <= 8 and not category.startswith("international"):
        return year - 1
    return year


def age_years(dob: str, on: str) -> float:
    born = date.fromisoformat(dob)
    day = date.fromisoformat(on)
    return (day - born).days / 365.2425


VIDEO_LINKS_PATH = ROOT / "data" / "video-links.json"
ALLOWED_WATCH_HOSTS = {"www.youtube.com", "www.premierleague.com", "www.dailymotion.com", "footballia.eu"}
TIER_LABELS = (
    "official league/competition",
    "official club/national team",
    "broadcaster",
    "fan upload",
)
LINK_TYPES = ("single-goal match", "multi-goal match", "assist match")
WATCH_DEFINITION = (
    "Each row links to a specific video when one has been matched to that match. "
    "The link is never a search. Videos are matched by date, opponent and competition. "
    "Sources are tried in this order: official league or competition, then official club or national team, "
    "then a broadcaster, then fan uploads. A video is linked only when it names the opponent and the match date, "
    "or, for the Premier League archive, when the fixture title carries the season, or when an official upload "
    "appears on the day of the match or one of the two days after. A Footballia full match is linked when Footballia's goal list "
    "for that match names the scorer and the minute; watching it needs a free Footballia account. A few links rest on a title that "
    "identifies the fixture or the goal without printing the date, or open a career compilation at the time messivsronaldo.app lists for that goal or assist. Anything else is shown as \"No verified video\". "
    "That is partial coverage. The same rule applies to both players. An assist is labelled \"Match highlights\" "
    "unless the clip names the scorer. Fan uploads can be removed by their owners. Links are re-checked every week "
    "and removed after two failed checks in a row."
)
_VIDEO_LINKS: dict | None = None


def display_watch_label(record: dict) -> str:
    raw = (record.get("label") or "").strip()
    clip = (record.get("clip_type") or "").strip().lower()
    if clip == "full match" or raw.lower() == "full match":
        return "Full match"
    if raw.lower().startswith("clip of the goal he set up"):
        return raw
    if raw == "Goal clip" or clip == "goal clip":
        return "Goal"
    if raw:
        return raw
    return "Match highlights"


def load_video_links() -> dict:
    """Read the committed verified-link file once. Every URL comes from that file."""
    global _VIDEO_LINKS
    if _VIDEO_LINKS is not None:
        return _VIDEO_LINKS
    payload = json.loads(VIDEO_LINKS_PATH.read_text(encoding="utf-8"))
    by_key: dict[tuple[str, str, str], dict] = {}
    urls: set[str] = set()
    counts = {key: {"video": 0, "none": 0, "total": 0} for key in ("ronaldo", "messi")}
    for record in payload["links"]:
        kind = record.get("kind")
        if kind not in {"goal", "assist"}:
            kind = "assist" if record.get("link_type") == "assist match" else "goal"
        join = (record["player"], str(record["match_id"]), kind)
        by_key[join] = record
        bucket = counts[record["player"]]
        bucket["total"] += 1
        if record.get("status") == "video" and record.get("video_url"):
            bucket["video"] += 1
            urls.add(record["video_url"])
        else:
            bucket["none"] += 1
    _VIDEO_LINKS = {"by_key": by_key, "urls": urls, "counts": counts, "links": payload["links"]}
    return _VIDEO_LINKS


def empty_watch(label: str = "No verified video") -> dict:
    return {
        "kind": "none",
        "url": None,
        "label": label,
        "chip": None,
        "tier": None,
        "tier_label": None,
        "title": None,
        "evidence": None,
        "access_note": None,
        "clip_type": None,
    }


def video_for(player_key: str, match_id, kind: str) -> dict:
    """Look up one committed link. This function does not build a URL."""
    record = load_video_links()["by_key"].get((player_key, str(match_id or ""), kind))
    if not record or record.get("status") != "video" or not record.get("video_url"):
        return empty_watch((record or {}).get("no_video_text") or "No verified video")
    return {
        "kind": "video",
        "url": record["video_url"],
        "label": display_watch_label(record),
        "chip": record.get("source_chip"),
        "tier": record.get("source_tier"),
        "tier_label": record.get("source_tier_label"),
        "title": record.get("video_title"),
        "evidence": record.get("evidence"),
        "access_note": record.get("access_note"),
        "clip_type": record.get("clip_type"),
    }


def video_coverage_report() -> dict:
    catalog = load_video_links()
    report = {}
    for player in ("ronaldo", "messi"):
        own = [row for row in catalog["links"] if row["player"] == player]
        videos = [row for row in own if row.get("status") == "video"]
        by_type = {}
        for link_type in LINK_TYPES:
            group = [row for row in own if row.get("link_type") == link_type]
            by_type[link_type] = {
                "video": sum(1 for row in group if row.get("status") == "video"),
                "total": len(group),
            }
        report[player] = {
            "video": len(videos),
            "none": len(own) - len(videos),
            "total": len(own),
            "partial": True,
            "by_type": by_type,
            "by_tier": {
                label: sum(1 for row in videos if row.get("source_tier_label") == label)
                for label in TIER_LABELS
            },
        }
    return report


def add_missing_video_placeholders(built: dict) -> None:
    """Give each new goal or assist match a "No verified video" record.

    A match played since the last refresh has no entry in data/video-links.json,
    and assert_verified_watches refuses any row without one. This adds a
    status "none" record for each such match, so an unattended refresh can
    publish new goals straight away. It never adds a URL: a video still has to
    be verified and written into the file by hand.
    """
    global _VIDEO_LINKS
    payload = json.loads(VIDEO_LINKS_PATH.read_text(encoding="utf-8"))
    known = {
        (r["player"], str(r["match_id"]), r.get("kind") or ("assist" if r.get("link_type") == "assist match" else "goal"))
        for r in payload["links"]
    }
    sides = {r["player"]: r.get("side") for r in payload["links"]}
    added = []
    for key in PLAYERS:
        goals_per_match = Counter(str(row.get("match_id") or "") for row in built[key]["goals"])
        for kind, rows in (("goal", built[key]["goals"]), ("assist", built[key]["assists"])):
            for row in rows:
                match_id = str(row.get("match_id") or "")
                if not match_id or (key, match_id, kind) in known:
                    continue
                known.add((key, match_id, kind))
                if kind == "assist":
                    link_type = "assist match"
                elif goals_per_match[match_id] > 1:
                    link_type = "multi-goal match"
                else:
                    link_type = "single-goal match"
                added.append({
                    "player": key,
                    "side": sides.get(key),
                    "match_id": match_id,
                    "kind": kind,
                    "link_type": link_type,
                    "match_date": row.get("date"),
                    "status": "none",
                    "video_url": None,
                    "source_chip": None,
                    "source_tier": None,
                    "source_tier_label": None,
                    "clip_type": None,
                    "label": None,
                    "video_title": None,
                    "evidence": None,
                    "access_note": None,
                    "no_video_text": "No verified video",
                    "link_key": None,
                })
    if not added:
        return
    order = ["ronaldo", "messi"]  # the file lists Ronaldo first, each player by date
    links = payload["links"] + added
    links.sort(key=lambda r: (order.index(r["player"]), r.get("match_date") or ""))
    payload["links"] = links
    VIDEO_LINKS_PATH.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    _VIDEO_LINKS = None
    for record in added:
        print("new match without a video:", record["player"], record["kind"], record["match_id"], record["match_date"])


def assert_verified_watches(built: dict) -> None:
    catalog = load_video_links()
    by_key = catalog["by_key"]
    dates_for_url: dict[str, str] = {}
    for key in PLAYERS:
        video_keys: set[tuple[str, str, str]] = set()
        ledger_keys: set[tuple[str, str, str]] = set()
        for kind, rows in (("goal", built[key]["goals"]), ("assist", built[key]["assists"])):
            for row in rows:
                match_id = str(row.get("match_id") or "")
                join = (key, match_id, kind)
                ledger_keys.add(join)
                record = by_key.get(join)
                if record is None:
                    raise SystemExit(f"{key} {kind} match {match_id} has no committed video link")
                watch = row.get("watch") or {}
                kind_name = watch.get("kind")
                if kind_name not in {"video", "none"}:
                    raise SystemExit(f"{key} watch.kind is {kind_name}")
                url = watch.get("url") or ""
                if "results?search_query" in url or "search_query" in url:
                    raise SystemExit("watch link is still a search")
                if record.get("status") == "video":
                    if kind_name != "video" or url != record.get("video_url"):
                        raise SystemExit(f"{key} {match_id} {kind} does not use the committed video")
                    if not watch.get("chip") or not watch.get("tier"):
                        raise SystemExit(f"{key} {match_id} video is missing a source")
                    parsed = urllib.parse.urlparse(url)
                    if parsed.scheme != "https" or parsed.netloc not in ALLOWED_WATCH_HOSTS:
                        raise SystemExit(f"watch host is not allowed: {url}")
                    if url not in catalog["urls"]:
                        raise SystemExit(f"watch url is not in the committed file: {url}")
                    previous = dates_for_url.get(url)
                    if previous and previous != row.get("date"):
                        raise SystemExit(f"{url} is used on {previous} and {row.get('date')}")
                    dates_for_url[url] = row.get("date")
                    video_keys.add(join)
                elif kind_name != "none" or watch.get("url"):
                    raise SystemExit(f"{key} {match_id} {kind} should have no video")
        expected = catalog["counts"][key]
        if len(video_keys) != expected["video"]:
            raise SystemExit(f"{key} video count {len(video_keys)} != committed {expected['video']}")
        file_keys = {item for item in by_key if item[0] == key}
        if ledger_keys != file_keys or len(ledger_keys) != expected["total"]:
            raise SystemExit(f"{key} match-link count {len(ledger_keys)} != committed {expected['total']}")


YOUTH_SIDE = re.compile(r"\b(u-?\d{2}|under[-\s]?\d{2}|olympic|olympia|youth)\b", re.I)


def is_youth_side(name: str | None) -> bool:
    """True when the side he played for is a youth or Olympic selection.

    Transfermarkt files some of those matches under International Friendlies.
    The senior totals count a match as senior only when the team name is the
    senior national side. The same test is used for both players.
    """
    return bool(name and YOUTH_SIDE.search(name))


def apply_scope(category: str, team: str | None) -> tuple[str, str]:
    if is_youth_side(team):
        category = "youth"
    scope = "top_level" if category not in {"youth", "lower_division", "unclassified"} else category
    return category, scope


def category_for(competition_id: str, type_id: int | None) -> str:
    if competition_id in YOUTH_IDS or type_id in (17, 20):
        return "youth"
    if competition_id in LOWER_IDS:
        return "lower_division"
    if competition_id in FRIENDLY_IDS:
        return "international_friendly"
    if competition_id in TOURNAMENT_IDS or competition_id == "POUS":
        return "domestic_league" if competition_id == "POUS" else "international_tournament"
    if type_id == 1:
        return "domestic_league"
    if type_id in (8, 9, 14):
        return "domestic_cup"
    if type_id in (10, 13):
        return "continental"
    if type_id in (11, 19):
        return "international_tournament"
    return "unclassified"


def tournament_family(competition_id: str) -> str | None:
    if competition_id in FRIENDLY_IDS:
        return "friendly"
    return TOURNAMENT_IDS.get(competition_id)


def round_name(code: str | None, matchday: str | None) -> str | None:
    if code in KNOCKOUT_ROUNDS:
        return KNOCKOUT_ROUNDS[code]
    if matchday:
        return matchday
    if code and re.fullmatch(r"[A-Z0-9]", code):
        return f"Group {code}"
    return code or matchday


def simple_type(raw: str | None) -> str:
    if not raw or raw.strip().lower() in {"", "not reported"}:
        return "not_reported"
    return TYPE_SIMPLE.get(raw.strip(), "other")


def decisive(venue: str | None, at_score: str | None, final_score: str | None) -> dict:
    blank = {"equaliser": None, "winning_goal": None, "go_ahead": None, "decisive_note": None}
    if venue not in {"H", "A"}:
        blank["decisive_note"] = "Venue is not home or away, so the side that scored cannot be read from the scoreline."
        return blank
    at = parse_score(at_score)
    if not at:
        blank["decisive_note"] = "Transfermarkt did not list the score at the time of the goal."
        return blank
    home, away, _ = at
    if venue == "H":
        previous = (home - 1, away)
        player_after, opp_after = home, away
    else:
        previous = (home, away - 1)
        player_after, opp_after = away, home
    if previous[0] < 0 or previous[1] < 0:
        blank["decisive_note"] = "The score at the time of the goal does not leave a valid previous score."
        return blank
    player_before = previous[0] if venue == "H" else previous[1]
    opp_before = previous[1] if venue == "H" else previous[0]
    equaliser = player_after == opp_after
    go_ahead = player_before == opp_before and player_after > opp_after
    final = parse_score(final_score)
    winning = None
    note = None
    if go_ahead and final and final[2]:
        note = "The match was decided on penalties. The open-play winning goal is not inferred from the shoot-out score."
    elif go_ahead and final:
        final_home, final_away, _ = final
        player_final = final_home if venue == "H" else final_away
        opp_final = final_away if venue == "H" else final_home
        # Opponent's final tally is no higher than it was when the lead was taken,
        # so the lead cannot have been cancelled. This misses some true winners
        # in matches where the opponent scored a consolation.
        winning = bool(player_final > opp_final and opp_final <= opp_after)
        if not winning and player_final > opp_final:
            note = "He gave his team the lead and they won, but the opponent scored afterwards, so this is not counted as the winning goal."
    elif go_ahead:
        note = "Final score was not available, so a winning goal was not inferred."
    return {
        "equaliser": equaliser,
        "winning_goal": winning,
        "go_ahead": go_ahead,
        "decisive_note": note,
    }


def load_competitions(ids: list[str]) -> dict:
    def one(cid: str):
        payload = fetch_json(
            f"https://tmapi.transfermarkt.technology/competition/{cid}",
            f"comp-{cid}.json",
        )
        data = payload["data"]
        return cid, {
            "id": cid,
            "name": data.get("name"),
            "type_id": (data.get("baseDetails") or {}).get("typeId") or data.get("typeId"),
        }

    found = {}
    with ThreadPoolExecutor(max_workers=8) as pool:
        for cid, row in pool.map(one, ids):
            found[cid] = row
    return found


def load_clubs(ids: list[str]) -> dict:
    found = {}
    pending = list(ids)
    step = 40
    for start in range(0, len(pending), step):
        chunk = pending[start : start + step]
        query = "&".join("ids[]=" + urllib.parse.quote(cid) for cid in chunk)
        cache = "clubs-" + chunk[0] + "-" + chunk[-1] + ".json"
        payload = fetch_json(f"https://tmapi.transfermarkt.technology/clubs?{query}", cache)
        for club in payload["data"]:
            base = club.get("baseDetails") or {}
            found[str(club["id"])] = {
                "id": str(club["id"]),
                "name": club.get("name"),
                "short": base.get("shortName") or club.get("name"),
                "national": bool(base.get("isNationalTeam")),
            }
    return found


def parse_goals(html: bytes) -> tuple[list[dict], dict]:
    soup = BeautifulSoup(html, "html.parser")
    tbody = max(soup.find_all("tbody"), key=lambda node: len(node.find_all("tr", recursive=False)))
    footer = re.search(r"Matches:\s*([\d,]+);\s*Goals:\s*([\d,]+)", soup.get_text(" ", strip=True))
    expected = {
        "matches": int(footer.group(1).replace(",", "")) if footer else None,
        "goals": int(footer.group(2).replace(",", "")) if footer else None,
    }
    goals = []
    current = None
    order = 0
    for tr in tbody.find_all("tr", recursive=False):
        cells = tr.find_all("td", recursive=False)
        text = tr.get_text(" ", strip=True)
        if text.startswith("Season") or text.startswith("Matches:"):
            continue
        if len(cells) == 1 and cells[0].get("colspan"):
            inner = cells[0].find_all("td")
            minute = inner[0].get_text(" ", strip=True) if inner else ""
            if not re.match(r"^\d+", minute) or current is None:
                continue
            assist_cell = inner[3] if len(inner) > 3 else None
            assist_link = assist_cell.find("a") if assist_cell else None
            order += 1
            goals.append({
                **current,
                "source_order": order,
                "minute": minute,
                "at_score": inner[1].get_text(" ", strip=True) if len(inner) > 1 else None,
                "type": inner[2].get_text(" ", strip=True) if len(inner) > 2 else None,
                "assisted_by": (assist_link.get("title") if assist_link else None) or (assist_cell.get_text(" ", strip=True) if assist_cell else None) or None,
            })
            continue
        if len(cells) < 13:
            continue
        ranked = len(cells) >= 15
        comp_cell = cells[1]
        team_cell = cells[5]
        if ranked:
            opp_crest, opp_cell, result_cell = cells[7], cells[8], cells[9]
            pos_cell, minute_cell, at_cell, type_cell, assist_cell = cells[10], cells[11], cells[12], cells[13], cells[14]
        else:
            opp_crest, opp_cell, result_cell = cells[6], cells[7], cells[8]
            pos_cell, minute_cell, at_cell, type_cell, assist_cell = cells[9], cells[10], cells[11], cells[12], cells[13] if len(cells) > 13 else None
        result_link = result_cell.find("a", class_="ergebnis-link") or result_cell.find("a")
        team_link = team_cell.find("a")
        opp_link = opp_cell.find("a") if opp_cell else None
        if opp_link is None and opp_crest is not None:
            opp_link = opp_crest.find("a")
        assist_link = assist_cell.find("a") if assist_cell else None
        comp_link = comp_cell.find("a")
        match_id = None
        if result_link is not None:
            match_id = result_link.get("id")
            if not match_id:
                href = result_link.get("href") or ""
                found = re.search(r"spielbericht/(\d+)", href)
                match_id = found.group(1) if found else None
        opponent_text = opp_cell.get_text(" ", strip=True) if opp_cell else ""
        opponent_text = re.sub(r"\s*\(\d+\.\)\s*$", "", opponent_text).strip()
        current = {
            "date_text": cells[3].get_text(strip=True),
            "html_date": parse_tm_date(cells[3].get_text(strip=True)) if re.fullmatch(r"\d{2}/\d{2}/\d{2}", cells[3].get_text(strip=True)) else None,
            "matchday": cells[2].get_text(" ", strip=True) or None,
            "venue": cells[4].get_text(strip=True) or None,
            "competition_name_html": (comp_link.get("title") if comp_link else None) or comp_cell.get_text(" ", strip=True),
            "team_html": (team_link.get("title") if team_link else None),
            "opponent_html": (opp_link.get("title") if opp_link else None) or opponent_text,
            "final_score": result_cell.get_text(" ", strip=True) or None,
            "position": (pos_cell.find("a").get("title") if pos_cell.find("a") and pos_cell.find("a").get("title") else pos_cell.get_text(strip=True)) or None,
            "match_id": str(match_id) if match_id else None,
        }
        order += 1
        goals.append({
            **current,
            "source_order": order,
            "minute": minute_cell.get_text(" ", strip=True),
            "at_score": at_cell.get_text(" ", strip=True),
            "type": type_cell.get_text(" ", strip=True) or None,
            "assisted_by": (assist_link.get("title") if assist_link else None) or ((assist_cell.get_text(" ", strip=True) or None) if assist_cell else None),
        })
    return goals, expected


DATE_CORRECTIONS_PATH = ROOT / "data" / "date-corrections.json"


def apply_date_corrections(feed: dict) -> dict:
    """Swap in hand-checked match dates where Transfermarkt's feed is wrong.

    Each entry in data/date-corrections.json names a match_id, the date the
    feed gives ("was") and the real date. A feed date that matches neither
    stops the build, so a correction is never applied blind.
    """
    corrections = {
        str(row["match_id"]): row
        for row in json.loads(DATE_CORRECTIONS_PATH.read_text(encoding="utf-8"))["corrections"]
    }
    for match in feed["data"]["performance"]:
        info = match["gameInformation"]
        fix = corrections.get(str(info["gameId"]))
        if not fix:
            continue
        stamp = info["date"]["dateTimeUTC"]
        if stamp[:10] not in {fix["was"], fix["date"]}:
            raise SystemExit(
                f"date correction for match {info['gameId']}: feed now says {stamp[:10]}, "
                f"expected {fix['was']} or {fix['date']}. Check data/date-corrections.json."
            )
        info["date"]["dateTimeUTC"] = fix["date"] + stamp[10:]
    return feed


def load_feed(key: str) -> dict:
    return apply_date_corrections(fetch_json(PLAYERS[key]["feed_url"], f"{key}-performance.json"))


def index_matches(feed: dict) -> dict:
    indexed = {}
    for match in feed["data"]["performance"]:
        info = match["gameInformation"]
        indexed[str(info["gameId"])] = match
    return indexed


def build_player(key: str, competitions: dict, clubs: dict) -> dict:
    player = PLAYERS[key]
    html = fetch(player["goals_url"], f"{key}-goals.html")
    feed = load_feed(key)
    raw_goals, expected = parse_goals(html)
    matches = index_matches(feed)
    if expected["goals"] is not None and len(raw_goals) != expected["goals"]:
        raise SystemExit(f"{key}: parsed {len(raw_goals)} goals, Transfermarkt footer says {expected['goals']}")

    goals = []
    unmatched = []
    date_mismatches = 0
    for raw in raw_goals:
        match = matches.get(raw["match_id"] or "")
        info = match["gameInformation"] if match else None
        clubs_info = match["clubsInformation"] if match else None
        stats = match["statistics"] if match else None
        iso = None
        if info:
            iso = info["date"]["dateTimeUTC"][:10]
            if raw["html_date"] and raw["html_date"] != iso:
                date_mismatches += 1
        else:
            iso = raw["html_date"]
            unmatched.append(raw["match_id"])
        competition_id = info["competitionId"] if info else None
        comp = competitions.get(competition_id or "", {})
        type_id = info["competitionTypeId"] if info else comp.get("type_id")
        category = category_for(competition_id, type_id) if competition_id else "unclassified"
        code = info.get("competitionGroupId") if info else None
        team_id = str(clubs_info["club"]["clubId"]) if clubs_info else None
        opponent_id = str(clubs_info["opponent"]["clubId"]) if clubs_info else None
        team = (clubs.get(team_id) or {}).get("name") or raw.get("team_html")
        opponent = (clubs.get(opponent_id) or {}).get("name") or raw.get("opponent_html")
        category, scope = apply_scope(category, team)
        competition = comp.get("name") or raw.get("competition_name_html")
        rank = clubs_info["opponent"].get("clubRank") if clubs_info else None
        call = decisive(raw.get("venue"), raw.get("at_score"), raw.get("final_score"))
        minute_base = parse_minute(raw.get("minute"))
        late = minute_base is not None and minute_base >= 80
        knockout = bool(competition_id in KNOCKOUT_COMPETITIONS and code in KNOCKOUT_ROUNDS)
        ucl_knockout = bool(competition_id == "CL" and code in KNOCKOUT_ROUNDS)
        ucl_final = bool(competition_id == "CL" and code == "FF")
        final_match = bool(code == "FF" and scope == "top_level" and category != "international_friendly")
        top_same_league = None
        if category == "domestic_league":
            top_same_league = (rank in {1, 2, 3, 4}) if isinstance(rank, int) else None
        top_opposition = None
        if top_same_league is True or ucl_knockout or knockout:
            top_opposition = True
        elif category == "domestic_league" and top_same_league is False and not ucl_knockout and not knockout:
            top_opposition = False
        elif category == "domestic_league" and top_same_league is None:
            top_opposition = None
        else:
            top_opposition = False
        goals.append({
            "player": key,
            "source_order": raw["source_order"],
            "date": iso,
            "season_id": season_start(iso, category, competition) if iso else None,
            "season": season_label(season_start(iso, category, competition)) if iso else None,
            "calendar_year": int(iso[:4]) if iso else None,
            "age_years": round(age_years(player["dob"], iso), 3) if iso else None,
            "team": team,
            "team_id": team_id,
            "opponent": opponent,
            "opponent_id": opponent_id,
            "venue": raw.get("venue"),
            "competition": competition,
            "competition_id": competition_id,
            "category": category,
            "scope": scope,
            "disputed": competition_id == "ARBC",
            "tournament": tournament_family(competition_id) if competition_id else None,
            "matchday": raw.get("matchday"),
            "round_code": code,
            "round": round_name(code, raw.get("matchday")),
            "minute": raw.get("minute"),
            "minute_base": minute_base,
            "type": raw.get("type") or None,
            "type_simple": simple_type(raw.get("type")),
            "at_score": raw.get("at_score"),
            "final_score": raw.get("final_score"),
            "assisted_by": raw.get("assisted_by") or None,
            "position": raw.get("position"),
            "match_id": raw.get("match_id"),
            "opponent_rank": rank if isinstance(rank, int) else None,
            "late": late,
            "equaliser": call["equaliser"],
            "winning_goal": call["winning_goal"],
            "go_ahead": call["go_ahead"],
            "decisive_note": call["decisive_note"],
            "ucl_knockout": ucl_knockout,
            "ucl_final": ucl_final,
            "final_match": final_match,
            "tournament_knockout": knockout,
            "top_opposition": top_opposition,
            "top_same_league": top_same_league,
        })

    goals.sort(key=lambda row: (row["date"] or "9999", row["minute_base"] if row["minute_base"] is not None else 999, row["source_order"]))
    for index, row in enumerate(goals, start=1):
        row["number"] = index
        row["id"] = f"{key}-{index}"
        row["watch"] = video_for(key, row.get("match_id"), "goal")

    assists = []
    appearances = Counter()
    minutes = Counter()
    feed_goals = Counter()
    feed_assists = Counter()
    penalties_caused = Counter()
    played_matches = 0
    for match in feed["data"]["performance"]:
        info = match["gameInformation"]
        stats = match["statistics"]
        general = stats["generalStatistics"]
        goal_stats = stats["goalStatistics"]
        played = general["participationState"] == "played"
        competition_id = info["competitionId"]
        comp = competitions.get(competition_id, {})
        category = category_for(competition_id, info["competitionTypeId"])
        iso = info["date"]["dateTimeUTC"][:10]
        clubs_info = match["clubsInformation"]
        team_id = str(clubs_info["club"]["clubId"])
        opponent_id = str(clubs_info["opponent"]["clubId"])
        team = (clubs.get(team_id) or {}).get("name")
        category, scope = apply_scope(category, team)
        code = info.get("competitionGroupId")
        rank = clubs_info["opponent"].get("clubRank")
        rank = rank if isinstance(rank, int) else None
        knockout = bool(competition_id in KNOCKOUT_COMPETITIONS and code in KNOCKOUT_ROUNDS)
        ucl_knockout = bool(competition_id == "CL" and code in KNOCKOUT_ROUNDS)
        ucl_final = bool(competition_id == "CL" and code == "FF")
        final_match = bool(code == "FF" and scope == "top_level" and category != "international_friendly")
        top_same_league = (rank in {1, 2, 3, 4}) if category == "domestic_league" and rank is not None else (None if category == "domestic_league" else False)
        if played:
            played_matches += 1
            appearances[scope] += 1
            appearances[category] += 1
            appearances[competition_id] += 1
            minutes[scope] += stats["playingTimeStatistics"]["playedMinutes"] or 0
            minutes[competition_id] += stats["playingTimeStatistics"]["playedMinutes"] or 0
        feed_goals[scope] += goal_stats["goalsScoredTotal"] or 0
        feed_assists[scope] += goal_stats["assists"] or 0
        feed_assists[competition_id] += goal_stats["assists"] or 0
        penalties_caused[scope] += goal_stats["penaltiesCausedGoalsScored"] or 0
        assist_count = goal_stats["assists"] or 0
        if assist_count <= 0:
            continue
        opponent = (clubs.get(opponent_id) or {}).get("name")
        competition = comp.get("name")
        base = {
            "player": key,
            "date": iso,
            "season_id": season_start(iso, category, competition),
            "season": season_label(season_start(iso, category, competition)),
            "calendar_year": int(iso[:4]),
            "age_years": round(age_years(player["dob"], iso), 3),
            "team": team,
            "team_id": team_id,
            "opponent": opponent,
            "opponent_id": opponent_id,
            "venue": (clubs_info["club"].get("venue") or "")[:1].upper() or None,
            "competition": competition,
            "competition_id": competition_id,
            "category": category,
            "scope": scope,
            "disputed": competition_id == "ARBC",
            "tournament": tournament_family(competition_id),
            "round_code": code,
            "round": round_name(code, None),
            "match_id": str(info["gameId"]),
            "assists_in_match": assist_count,
            "minutes": stats["playingTimeStatistics"]["playedMinutes"] if played else None,
            "played": played,
            "opponent_rank": rank,
            "ucl_knockout": ucl_knockout,
            "ucl_final": ucl_final,
            "final_match": final_match,
            "tournament_knockout": knockout,
            "top_same_league": top_same_league if category == "domestic_league" else None,
            "scorer": None,
            "scorer_status": "not_named_by_source",
            "scorer_note": "Transfermarkt's match feed records how many assists he was credited with. It does not name the scorer or split a multi-assist match into separate passes.",
        }
        if category == "domestic_league" and top_same_league is True or ucl_knockout or knockout:
            base["top_opposition"] = True
        elif category == "domestic_league" and top_same_league is None:
            base["top_opposition"] = None
        else:
            base["top_opposition"] = False
        watch = video_for(key, str(info["gameId"]), "assist")
        for index in range(1, assist_count + 1):
            row = dict(base)
            row["assist_index"] = index
            row["watch"] = watch
            assists.append(row)
    assists.sort(key=lambda row: (row["date"], row["match_id"], row["assist_index"]))
    for index, row in enumerate(assists, start=1):
        row["number"] = index
        row["id"] = f"{key}-assist-{index}"

    return {
        "key": key,
        "expected": expected,
        "goals": goals,
        "assists": assists,
        "unmatched_goals": unmatched,
        "date_mismatches": date_mismatches,
        "appearances": appearances,
        "minutes": minutes,
        "feed_goals": feed_goals,
        "feed_assists": feed_assists,
        "penalties_caused": penalties_caused,
        "played_matches": played_matches,
        "latest_played": max(
            (
                match["gameInformation"]["date"]["dateTimeUTC"][:10]
                for match in feed["data"]["performance"]
                if match["statistics"]["generalStatistics"]["participationState"] == "played"
            ),
            default=None,
        ),
    }


def count_where(rows, predicate):
    return sum(1 for row in rows if predicate(row))


def group_counts(rows, key_fn, predicate=None):
    counts = Counter()
    for row in rows:
        if predicate and not predicate(row):
            continue
        counts[key_fn(row)] += 1
    return counts


def multi_goal_games(goals: list[dict]) -> list[dict]:
    """Every match with two or more goals, for both scopes.

    A brace is exactly two. A hat-trick is exactly three. Four or more is its
    own band. The earlier hat-trick figure was the sum of the last two bands
    among top-level matches.
    """
    grouped: dict[tuple[str, str], list[dict]] = defaultdict(list)
    for goal in goals:
        if not goal.get("match_id"):
            continue
        grouped[(goal["player"], goal["match_id"])].append(goal)
    games = []
    for (player, match_id), items in grouped.items():
        if len(items) < 2:
            continue
        items = sorted(items, key=lambda row: (row["minute_base"] if row["minute_base"] is not None else 999, row.get("source_order") or 0))
        count = len(items)
        if count == 2:
            kind = "brace"
        elif count == 3:
            kind = "hat_trick"
        else:
            kind = "four_plus"
        first = items[0]
        scope = "top_level" if all(item["scope"] == "top_level" for item in items) else "other"
        games.append({
            "player": first["player"],
            "date": first["date"],
            "season": first.get("season"),
            "age_years": first.get("age_years"),
            "team": first["team"],
            "opponent": first["opponent"],
            "competition": first["competition"],
            "competition_id": first["competition_id"],
            "category": first["category"],
            "venue": first["venue"],
            "final_score": first["final_score"],
            "scope": scope,
            "kind": kind,
            "goals": count,
            "strikes": [
                {
                    "minute": item["minute"],
                    "type": item.get("type"),
                    "type_simple": item.get("type_simple"),
                    "assisted_by": item.get("assisted_by"),
                    "assist_status": item.get("assist_status"),
                    "assist_note": item.get("assist_note"),
                    "assist_disagreement": bool(item.get("assist_disagreement")),
                }
                for item in items
            ],
            "match_id": match_id,
            "watch": first["watch"],
        })
    games.sort(key=lambda row: (row["date"] or "", row["match_id"]))
    return games


def multi_goal_summary(games: list[dict]) -> dict:
    def counts(rows: list[dict]) -> dict:
        brace = sum(1 for row in rows if row["kind"] == "brace")
        hat = sum(1 for row in rows if row["kind"] == "hat_trick")
        four = sum(1 for row in rows if row["kind"] == "four_plus")
        return {
            "brace": brace,
            "hat_trick": hat,
            "four_plus": four,
            "all": brace + hat + four,
            "three_or_more": hat + four,
        }

    report = {}
    for player in ("ronaldo", "messi"):
        own = [row for row in games if row["player"] == player]
        report[player] = {
            "top_level": counts([row for row in own if row["scope"] == "top_level"]),
            "all_recorded": counts(own),
        }
    return report


def rate(goals: int, apps: int):
    if not apps:
        return None
    return round(goals / apps, 3)


def per90(goals: int, assists: int, minutes: int):
    if not minutes:
        return None
    return round((goals + assists) * 90 / minutes, 3)


def league_block(built, competition_id: str) -> dict:
    goals = count_where(built["goals"], lambda row: row["competition_id"] == competition_id)
    assists = count_where(built["assists"], lambda row: row["competition_id"] == competition_id)
    apps = built["appearances"][competition_id]
    mins = built["minutes"][competition_id]
    return {
        "id": competition_id,
        "name": LEAGUE_NAMES.get(competition_id, competition_id),
        "appearances": apps,
        "goals": goals,
        "assists": assists,
        "minutes": mins,
        "goals_per_game": rate(goals, apps),
        "goals_assists_per_90": per90(goals, assists, mins),
    }


def age_curve(built_by_key: dict) -> list[dict]:
    points = []
    for age in range(17, 43):
        point = {"age": age}
        for key, built in built_by_key.items():
            point[f"{key}_goals"] = count_where(
                built["goals"],
                lambda row, age=age: row["scope"] == "top_level" and row["age_years"] is not None and row["age_years"] < age,
            )
            point[f"{key}_assists"] = count_where(
                built["assists"],
                lambda row, age=age: row["scope"] == "top_level" and row["age_years"] is not None and row["age_years"] < age,
            )
        points.append(point)
    return points


def series_from_counter(counts: Counter, limit=None):
    rows = [{"key": key, "value": value} for key, value in counts.most_common() if key]
    return rows if limit is None else rows[:limit]


def player_summary(built: dict) -> dict:
    goals = built["goals"]
    top = lambda row: row["scope"] == "top_level"
    top_goals = [row for row in goals if top(row)]
    assists = [row for row in built["assists"] if row["scope"] == "top_level"]

    def cat(name):
        return count_where(top_goals, lambda row, name=name: row["category"] == name)

    league_goals_known = [row for row in top_goals if row["category"] == "domestic_league" and row["top_same_league"] is not None]
    return {
        "goals_all": len(goals),
        "goals_top_level": len(top_goals),
        "goals_youth": count_where(goals, lambda row: row["scope"] == "youth"),
        "goals_lower_division": count_where(goals, lambda row: row["scope"] == "lower_division"),
        "goals_disputed_arab": count_where(top_goals, lambda row: row["disputed"]),
        "goals_by_category": {
            "domestic_league": cat("domestic_league"),
            "domestic_cup": cat("domestic_cup"),
            "continental": cat("continental"),
            "international_tournament": cat("international_tournament"),
            "international_friendly": cat("international_friendly"),
        },
        "goals_penalty": count_where(top_goals, lambda row: row["type_simple"] == "penalty"),
        "goals_free_kick": count_where(top_goals, lambda row: row["type_simple"] == "free_kick"),
        "goals_header": count_where(top_goals, lambda row: row["type_simple"] == "header"),
        "goals_left": count_where(top_goals, lambda row: row["type_simple"] == "left"),
        "goals_right": count_where(top_goals, lambda row: row["type_simple"] == "right"),
        "goals_other": count_where(top_goals, lambda row: row["type_simple"] == "other"),
        "goals_type_unreported": count_where(top_goals, lambda row: row["type_simple"] == "not_reported"),
        "goals_late": count_where(top_goals, lambda row: row["late"]),
        "goals_equaliser": count_where(top_goals, lambda row: row["equaliser"] is True),
        "goals_winning": count_where(top_goals, lambda row: row["winning_goal"] is True),
        "goals_winning_unclassified": count_where(top_goals, lambda row: row["go_ahead"] is True and row["winning_goal"] is None),
        "goals_ucl": count_where(top_goals, lambda row: row["competition_id"] == "CL"),
        "goals_ucl_knockout": count_where(top_goals, lambda row: row["ucl_knockout"]),
        "goals_ucl_final": count_where(top_goals, lambda row: row["ucl_final"]),
        "goals_finals": count_where(top_goals, lambda row: row["final_match"]),
        "goals_tournament_knockout": count_where(top_goals, lambda row: row["tournament_knockout"]),
        "goals_world_cup": count_where(top_goals, lambda row: row["tournament"] == "world_cup"),
        "goals_top_opposition": count_where(top_goals, lambda row: row["top_opposition"] is True),
        "league_goals_ranked": len(league_goals_known),
        "league_goals_vs_top4": sum(1 for row in league_goals_known if row["top_same_league"]),
        "league_goals_rank_unknown": count_where(top_goals, lambda row: row["category"] == "domestic_league" and row["top_same_league"] is None),
        "assists_all": len(built["assists"]),
        "assists_top_level": len(assists),
        "assists_ucl": count_where(assists, lambda row: row["competition_id"] == "CL"),
        "assists_ucl_knockout": count_where(assists, lambda row: row["ucl_knockout"]),
        "assists_ucl_final": count_where(assists, lambda row: row["ucl_final"]),
        "assists_finals": count_where(assists, lambda row: row["final_match"]),
        "assists_world_cup": count_where(assists, lambda row: row["tournament"] == "world_cup"),
        "assists_top_opposition": count_where(assists, lambda row: row["top_opposition"] is True),
        "appearances_all_played": built["played_matches"],
        "appearances_top_level": built["appearances"]["top_level"],
        "minutes_top_level": built["minutes"]["top_level"],
        "feed_goals_top_level": built["feed_goals"]["top_level"],
        "feed_assists_top_level": built["feed_assists"]["top_level"],
        "penalties_caused_goals_top_level": built["penalties_caused"]["top_level"],
        "unmatched_goal_matches": len(built["unmatched_goals"]),
        "html_feed_date_mismatches": built["date_mismatches"],
        "latest_played": built["latest_played"],
        "goals_missing_date": count_where(goals, lambda row: not row["date"]),
        "video_coverage": video_coverage_report()[built["key"]],
    }


def chart_pack(built: dict) -> dict:
    top_goals = [row for row in built["goals"] if row["scope"] == "top_level"]
    by_year = group_counts(top_goals, lambda row: row["calendar_year"])
    by_club = group_counts(top_goals, lambda row: row["team"])
    by_comp = group_counts(top_goals, lambda row: row["competition"])
    by_type = group_counts(top_goals, lambda row: row["type_simple"])
    by_cat = group_counts(top_goals, lambda row: row["category"])
    by_season = group_counts(
        [row for row in top_goals if row["category"] in {"domestic_league", "domestic_cup", "continental"}],
        lambda row: row["season"],
    )
    international = group_counts(
        [row for row in top_goals if row["tournament"]],
        lambda row: row["tournament"],
    )
    return {
        "by_calendar_year": [{"key": str(key), "value": by_year[key]} for key in sorted(by_year)],
        "by_club_season": [{"key": key, "value": by_season[key]} for key in sorted(by_season)],
        "by_team": series_from_counter(by_club),
        "by_competition": series_from_counter(by_comp, 12),
        "by_type": series_from_counter(by_type),
        "by_category": series_from_counter(by_cat),
        "international": series_from_counter(international),
    }


def international_table(built: dict) -> list[dict]:
    order = [
        ("world_cup", "World Cup"),
        ("world_cup_qualifier", "World Cup qualifiers"),
        ("euros", "European Championship"),
        ("euro_qualifier", "European Championship qualifiers"),
        ("copa_america", "Copa América"),
        ("nations_league", "Nations League"),
        ("nations_league_finals", "Nations League finals"),
        ("finalissima", "Finalissima"),
        ("confederations_cup", "Confederations Cup"),
        ("friendly", "Senior friendlies"),
    ]
    rows = []
    for key, label in order:
        goal_rows = [row for row in built["goals"] if row["scope"] == "top_level" and row["tournament"] == key]
        assist_rows = [row for row in built["assists"] if row["scope"] == "top_level" and row["tournament"] == key]
        if not goal_rows and not assist_rows and built["appearances"][next((cid for cid, family in TOURNAMENT_IDS.items() if family == key), "")] == 0 and key != "friendly":
            # still include friendly via FS appearances
            pass
        apps = 0
        mins = 0
        ids = [cid for cid, family in {**TOURNAMENT_IDS, "FS": "friendly"}.items() if family == key]
        for cid in ids:
            apps += built["appearances"][cid]
            mins += built["minutes"][cid]
        if apps == 0 and not goal_rows and not assist_rows:
            continue
        knockout_goals = sum(1 for row in goal_rows if row["tournament_knockout"])
        rows.append({
            "id": key,
            "label": label,
            "appearances": apps,
            "minutes": mins,
            "goals": len(goal_rows),
            "assists": len(assist_rows),
            "knockout_goals": knockout_goals,
            "final_goals": sum(1 for row in goal_rows if row["final_match"]),
            "goals_per_game": rate(len(goal_rows), apps),
        })
    return rows


def big_game_block(built: dict) -> dict:
    top = [row for row in built["goals"] if row["scope"] == "top_level"]
    assists = [row for row in built["assists"] if row["scope"] == "top_level"]

    def pack(goal_pred, assist_pred, apps=None):
        g = sum(1 for row in top if goal_pred(row))
        a = sum(1 for row in assists if assist_pred(row))
        return {"goals": g, "assists": a, "appearances": apps}

    ucl_apps = built["appearances"]["CL"]
    wc_apps = built["appearances"]["FIWC"]
    return {
        "ucl": pack(lambda row: row["competition_id"] == "CL", lambda row: row["competition_id"] == "CL", ucl_apps),
        "ucl_knockout": pack(lambda row: row["ucl_knockout"], lambda row: row["ucl_knockout"]),
        "ucl_final": pack(lambda row: row["ucl_final"], lambda row: row["ucl_final"]),
        "finals": pack(lambda row: row["final_match"], lambda row: row["final_match"]),
        "world_cup": pack(lambda row: row["tournament"] == "world_cup", lambda row: row["tournament"] == "world_cup", wc_apps),
        "world_cup_knockout": pack(
            lambda row: row["tournament"] == "world_cup" and row["tournament_knockout"],
            lambda row: row["tournament"] == "world_cup" and row["tournament_knockout"],
        ),
        "tournament_knockout": pack(lambda row: row["tournament_knockout"], lambda row: row["tournament_knockout"]),
        "top_opposition": pack(lambda row: row["top_opposition"] is True, lambda row: row["top_opposition"] is True),
        "late": {"goals": sum(1 for row in top if row["late"])},
        "equalisers": {"goals": sum(1 for row in top if row["equaliser"] is True)},
        "winning_goals": {"goals": sum(1 for row in top if row["winning_goal"] is True)},
    }


def verdict_penalty(share: float) -> str:
    if share > 0.5:
        return "true"
    if share >= 0.3:
        return "partly true"
    return "false"


def verdict_rate(target: float, combined: float, best_single: float) -> str:
    if target > best_single * 1.05:
        return "partly true"
    if target > combined * 1.05:
        return "depends on definition"
    if target < combined * 0.95:
        return "false"
    return "depends on definition"


def claim(claim_id, statement, messi_verdict, ronaldo_verdict, body, figures, links):
    return {
        "id": claim_id,
        "statement": statement,
        "verdict_messi": messi_verdict,
        "verdict_ronaldo": ronaldo_verdict,
        "body": body,
        "figures": figures,
        "links": links,
    }


def build_claims(summaries, leagues, big, international) -> list[dict]:
    claims = []
    pen_bits = []
    pen_verdicts = {}
    for key in ("messi", "ronaldo"):
        summary = summaries[key]
        share = summary["goals_penalty"] / summary["goals_top_level"]
        pen_verdicts[key] = verdict_penalty(share)
        pen_bits.append(
            f"{PLAYERS[key]['name'].split()[-1]}: {summary['goals_penalty']} penalties out of {summary['goals_top_level']} top-level goals ({share * 100:.1f}%). "
            f"Direct free kicks: {summary['goals_free_kick']}. Headers: {summary['goals_header']}. "
            f"Left foot: {summary['goals_left']}. Right foot: {summary['goals_right']}. "
            f"Other recorded types: {summary['goals_other']}. Type not reported by Transfermarkt: {summary['goals_type_unreported']}."
        )
    claims.append(claim(
        "penalties",
        "His goals are mostly penalties.",
        pen_verdicts["messi"],
        pen_verdicts["ronaldo"],
        "Mostly would mean more than half. Penalty rebound and direct free kicks are not counted as penalties. The denominator is every top-level goal, including goals whose body part Transfermarkt left blank. " + " ".join(pen_bits),
        [
            {"label": "Penalty share of top-level goals", "messi": round(summaries["messi"]["goals_penalty"] / summaries["messi"]["goals_top_level"], 3), "ronaldo": round(summaries["ronaldo"]["goals_penalty"] / summaries["ronaldo"]["goals_top_level"], 3)},
        ],
        [{"label": "Goal log filtered to penalties", "href": "/goals/messi?type=penalty"}],
    ))

    weak_body = []
    weak_verdicts = {}
    for key in ("messi", "ronaldo"):
        summary = summaries[key]
        known = summary["league_goals_ranked"]
        top4 = summary["league_goals_vs_top4"]
        rest = known - top4
        share = top4 / known if known else 0
        # "only" is false if he scored against both groups
        weak_verdicts[key] = "false" if top4 > 0 and rest > 0 else "partly true"
        weak_body.append(
            f"{PLAYERS[key]['name'].split()[-1]}: {top4} of {known} domestic-league goals with a recorded opponent position were against a top-four side ({share * 100:.1f}%), and {rest} were not. "
            f"{summary['league_goals_rank_unknown']} league goals have no position on the match record and are left out of that split. "
            f"Champions League knockout goals: {summary['goals_ucl_knockout']}. World Cup, Euros or Copa América knockout goals: {summary['goals_tournament_knockout']}."
        )
    claims.append(claim(
        "weak-teams",
        "He only scores against weak teams.",
        weak_verdicts["messi"],
        weak_verdicts["ronaldo"],
        "Top opposition, on this site, means a domestic-league opponent sitting 1st to 4th in that same league at the time of the match, or a Champions League knockout tie, or a knockout match at the World Cup, European Championship or Copa América (round of 32 through the final, including the third-place match). A second-placed club in Saudi Arabia or MLS counts under the same rule as a second-placed club in La Liga. Group-stage games and friendlies are not included. "
        + " ".join(weak_body),
        [],
        [{"label": "Big games", "href": "/big-games"}, {"label": "League breakdown", "href": "/charts#leagues"}],
    ))

    def bucket(league_rows, ids):
        goals = sum(row["goals"] for row in league_rows if row["id"] in ids)
        apps = sum(row["appearances"] for row in league_rows if row["id"] in ids)
        mins = sum(row["minutes"] for row in league_rows if row["id"] in ids)
        assists = sum(row["assists"] for row in league_rows if row["id"] in ids)
        return goals, apps, mins, assists

    r_leagues = leagues["ronaldo"]
    m_leagues = leagues["messi"]
    r_euro_g, r_euro_a, r_euro_m, _ = bucket(r_leagues, {"GB1", "ES1", "IT1"})
    r_sau_g, r_sau_a, r_sau_m, _ = bucket(r_leagues, {"SA1"})
    m_euro_g, m_euro_a, m_euro_m, _ = bucket(m_leagues, {"ES1", "FR1"})
    m_mls_g, m_mls_a, m_mls_m, _ = bucket(m_leagues, {"MLS1"})
    m_mls_po_g, m_mls_po_a, _, _ = bucket(m_leagues, {"MLS1", "POUS"})
    r_gpg, r_base = rate(r_sau_g, r_sau_a), rate(r_euro_g, r_euro_a)
    m_gpg, m_base = rate(m_mls_g, m_mls_a), rate(m_euro_g, m_euro_a)
    r_best = max(rate(next(row["goals"] for row in r_leagues if row["id"] == cid), next(row["appearances"] for row in r_leagues if row["id"] == cid)) or 0 for cid in ("GB1", "ES1", "IT1"))
    m_best = max(rate(next(row["goals"] for row in m_leagues if row["id"] == cid), next(row["appearances"] for row in m_leagues if row["id"] == cid)) or 0 for cid in ("ES1", "FR1"))
    claims.append(claim(
        "weaker-league",
        "He padded his numbers in a weaker league — the Saudi Pro League for Ronaldo, MLS for Messi.",
        verdict_rate(m_gpg, m_base, m_best),
        verdict_rate(r_gpg, r_base, r_best),
        "The dataset cannot show motive, only the scoring rate. The comparison uses league matches only: Premier League, La Liga and Serie A against the Saudi Pro League; La Liga and Ligue 1 against MLS regular season. Cups, the Leagues Cup and the Champions League are not in these rates. MLS Cup Playoffs are disclosed beside the MLS regular-season rate and are not inside it. "
        f"Ronaldo: Saudi Pro League {r_sau_g} goals in {r_sau_a} games ({r_gpg} per game, {per90(r_sau_g, next(row['assists'] for row in r_leagues if row['id']=='SA1'), r_sau_m)} goals+assists per 90). "
        f"Premier League + La Liga + Serie A: {r_euro_g} goals in {r_euro_a} games ({r_base} per game). "
        f"Messi: MLS regular season {m_mls_g} goals in {m_mls_a} games ({m_gpg} per game). "
        f"La Liga + Ligue 1: {m_euro_g} goals in {m_euro_a} games ({m_base} per game). "
        f"MLS regular season plus playoffs: {m_mls_po_g} goals in {m_mls_po_a} games ({rate(m_mls_po_g, m_mls_po_a)} per game).",
        [],
        [{"label": "League by league", "href": "/charts#leagues"}],
    ))

    claims.append(claim(
        "assists-definition",
        "His assist total is inflated, or the other count is hiding assists.",
        "depends on definition",
        "depends on definition",
        "There is no single official assist definition. Opta, as quoted by messivsronaldo.app, counts the last touch that leads to a teammate's goal and does not count a penalty won, an own goal, a direct free kick or a direct corner. Transfermarkt's public reputation is a looser count, and their match feed used here is a third number. "
        f"This ledger's top-level assist rows, from Transfermarkt's match feed on {RETRIEVED_ON}: Messi {summaries['messi']['assists_top_level']}, Ronaldo {summaries['ronaldo']['assists_top_level']}. "
        f"All matches in that feed, including youth and reserve games: Messi {summaries['messi']['assists_all']}, Ronaldo {summaries['ronaldo']['assists_all']}. "
        "Wikipedia via goatnumbers on 10 December 2026: 428 and 261. messivsronaldo.app all assist types, retrieved the same day as this dataset: 534 and 354. Sporting News on 8 December 2026 lists 293 for Ronaldo and does not give Messi. MessiStat's own page lists both 409 and 407 for Messi. Where a Transfermarkt match report names the teammate who scored from an assist, that name is on the assist log. Where the report does not, the cell is an em dash.",
        [],
        [{"label": "Assist logs", "href": "/assists/messi"}, {"label": "Sources", "href": "/sources"}],
    ))

    fin_verdicts = {}
    fin_bits = []
    for key in ("messi", "ronaldo"):
        block = big[key]
        goals = block["finals"]["goals"]
        assists = block["finals"]["assists"]
        fin_verdicts[key] = "false" if goals + assists > 0 else "true"
        def counted(count: int, singular: str, plural: str) -> str:
            return f"{count} {singular if count == 1 else plural}"

        fin_bits.append(
            f"{PLAYERS[key]['name'].split()[-1]}: {counted(goals, 'goal', 'goals')} and {counted(assists, 'assist', 'assists')} in matches Transfermarkt codes as a final (Champions League, domestic cups, Club World Cup, continental super cups, and national-team finals). "
            f"Champions League final: {counted(block['ucl_final']['goals'], 'goal', 'goals')} and {counted(block['ucl_final']['assists'], 'assist', 'assists')}. "
            f"Champions League knockout: {counted(block['ucl_knockout']['goals'], 'goal', 'goals')} and {counted(block['ucl_knockout']['assists'], 'assist', 'assists')}, out of {block['ucl']['goals']} Champions League goals in {block['ucl']['appearances']} appearances."
        )
    claims.append(claim(
        "finals",
        "He does not perform in finals.",
        fin_verdicts["messi"],
        fin_verdicts["ronaldo"],
        "A final is a match whose Transfermarkt round code is FF: the final of a senior cup, the Champions League, the Club World Cup, a continental super cup, or a national-team tournament. The claim as worded fails if he has scored or assisted in any of those matches. The Champions League final is shown on its own so a single competition is not asked to stand for every final. " + " ".join(fin_bits),
        [],
        [{"label": "Finals and knockout games", "href": "/big-games"}],
    ))

    wc_verdicts = {}
    wc_bits = []
    for key in ("messi", "ronaldo"):
        block = big[key]
        goals = block["world_cup"]["goals"]
        apps = block["world_cup"]["appearances"]
        wc_verdicts[key] = "false" if goals > 0 else "true"
        career_gpg = rate(summaries[key]["goals_top_level"], summaries[key]["appearances_top_level"])
        wc_gpg = rate(goals, apps)
        wc_bits.append(
            f"{PLAYERS[key]['name'].split()[-1]}: {goals} World Cup goals and {block['world_cup']['assists']} assists in {apps} appearances ({wc_gpg} per game). "
            f"Knockout goals: {block['world_cup_knockout']['goals']}. "
            f"Top-level career rate: {career_gpg} goals per game. "
            + (
                "The World Cup rate is lower than the career rate. "
                if wc_gpg is not None and career_gpg is not None and wc_gpg < career_gpg
                else "The World Cup rate is not lower than the career rate. "
            )
        )
    claims.append(claim(
        "world-cup",
        "He never performs at World Cups.",
        wc_verdicts["messi"],
        wc_verdicts["ronaldo"],
        "Never fails as soon as the World Cup finals tournament contains a goal. The rate comparison is separate and is not a verdict on the word never. Knockout includes the round of 32, round of 16, quarter-finals, semi-finals, the third-place match and the final. " + " ".join(wc_bits),
        [],
        [{"label": "International tournaments", "href": "/charts#international"}],
    ))

    claims.append(claim(
        "which-total",
        "One published total is the real one, and the other sites are hiding goals or assists.",
        "depends on definition",
        "depends on definition",
        "Club goals in this Transfermarkt log match the Wikipedia top-level split exactly: Ronaldo 610 league, 57 cup, 175 continental, 842 club; Messi 579 league (MLS playoffs included), 71 cup, 161 continental, 811 club. "
        f"With youth competitions, reserve-team games, and friendlies played for a youth or Olympic selection removed, the ledger has {summaries['ronaldo']['goals_top_level']} Ronaldo goals and {summaries['messi']['goals_top_level']} Messi goals. "
        "The Wikipedia top-level list of 4 December 2026 says 988 and 937. "
        + (
            "Those are the same numbers. The larger Transfermarkt footer keeps the youth and reserve matches. "
            if summaries["ronaldo"]["goals_top_level"] == 988 and summaries["messi"]["goals_top_level"] == 937
            else "The difference is reported on the sources page, goal by goal, and is not dropped to force a match. "
        )
        + f"Transfermarkt's all-goals footer says {summaries['ronaldo']['goals_all']} and {summaries['messi']['goals_all']}. "
        "RSSSF's July 2026 lists are older and use another cut. Assist totals still depend on the definition, and they are shown separately. Using one goal total without saying which cut it is, is the cherry-pick.",
        [],
        [{"label": "Sources and the gap", "href": "/sources"}, {"label": "Goal log", "href": "/goals/messi"}],
    ))
    return claims


def expand_wiki_rows(table) -> list[dict[int, str]]:
    pending: dict[int, list] = {}
    parsed_rows = []
    for tr in table.find_all("tr")[1:]:
        cells = tr.find_all(["td", "th"], recursive=False)
        parsed: dict[int, str] = {}
        column = 0
        index = 0
        while index < len(cells) or any(item[1] > 0 for item in pending.values()):
            if column in pending and pending[column][1] > 0:
                parsed[column] = pending[column][0]
                pending[column][1] -= 1
                if pending[column][1] == 0:
                    del pending[column]
                column += 1
                continue
            if index >= len(cells):
                break
            cell = cells[index]
            index += 1
            text = re.sub(r"\s+", " ", cell.get_text(" ", strip=True)).replace("\xa0", " ")
            rowspan = int(cell.get("rowspan") or 1)
            colspan = int(cell.get("colspan") or 1)
            for offset in range(colspan):
                parsed[column + offset] = text
                if rowspan > 1:
                    pending[column + offset] = [text, rowspan - 1]
            column += colspan
            if column > 40:
                break
        parsed_rows.append(parsed)
    return parsed_rows


def wiki_international_dates(title: str) -> list[str] | None:
    try:
        payload = fetch_json(
            "https://en.wikipedia.org/w/api.php?" + urllib.parse.urlencode({
                "action": "parse",
                "page": title,
                "prop": "text",
                "format": "json",
                "redirects": 1,
            }),
            f"wiki-{title[:40]}.json",
        )
    except Exception as exc:  # noqa: BLE001
        print("wikipedia fetch failed", title, exc)
        if os.environ.get("GOAT_STRICT"):
            # The scheduled refresh sets this so a blocked request fails the run
            # instead of committing an empty cross-check.
            raise SystemExit(f"wikipedia fetch failed for {title}") from exc
        return None
    html = payload.get("parse", {}).get("text", {}).get("*")
    if not html:
        return None
    soup = BeautifulSoup(html, "html.parser")
    months = {name: index for index, name in enumerate(MONTHS, start=1)}
    table = None
    for candidate in soup.select("table.wikitable.sortable"):
        heads = [cell.get_text(" ", strip=True) for cell in candidate.find("tr").find_all(["th", "td"])]
        if "Date" in heads and "No." in heads and "Opponent" in heads and len(candidate.find_all("tr")) > 40:
            table = candidate
            break
    if table is None:
        return None
    dates = []
    for row in expand_wiki_rows(table):
        found = None
        for value in row.values():
            match = re.search(r"(\d{1,2}) (\w+) (\d{4})", value or "")
            if match and match.group(2) in months and len(value) < 40:
                found = f"{int(match.group(3)):04d}-{months[match.group(2)]:02d}-{int(match.group(1)):02d}"
                break
        if found:
            dates.append(found)
    return dates


def national_gap(built: dict, wiki_dates: list[str] | None) -> dict:
    ours = [row for row in built["goals"] if row["scope"] == "top_level" and row["category"] in {"international_tournament", "international_friendly"}]
    if not wiki_dates:
        return {"wikipedia_rows": None, "ledger_rows": len(ours), "only_in_ledger": None, "only_on_wikipedia": None, "matched_on_adjacent_day": None}
    wiki = Counter(wiki_dates)
    pending = []
    for row in ours:
        if wiki[row["date"]] > 0:
            wiki[row["date"]] -= 1
        else:
            pending.append(row)
    only_ledger = []
    adjacent = 0
    for row in pending:
        day = date.fromisoformat(row["date"])
        hit = None
        for delta in (-1, 1):
            alternative = (day + timedelta(days=delta)).isoformat()
            if wiki[alternative] > 0:
                hit = alternative
                break
        if hit:
            wiki[hit] -= 1
            adjacent += 1
        else:
            only_ledger.append({
                "date": row["date"],
                "opponent": row["opponent"],
                "competition": row["competition"],
                "minute": row["minute"],
                "final_score": row["final_score"],
                "match_id": row["match_id"],
            })
    only_wiki = [{"date": day, "count": count} for day, count in sorted(wiki.items()) if count > 0]
    return {
        "wikipedia_rows": len(wiki_dates),
        "ledger_rows": len(ours),
        "matched_on_adjacent_day": adjacent,
        "only_in_ledger": only_ledger,
        "only_on_wikipedia": only_wiki,
    }


def write_csv(path: Path, rows: list[dict], fields: list[str]) -> None:
    with path.open("w", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(handle, fieldnames=fields, extrasaction="ignore", lineterminator="\n")
        writer.writeheader()
        for row in rows:
            flat = dict(row)
            watch = row.get("watch") or {}
            flat["watch_kind"] = watch.get("kind")
            flat["watch_url"] = watch.get("url") or ""
            flat["watch_label"] = watch.get("label")
            flat["watch_chip"] = watch.get("chip") or ""
            flat["watch_tier"] = "" if watch.get("tier") is None else watch.get("tier")
            writer.writerow(flat)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    feeds = {}
    comp_ids = set()
    club_ids = set()
    for key, player in PLAYERS.items():
        feed = load_feed(key)
        feeds[key] = feed
        for match in feed["data"]["performance"]:
            comp_ids.add(match["gameInformation"]["competitionId"])
            club_ids.add(str(match["clubsInformation"]["club"]["clubId"]))
            club_ids.add(str(match["clubsInformation"]["opponent"]["clubId"]))
    print(f"competitions {len(comp_ids)} clubs {len(club_ids)}")
    competitions = load_competitions(sorted(comp_ids))
    clubs = load_clubs(sorted(club_ids))
    missing_clubs = sorted(cid for cid in club_ids if cid not in clubs)
    if missing_clubs:
        print("missing club names", len(missing_clubs))

    built = {key: build_player(key, competitions, clubs) for key in PLAYERS}
    add_missing_video_placeholders(built)
    match_ids = sorted({
        row["match_id"]
        for pack in built.values()
        for row in pack["goals"] + pack["assists"]
        if row.get("match_id")
    })
    events = fetch_events(match_ids, fetch)
    attach_match_events(built, {key: PLAYERS[key]["id"] for key in PLAYERS}, events)
    attach_distances({key: built[key]["goals"] for key in PLAYERS}, fetch_json)
    update_details({key: built[key]["goals"] for key in PLAYERS}, fetch_json)
    partners = match_coverage(built)
    unclassified = [
        (key, row["competition_id"], row["competition"])
        for key, player_built in built.items()
        for row in player_built["goals"]
        if row["category"] == "unclassified"
    ]
    if unclassified:
        raise SystemExit(f"unclassified goals: {unclassified[:10]}")

    # Floor from the Wikipedia top-level list of 4 December 2026. A later
    # Transfermarkt match may add goals. A drop means the cut changed by mistake.
    baseline_categories = {
        "ronaldo": {"domestic_league": 610, "domestic_cup": 57, "continental": 175},
        "messi": {"domestic_league": 579, "domestic_cup": 71, "continental": 161},
    }
    for key, expected in baseline_categories.items():
        summary = player_summary(built[key])
        for cat, value in expected.items():
            got = summary["goals_by_category"][cat]
            if got < value:
                raise SystemExit(f"{key} {cat}: got {got}, below the 4 December 2026 baseline {value}")

    summaries = {key: player_summary(built[key]) for key in PLAYERS}
    if summaries["ronaldo"]["goals_top_level"] < 988 or summaries["messi"]["goals_top_level"] < 937:
        raise SystemExit(
            "Top-level totals fell below the Wikipedia list of 4 December 2026: "
            f"Ronaldo {summaries['ronaldo']['goals_top_level']}, Messi {summaries['messi']['goals_top_level']}"
        )
    leagues = {
        "ronaldo": [league_block(built["ronaldo"], cid) for cid in ("GB1", "ES1", "IT1", "SA1", "PO1")],
        "messi": [league_block(built["messi"], cid) for cid in ("ES1", "FR1", "MLS1", "POUS")],
    }
    games = multi_goal_games(built["messi"]["goals"] + built["ronaldo"]["goals"])
    multi = multi_goal_summary(games)
    tricks = [row for row in games if row["scope"] == "top_level" and row["goals"] >= 3]
    international = {key: international_table(built[key]) for key in PLAYERS}
    big = {key: big_game_block(built[key]) for key in PLAYERS}
    wiki = {
        "ronaldo": wiki_international_dates("List_of_international_goals_scored_by_Cristiano_Ronaldo"),
        "messi": wiki_international_dates("List_of_international_goals_scored_by_Lionel_Messi"),
    }
    gaps = {key: national_gap(built[key], wiki[key]) for key in PLAYERS}

    for key in PLAYERS:
        if any(not row["date"] for row in built[key]["goals"]):
            raise SystemExit(f"{key} has a goal without a date")

    qads = [
        row for row in built["ronaldo"]["goals"]
        if row["date"] == "2026-12-04" and row["minute"] == "61'" and row["type_simple"] == "header"
        and row["opponent"] and "Qads" in row["opponent"]
    ]
    if len(qads) != 1:
        raise SystemExit(f"expected the documented 4 December 2026 header, found {len(qads)}")

    assert_verified_watches(built)
    coverage = {key: summaries[key]["video_coverage"] for key in PLAYERS}

    claims = build_claims(summaries, leagues, big, international)
    summary = {
        "brand": "The GOAT Ledger",
        "retrieved_on": RETRIEVED_ON,
        "definition": {
            "top_level": "Senior club and senior national-team goals. Youth competitions, Olympic selections, friendlies played for a youth or Olympic side, and Messi's Barcelona C games in Segunda División B are excluded. MLS Cup Playoffs are included with league goals. The Arab Club Champions Cup is included and flagged. The same rule is applied to both players.",
            "top_opposition": "A domestic-league opponent in positions 1–4 of that league on Transfermarkt's match record, or a Champions League knockout match, or a World Cup, European Championship or Copa América knockout match (round of 32, round of 16, quarter-final, semi-final, third-place match, final). The league position is the standing at the time of the match, which moves during a season. It is not the final table, and it is not a list of famous clubs.",
            "winning_goal": "A goal that moved the score from level to a lead, after which the opponent's final goal tally is no higher than it was at that moment, and his team won. Matches decided on penalties are not given a winning goal. Consolation goals by the opponent can hide a true winner; those are not counted.",
            "late_goal": "Minute 80 or later, including second-half stoppage time and extra time. First-half stoppage time is not included.",
            "hat_trick": "A hat-trick on the multi-goal page is exactly three goals in one match. Four or more is separate. The earlier ledger count of 67 for Ronaldo and 62 for Messi was every top-level match with three or more, which is the hat-trick tab plus the four-or-more tab. A brace is exactly two goals in one match, from the same log and the same top-level rule.",
            "assists": "One row per assist credited in Transfermarkt's match feed. The scorer is taken from that match's Transfermarkt report when the report names him. An em dash means the report did not name a scorer. It is not a guess.",
            "assisted_by": "Who set up a goal comes first from Transfermarkt's all-goals page. If that cell is empty and the match report names an assister, the report's name is used. Penalties and direct free kicks are marked as such, because no assist is awarded. A solo run with no name is marked Solo. A blank that is none of those is 'not recorded'. If the goal page and the match report name different players, the goal page is shown and the report is noted.",
            "watch": WATCH_DEFINITION,
        },
        "players": {
            key: {
                "id": key,
                "name": PLAYERS[key]["name"],
                "dob": PLAYERS[key]["dob"],
                "country": PLAYERS[key]["country"],
                "transfermarkt_id": PLAYERS[key]["id"],
                "latest_played": built[key]["latest_played"],
                "youth_selection_goals": [
                    {
                        "date": row["date"],
                        "team": row["team"],
                        "opponent": row["opponent"],
                        "minute": row["minute"],
                        "competition": row["competition"],
                    }
                    for row in built[key]["goals"]
                    if row["scope"] == "youth" and row["competition_id"] == "FS"
                ],
                **summaries[key],
                "goals_per_game_top_level": rate(summaries[key]["goals_top_level"], summaries[key]["appearances_top_level"]),
                "involvements_per_90_top_level": per90(
                    summaries[key]["goals_top_level"],
                    summaries[key]["assists_top_level"],
                    summaries[key]["minutes_top_level"],
                ),
                "hat_tricks": sum(1 for trick in tricks if trick["player"] == key),
            }
            for key in PLAYERS
        },
        "published": PUBLISHED,
        "leagues": leagues,
        "international": international,
        "big_games": big,
        "charts": {key: chart_pack(built[key]) for key in PLAYERS},
        "age_curve": age_curve(built),
        "national_gap": {
            key: {
                "wikipedia_rows": gaps[key]["wikipedia_rows"],
                "ledger_rows": gaps[key]["ledger_rows"],
                "matched_on_adjacent_day": gaps[key].get("matched_on_adjacent_day"),
                "only_in_ledger_count": None if gaps[key]["only_in_ledger"] is None else len(gaps[key]["only_in_ledger"]),
                "only_on_wikipedia_count": None if gaps[key]["only_on_wikipedia"] is None else len(gaps[key]["only_on_wikipedia"]),
            }
            for key in PLAYERS
        },
        "partners": partners,
        "multi_goal": multi,
        "video_coverage": coverage,
        "goal_files": {"messi": "/data/goals-messi.json", "ronaldo": "/data/goals-ronaldo.json"},
        "assist_files": {"messi": "/data/assists-messi.json", "ronaldo": "/data/assists-ronaldo.json"},
    }

    def dump(name: str, payload) -> None:
        text = json.dumps(payload, ensure_ascii=False, separators=(",", ":"))
        (OUT / name).write_text(text, encoding="utf-8")

    dump("summary.json", summary)
    dump("claims.json", claims)
    dump("hat-tricks.json", tricks)
    dump("multi-goal-games.json", games)
    dump("national-gap.json", gaps)
    for key in PLAYERS:
        dump(f"goals-{key}.json", built[key]["goals"])
        dump(f"assists-{key}.json", built[key]["assists"])
        write_csv(
            OUT / f"goals-{key}.csv",
            built[key]["goals"],
            ["id", "number", "player", "date", "season", "calendar_year", "team", "opponent", "venue", "competition", "competition_id", "category", "scope", "disputed", "round", "minute", "type", "type_simple", "at_score", "final_score", "assisted_by", "assist_status", "assist_source", "assisted_by_alt", "assist_disagreement", "distance_m", "distance_source", "shot_x", "shot_y", "match_id", "late", "equaliser", "winning_goal", "ucl_knockout", "ucl_final", "final_match", "tournament_knockout", "top_opposition", "opponent_rank", "watch_url", "watch_label", "watch_kind", "watch_chip", "watch_tier"],
        )
        write_csv(
            OUT / f"assists-{key}.csv",
            built[key]["assists"],
            ["id", "number", "player", "date", "season", "team", "opponent", "venue", "competition", "competition_id", "category", "scope", "round", "assist_index", "assists_in_match", "scorer", "scorer_status", "scorer_source", "match_id", "final_match", "ucl_knockout", "tournament_knockout", "top_opposition", "watch_url", "watch_label", "watch_kind", "watch_chip", "watch_tier"],
        )

    from features import write as write_features
    write_features(built, feeds, clubs, competitions)

    print(json.dumps({
        key: {
            "goals": summaries[key]["goals_all"],
            "top": summaries[key]["goals_top_level"],
            "assists_top": summaries[key]["assists_top_level"],
            "assists_all": summaries[key]["assists_all"],
            "apps_top": summaries[key]["appearances_top_level"],
            "minutes": summaries[key]["minutes_top_level"],
            "latest": summaries[key]["latest_played"],
            "wiki_gap_ledger": gaps[key]["ledger_rows"],
            "wiki_rows": gaps[key]["wikipedia_rows"],
            "only_ledger": None if gaps[key]["only_in_ledger"] is None else len(gaps[key]["only_in_ledger"]),
        }
        for key in PLAYERS
    }, indent=2))
    print("hat-tricks 3+", len(tricks))
    print(json.dumps(multi, indent=2))


def rewrite_stamped_csv(path: Path, rows_by_id: dict) -> None:
    with path.open(newline="", encoding="utf-8") as handle:
        reader = csv.DictReader(handle)
        fields = list(reader.fieldnames or [])
        records = list(reader)
    for name in ("watch_chip", "watch_tier"):
        if name not in fields:
            fields.append(name)
    has_distance = any("distance_m" in row for row in rows_by_id.values())
    if has_distance:
        at = fields.index("match_id")
        fields[at:at] = [name for name in ("distance_m", "distance_source", "shot_x", "shot_y") if name not in fields]
    for record in records:
        row = rows_by_id[record["id"]]
        if has_distance:
            record["distance_m"] = "" if row["distance_m"] is None else str(row["distance_m"])
            record["distance_source"] = row["distance_source"] or ""
            record["shot_x"] = "" if row["shot_x"] is None else str(row["shot_x"])
            record["shot_y"] = "" if row["shot_y"] is None else str(row["shot_y"])
        watch = row["watch"]
        record["watch_kind"] = watch.get("kind") or ""
        record["watch_url"] = watch.get("url") or ""
        record["watch_label"] = watch.get("label") or ""
        record["watch_chip"] = watch.get("chip") or ""
        record["watch_tier"] = "" if watch.get("tier") is None else str(watch.get("tier"))
    with path.open("w", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(handle, fieldnames=fields, extrasaction="ignore", lineterminator="\n")
        writer.writeheader()
        writer.writerows(records)


def restamp_generated() -> None:
    """Copy committed video links and goal distances onto the generated logs. Does not fetch."""
    def dump(name: str, payload) -> None:
        text = json.dumps(payload, ensure_ascii=False, separators=(",", ":"))
        (OUT / name).write_text(text, encoding="utf-8")

    goal_watch = {}
    built = {}
    for key in PLAYERS:
        goals = json.loads((OUT / f"goals-{key}.json").read_text(encoding="utf-8"))
        for row in goals:
            row["watch"] = video_for(key, row.get("match_id"), "goal")
            goal_watch[(key, str(row.get("match_id")))] = row["watch"]
        attach_distances({key: goals})
        assists = json.loads((OUT / f"assists-{key}.json").read_text(encoding="utf-8"))
        for row in assists:
            row["watch"] = video_for(key, row.get("match_id"), "assist")
        built[key] = {"key": key, "goals": goals, "assists": assists}
        dump(f"goals-{key}.json", goals)
        dump(f"assists-{key}.json", assists)
        rewrite_stamped_csv(OUT / f"goals-{key}.csv", {row["id"]: row for row in goals})
        rewrite_stamped_csv(OUT / f"assists-{key}.csv", {row["id"]: row for row in assists})
    assert_verified_watches(built)
    for name in ("multi-goal-games.json", "hat-tricks.json"):
        games = json.loads((OUT / name).read_text(encoding="utf-8"))
        for row in games:
            row["watch"] = goal_watch[(row["player"], str(row["match_id"]))]
        dump(name, games)
    summary = json.loads((OUT / "summary.json").read_text(encoding="utf-8"))
    summary["definition"]["watch"] = WATCH_DEFINITION
    coverage = video_coverage_report()
    summary["video_coverage"] = coverage
    for key in PLAYERS:
        summary["players"][key].pop("goals_missing_watch", None)
        summary["players"][key]["video_coverage"] = coverage[key]
    dump("summary.json", summary)
    print(json.dumps({key: {"video": coverage[key]["video"], "total": coverage[key]["total"]} for key in coverage}))


if __name__ == "__main__":
    main()
