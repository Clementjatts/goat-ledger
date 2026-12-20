"""Scorers and assisters from Transfermarkt match reports.

The all-goals page names who assisted a player's goal. It does not name who
scored when the player assisted. Match reports do, in the goal line
"Scorer, … Goal / Assist: Name". This module reads those lines.

A blank cell is never filled with a guess. Penalties, direct free kicks and
solo runs stay in their own categories even when no teammate is named.
"""

from __future__ import annotations

import os
import re
import time
import unicodedata
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from bs4 import BeautifulSoup

CACHE = Path(__file__).resolve().parents[1] / "data" / "cache" / "matches"
UA = "TheGOATLedger/1.0 (career records dataset; local research build)"


def fold(value: str | None) -> str:
    if not value:
        return ""
    text = unicodedata.normalize("NFKD", value)
    text = "".join(char for char in text if not unicodedata.combining(char))
    return " ".join(text.split()).casefold()


def player_id(href: str | None) -> str | None:
    match = re.search(r"/spieler/(\d+)", href or "")
    return match.group(1) if match else None


def clean_name(value: str | None) -> str | None:
    if not value:
        return None
    text = " ".join(value.split())
    return text or None


def parse_match_goals(html: str) -> list[dict]:
    soup = BeautifulSoup(html, "html.parser")
    events = []
    for block in soup.select(".sb-aktion"):
        action = block.select_one(".sb-aktion-aktion")
        if action is None:
            continue
        text = " ".join(action.get_text(" ", strip=True).split())
        if not re.search(r"\bGoal\b", text):
            continue
        links = action.select("a.wichtig")
        if not links:
            continue
        scorer = links[0]
        assist = links[1] if len(links) > 1 and "Assist:" in text else None
        events.append({
            "scorer": clean_name(scorer.get("title") or scorer.get_text()),
            "scorer_id": player_id(scorer.get("href")),
            "assist": clean_name(assist.get("title") or assist.get_text()) if assist else None,
            "assist_id": player_id(assist.get("href")) if assist else None,
        })
    return events


def fetch_events(match_ids: list[str], fetch) -> dict[str, list[dict]]:
    CACHE.mkdir(parents=True, exist_ok=True)
    found: dict[str, list[dict]] = {}

    failed: dict[str, str] = {}

    def one(match_id: str) -> tuple[str, list[dict]]:
        url = f"https://www.transfermarkt.com/spielbericht/index/spielbericht/{match_id}"
        try:
            html = fetch(url, f"matches/{match_id}.html").decode("utf-8", errors="replace")
        except Exception as exc:  # noqa: BLE001
            print("match fetch failed", match_id, exc)
            failed[match_id] = str(exc)
            return match_id, []
        failed.pop(match_id, None)
        return match_id, parse_match_goals(html)

    ids = [match_id for match_id in match_ids if match_id]
    print(f"match reports {len(ids)}")
    done = 0
    with ThreadPoolExecutor(max_workers=6) as pool:
        for match_id, events in pool.map(one, ids):
            found[match_id] = events
            done += 1
            if done % 50 == 0 or done == len(ids):
                print(f"  parsed {done}/{len(ids)}")

    # Transfermarkt answers 405 when pressed by parallel requests. Retry the
    # misses one at a time, with a pause, before giving up on them.
    for round_number in range(1, 4):
        if not failed:
            break
        print(f"retrying {len(failed)} match reports, round {round_number}")
        for match_id in sorted(failed):
            time.sleep(5 * round_number)
            found[match_id] = one(match_id)[1]

    if failed:
        print("match reports still missing:", ", ".join(sorted(failed)))
        if os.environ.get("GOAT_STRICT"):
            # A missing report drops scorer and assister names from its rows,
            # so the scheduled refresh must not publish that build.
            raise SystemExit(f"{len(failed)} match reports could not be fetched")
    return found


def classify_goal_assist(goal: dict) -> None:
    name = clean_name(goal.get("assisted_by"))
    alt = clean_name(goal.get("assisted_by_alt"))
    goal["assisted_by"] = name
    goal["assisted_by_alt"] = alt
    kind = goal.get("type_simple")
    raw = goal.get("type") or ""
    if kind == "penalty":
        goal["assist_status"] = "penalty"
    elif kind == "free_kick":
        goal["assist_status"] = "free_kick"
    elif name:
        goal["assist_status"] = "named"
    elif raw == "Solo run":
        goal["assist_status"] = "solo"
    else:
        goal["assist_status"] = "not_recorded"
    disagree = bool(name and alt and fold(name) != fold(alt))
    goal["assist_disagreement"] = disagree
    if disagree:
        goal["assist_note"] = f"Goal page: {name}. Match report: {alt}."
    elif goal["assist_status"] == "not_recorded":
        goal["assist_note"] = "not recorded by source"
    elif goal["assist_status"] == "penalty":
        goal["assist_note"] = "Penalty. No assist is awarded."
    elif goal["assist_status"] == "free_kick":
        goal["assist_note"] = "Direct free kick. No assist is awarded."
    elif goal["assist_status"] == "solo":
        goal["assist_note"] = "Solo run. No assist is recorded."
    else:
        goal["assist_note"] = name


