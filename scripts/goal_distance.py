"""Shot position and distance for each top-level goal.

data/generated/goal-distances.json holds one committed record per goal, joined on player,
match_id and the goal's place in that match. x and y are yards on StatsBomb's
120 by 80 pitch: the goal line is x=120, its centre is y=40, and y=0 is the left
touchline as the scorer faces the goal. Three sources, in this order:

  statsbomb       StatsBomb Open Data, shot location to the centre of the goal
  penalty         the penalty spot, 11 m
  messivsronaldo  messivsronaldo.app shot map, the same measurement

A goal scored since the last refresh is looked up on messivsronaldo.app, which
serves every goal in one file. If the site is down or has not listed the goal
yet, the goal keeps no distance and the next refresh tries again.
"""

from __future__ import annotations

import json
import math
import re
from collections import Counter, defaultdict
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DISTANCES_PATH = ROOT / "data" / "generated" / "goal-distances.json"
SHOT_MAP_URL = "https://www.messivsronaldo.app/page-data/ronaldo-shot-map/page-data.json"
SOURCES = {"statsbomb", "penalty", "messivsronaldo"}
PENALTY_M = 11.0
PENALTY_SPOT = (108.0, 40.0)
YARD_M = 0.9144
# (days apart, minutes apart), closest first. Transfermarkt stores UTC dates and
# sometimes times a goal a minute or more away from other sources.
TOLERANCES = ((0, 0), (0, 3), (1, 0), (1, 4), (0, 10))


def shot_metres(x: float, y: float) -> float:
    """Distance to the centre of the goal on a 120 by 80 yard pitch."""
    return round(math.hypot(120 - x, 40 - y) * YARD_M, 1)


def keyed(goals: list[dict]) -> list[tuple[tuple[str, int], dict]]:
    """Top-level goals with their (match_id, place in the match) key."""
    seen: Counter = Counter()
    out = []
    for row in goals:
        if row.get("scope") != "top_level":
            continue
        match_id = str(row.get("match_id") or "")
        seen[match_id] += 1
        out.append(((match_id, seen[match_id]), row))
    return out


def match_shots(rows: list[dict], shots: list[dict]) -> dict[int, dict]:
    """Pair ledger rows with site goals one to one. Returns {row index: shot}."""
    pool = []
    for shot in shots:
        minute = re.match(r"\d+", str(shot.get("goalTime") or ""))
        if shot.get("x") is None or shot.get("y") is None or not minute:
            continue
        pool.append((date(int(shot["year"]), int(shot["month"]), int(shot["day"])), int(minute.group()), shot))
    found: dict[int, dict] = {}
    for days, minutes in TOLERANCES:
        for index, row in enumerate(rows):
            if index in found or row.get("minute_base") is None:
                continue
            played = date.fromisoformat(row["date"])
            near = [
                item for item in pool
                if abs((item[0] - played).days) <= days and abs(item[1] - row["minute_base"]) <= minutes
            ]
            if near:
                best = min(near, key=lambda item: abs(item[1] - row["minute_base"]))
                pool.remove(best)
                found[index] = best[2]
    return found


def load_records() -> list[dict]:
    records = json.loads(DISTANCES_PATH.read_text(encoding="utf-8"))["goals"]
    for record in records:
        if record["source"] not in SOURCES or not 0 < record["distance_m"] < 70:
            raise SystemExit(f"bad goal distance record: {record}")
        if not (60 <= record["x"] <= 120 and 0 <= record["y"] <= 80):
            raise SystemExit(f"bad goal position record: {record}")
    return records


def write_records(records: list[dict]) -> None:
    records.sort(key=lambda r: (r["player"] != "ronaldo", r["date"], r["match_id"], r["goal_in_match"]))
    lines = ",\n".join("  " + json.dumps(record, ensure_ascii=False) for record in records)
    note = "Shot distance (metres) and position (yards, 120 by 80 pitch) per top-level goal. See scripts/goal_distance.py."
    DISTANCES_PATH.write_text(f'{{"note": {json.dumps(note)}, "goals": [\n{lines}\n]}}\n', encoding="utf-8")


def record_for(player: str, key: tuple[str, int], row: dict, spot: tuple[float, float], source: str) -> dict:
    x, y = spot
    metres = PENALTY_M if source == "penalty" else shot_metres(x, y)
    return {
        "player": player, "match_id": key[0], "goal_in_match": key[1],
        "date": row["date"], "minute": row["minute"], "distance_m": metres, "x": x, "y": y, "source": source,
    }


def attach_distances(goals_by_player: dict[str, list[dict]], fetch_json=None) -> None:
    """Set distance_m, distance_source, shot_x and shot_y on every goal row.

    With fetch_json, goals that have no record yet are looked up and saved.
    """
    records = load_records()
    known = {(r["player"], r["match_id"], r["goal_in_match"]): r for r in records}
    missing = defaultdict(list)
    for player, goals in goals_by_player.items():
        for key, row in keyed(goals):
            if (player, *key) not in known:
                missing[player].append((key, row))

    added = []
    if missing and fetch_json:
        for player, items in missing.items():
            added += [record_for(player, key, row, PENALTY_SPOT, "penalty") for key, row in items if row["type_simple"] == "penalty"]
        if any(row["type_simple"] != "penalty" for items in missing.values() for _, row in items):
            try:
                page = fetch_json(SHOT_MAP_URL, "messivsronaldo-shot-map.json")["result"]["pageContext"]
                site = {page["player"].lower(): page["goals"], page["other"].lower(): page["otherGoals"]}
                for player, items in missing.items():
                    # Match against the whole career so each site goal is used once.
                    career = keyed(goals_by_player[player])
                    shots = match_shots([row for _, row in career], site[player])
                    wanted = {key for key, row in items if row["type_simple"] != "penalty"}
                    for index, (key, row) in enumerate(career):
                        if key in wanted and index in shots:
                            shot = shots[index]
                            added.append(record_for(player, key, row, (shot["x"], shot["y"]), "messivsronaldo"))
            except Exception as error:  # a distance is never worth failing the refresh
                print("goal distances not refreshed:", error)
        if added:
            write_records(records + added)
            known.update({(r["player"], r["match_id"], r["goal_in_match"]): r for r in added})
            for record in added:
                print("new goal distance:", record["player"], record["date"], record["minute"], record["distance_m"], record["source"])

    for player, goals in goals_by_player.items():
        for row in goals:
            row["distance_m"] = None
            row["distance_source"] = None
            row["shot_x"] = None
            row["shot_y"] = None
        for key, row in keyed(goals):
            record = known.get((player, *key))
            if record:
                row["distance_m"] = record["distance_m"]
                row["distance_source"] = record["source"]
                row["shot_x"] = record["x"]
                row["shot_y"] = record["y"]
            else:
                print("goal without a distance:", player, row["date"], row["minute"])