def apply_events(built: dict, events_by_match: dict[str, list[dict]]) -> None:
    for key, player in built.items():
        player_id_value = str(player["transfermarkt_id"]) if "transfermarkt_id" in player else None
        # build_player result has no transfermarkt id; caller passes PLAYERS
        _ = player_id_value
    # The caller passes the player id on the dict via a side channel. See attach().


def attach(built: dict, player_ids: dict[str, str], events_by_match: dict[str, list[dict]]) -> None:
    for key, pack in built.items():
        pid = player_ids[key]
        goals_by_match: dict[str, list[dict]] = {}
        for goal in pack["goals"]:
            goals_by_match.setdefault(goal.get("match_id") or "", []).append(goal)
            goal["assisted_by_alt"] = None
            goal["assist_source"] = "goal_page" if goal.get("assisted_by") else None
        for match_id, goals in goals_by_match.items():
            events = [event for event in events_by_match.get(match_id, []) if event["scorer_id"] == pid]
            ordered = sorted(goals, key=lambda row: (row.get("minute_base") if row.get("minute_base") is not None else 999, row.get("source_order") or 0))
            if len(events) != len(ordered):
                for goal in ordered:
                    classify_goal_assist(goal)
                continue
            for goal, event in zip(ordered, events):
                report_name = event["assist"]
                page_name = clean_name(goal.get("assisted_by"))
                if page_name and report_name and fold(page_name) != fold(report_name):
                    goal["assisted_by"] = page_name
                    goal["assisted_by_alt"] = report_name
                    goal["assist_source"] = "disagreement"
                elif page_name:
                    goal["assisted_by"] = page_name
                    goal["assist_source"] = "both" if report_name else "goal_page"
                elif report_name and goal.get("type_simple") not in {"penalty", "free_kick"}:
                    goal["assisted_by"] = report_name
                    goal["assist_source"] = "match_report"
                classify_goal_assist(goal)
            # goals with no match id were not in this loop's events; classify below
        for goal in pack["goals"]:
            if "assist_status" not in goal:
                classify_goal_assist(goal)

        assists_by_match: dict[str, list[dict]] = {}
        for assist in pack["assists"]:
            assists_by_match.setdefault(assist.get("match_id") or "", []).append(assist)
        for match_id, assists in assists_by_match.items():
            provided = [event for event in events_by_match.get(match_id, []) if event["assist_id"] == pid and event["scorer_id"] != pid]
            ordered = sorted(assists, key=lambda row: row.get("assist_index") or 0)
            for index, assist in enumerate(ordered):
                if index < len(provided) and provided[index]["scorer"]:
                    assist["scorer"] = provided[index]["scorer"]
                    assist["scorer_status"] = "named"
                    assist["scorer_source"] = "match_report"
                    assist["scorer_note"] = provided[index]["scorer"]
                else:
                    assist["scorer"] = None
                    assist["scorer_status"] = "not_recorded"
                    assist["scorer_source"] = None
                    assist["scorer_note"] = "not recorded by source"


def coverage(built: dict) -> dict:
    report = {}
    for key, pack in built.items():
        goals = [row for row in pack["goals"] if row["scope"] == "top_level"]
        assists = [row for row in pack["assists"] if row["scope"] == "top_level"]
        counts = Counter(row.get("assist_status") for row in goals)
        named = [row["assisted_by"] for row in goals if row.get("assist_status") == "named" and row.get("assisted_by")]
        scorers = [row["scorer"] for row in assists if row.get("scorer_status") == "named" and row.get("scorer")]
        report[key] = {
            "goals": len(goals),
            "assister_named": counts.get("named", 0),
            "penalty": counts.get("penalty", 0),
            "free_kick": counts.get("free_kick", 0),
            "solo": counts.get("solo", 0),
            "assister_not_recorded": counts.get("not_recorded", 0),
            "assist_disagreements": sum(1 for row in goals if row.get("assist_disagreement")),
            "top_providers": [{"name": name, "count": count} for name, count in Counter(named).most_common(8)],
            "assists": len(assists),
            "scorer_named": len(scorers),
            "scorer_not_recorded": sum(1 for row in assists if row.get("scorer_status") != "named"),
            "top_scorers": [{"name": name, "count": count} for name, count in Counter(scorers).most_common(8)],
        }
    return report
