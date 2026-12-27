"""Road to 1,000, head-to-head meetings, and the non-penalty / per-90 figures.

All three are derived from the same Transfermarkt feeds and goal log as the
rest of the ledger. Nothing in the output is typed in. A fixture date is
written only when Transfermarkt's club or national-team schedule page lists
the match with no result. If that page cannot be read, the projection stays
as a count of matches and says the fixtures were unavailable.
"""

from __future__ import annotations

import math
import os
import re
from collections import defaultdict
from datetime import date

from bs4 import BeautifulSoup

from build_dataset import (
    CACHE,
    OUT,
    PLAYERS,
    RETRIEVED_ON,
    age_years,
    apply_scope,
    category_for,
    fetch,
)

MILESTONE = 1000
WIKI_RIVALRY = "https://en.wikipedia.org/wiki/Messi%E2%80%93Ronaldo_rivalry"
WIKI_API = (
    "https://en.wikipedia.org/w/api.php?action=parse&page=Messi%E2%80%93Ronaldo_rivalry"
    "&prop=wikitext&format=json&redirects=1"
)


def top_matches(feed: dict, clubs: dict, competitions: dict) -> list[dict]:
    rows = []
    for match in feed["data"]["performance"]:
        general = match["statistics"]["generalStatistics"]
        if general["participationState"] != "played":
            continue
        info = match["gameInformation"]
        clubs_info = match["clubsInformation"]
        team_id = str(clubs_info["club"]["clubId"])
        opponent_id = str(clubs_info["opponent"]["clubId"])
        team = (clubs.get(team_id) or {}).get("name")
        opponent = (clubs.get(opponent_id) or {}).get("name")
        competition_id = info["competitionId"]
        comp = competitions.get(competition_id, {})
        category = category_for(competition_id, info.get("competitionTypeId") or comp.get("type_id"))
        category, scope = apply_scope(category, team)
        if scope != "top_level":
            continue
        minutes = match["statistics"]["playingTimeStatistics"].get("playedMinutes")
        goal_stats = match["statistics"]["goalStatistics"]
        iso = info["date"]["dateTimeUTC"][:10]
        venue = (clubs_info["club"].get("venue") or "").lower() or None
        rows.append({
            "match_id": str(info["gameId"]),
            "date": iso,
            "season": (info.get("season") or {}).get("display"),
            "season_id": info.get("seasonId"),
            "team": team,
            "team_id": team_id,
            "opponent": opponent,
            "opponent_id": opponent_id,
            "venue": venue,
            "competition": comp.get("name"),
            "competition_id": competition_id,
            "category": category,
            "national": bool(info.get("isNationalGame")),
            "goals_for": clubs_info["club"].get("goalsTotal"),
            "goals_against": clubs_info["club"].get("opponentGoalsTotal"),
            "feed_goals": goal_stats.get("goalsScoredTotal") or 0,
            "feed_assists": goal_stats.get("assists") or 0,
            "minutes": minutes if isinstance(minutes, int) else None,
        })
    rows.sort(key=lambda row: (row["date"], row["match_id"]))
    return rows


def goal_index(goals: list[dict]) -> dict[str, dict]:
    indexed: dict[str, dict] = defaultdict(lambda: {"goals": 0, "penalties": 0})
    for goal in goals:
        if goal.get("scope") != "top_level" or not goal.get("match_id"):
            continue
        bucket = indexed[str(goal["match_id"])]
        bucket["goals"] += 1
        if goal.get("type_simple") == "penalty":
            bucket["penalties"] += 1
    return indexed


def attach_ledger_goals(matches: list[dict], goals: list[dict]) -> None:
    indexed = goal_index(goals)
    for match in matches:
        bucket = indexed.get(match["match_id"], {"goals": 0, "penalties": 0})
        match["goals"] = bucket["goals"]
        match["penalties"] = bucket["penalties"]
        match["non_penalty"] = bucket["goals"] - bucket["penalties"]


def rate(goals: int, matches: int):
    if not matches:
        return None
    return round(goals / matches, 3)


def per90(goals: int, minutes: int):
    if not minutes:
        return None
    return round(goals * 90 / minutes, 3)


def window_rate(matches: list[dict], label: str, window: str, take: list[dict], remaining: int) -> dict:
    goals = sum(row["goals"] for row in take)
    played = len(take)
    per_game = rate(goals, played)
    needed = None
    if per_game and per_game > 0 and remaining > 0:
        needed = math.ceil(remaining / per_game)
    elif remaining <= 0:
        needed = 0
    return {
        "window": window,
        "label": label,
        "matches": played,
        "goals": goals,
        "per_game": per_game,
        "matches_needed": needed,
    }


def parse_fixtures(html: bytes, after: str, competition_fallback: str) -> tuple[list[dict], bool]:
    soup = BeautifulSoup(html, "html.parser")
    found = []
    saw_date = False
    for box in soup.select("div.responsive-table"):
        heading = box.find_previous("h2")
        competition = heading.get_text(" ", strip=True) if heading else competition_fallback
        lowered = competition.lower()
        if lowered.startswith("record") or lowered.startswith("last"):
            continue
        for tr in box.select("tbody tr"):
            cells = [td.get_text(" ", strip=True) for td in tr.find_all("td")]
            dated = next((cell for cell in cells if re.search(r"\d{2}/\d{2}/\d{4}", cell)), None)
            if dated:
                saw_date = True
            if not dated or not any(cell == "-:-" for cell in cells):
                continue
            match = re.search(r"(\d{2})/(\d{2})/(\d{4})", dated)
            iso = f"{match.group(3)}-{match.group(2)}-{match.group(1)}"
            if iso <= after:
                continue
            venue = next((cell for cell in cells if cell in {"H", "A"}), None)
            opponent = None
            for cell in cells:
                if cell in {"H", "A", "-:-", "Unknown"} or re.search(r"\d{2}/\d{2}/\d{4}", cell):
                    continue
                if re.fullmatch(r"\d+", cell) or re.fullmatch(r"\(\d+\.\)", cell):
                    continue
                if re.search(r"\b(AM|PM)\b", cell) or re.fullmatch(r"[\d\- ]+", cell):
                    continue
                opponent = cell
                break
            found.append({
                "date": iso,
                "competition": competition,
                "venue": "home" if venue == "H" else "away" if venue == "A" else None,
                "opponent": opponent,
            })
    found.sort(key=lambda row: row["date"])
    return found, saw_date


def load_fixtures(club_id: str, season: int, after: str, label: str) -> dict:
    url = f"https://www.transfermarkt.com/verein/spielplan/verein/{club_id}/saison_id/{season}"
    try:
        html = fetch(url, f"fixtures-{club_id}-{season}.html")
    except Exception as exc:  # noqa: BLE001
        if os.environ.get("GOAT_STRICT"):
            raise SystemExit(f"fixtures fetch failed for {label}") from exc
        return {"side": label, "club_id": club_id, "available": False, "dated": False, "reason": str(exc), "matches": []}
    matches, saw_date = parse_fixtures(html, after, label)
    return {
        "side": label,
        "club_id": club_id,
        "available": True,
        "dated": saw_date,
        "url": url,
        "matches": matches,
    }


def project_dates(fixtures: list[dict], low: int | None, high: int | None) -> dict:
    dates = [row["date"] for row in fixtures]
    def at(count):
        if count is None:
            return None
        if count <= 0:
            return None
        if count > len(dates):
            return None
        return dates[count - 1]
    return {
        "listed": len(dates),
        "first": dates[0] if dates else None,
        "last": dates[-1] if dates else None,
        "date_low": at(low),
        "date_high": at(high),
        "reaches_low": bool(low is not None and low <= len(dates)),
        "reaches_high": bool(high is not None and high <= len(dates)),
    }


def road_player(key: str, matches: list[dict], goals: list[dict], clubs: dict) -> dict:
    total = sum(row["goals"] for row in matches)
    # The goal log is the headline total. Prefer it if the match join agrees.
    log_total = sum(1 for goal in goals if goal.get("scope") == "top_level")
    if log_total != total:
        total = log_total
    remaining = max(0, MILESTONE - total)
    reached = total >= MILESTONE
    milestone_goal = None
    if reached:
        running = 0
        ordered = [goal for goal in goals if goal.get("scope") == "top_level"]
        ordered.sort(key=lambda goal: (goal.get("date") or "", goal.get("minute_base") if goal.get("minute_base") is not None else 999, goal.get("source_order") or 0))
        for goal in ordered:
            running += 1
            if running == MILESTONE:
                milestone_goal = {
                    "date": goal.get("date"),
                    "opponent": goal.get("opponent"),
                    "team": goal.get("team"),
                    "competition": goal.get("competition"),
                    "minute": goal.get("minute"),
                    "final_score": goal.get("final_score"),
                    "number": running,
                }
                break
    latest = matches[-1]["date"] if matches else None
    season = matches[-1]["season"] if matches else None
    season_rows = [row for row in matches if season and row["season"] == season]
    recent = list(reversed(matches))
    windows = [
        window_rate(matches, "Last 10 matches", "last_10", recent[:10], remaining),
        window_rate(matches, "Last 25 matches", "last_25", recent[:25], remaining),
        window_rate(matches, "Last 50 matches", "last_50", recent[:50], remaining),
        window_rate(matches, f"This season ({season})" if season else "This season", "season", season_rows, remaining),
    ]
    usable = [row for row in windows if row["matches_needed"] is not None and row["per_game"]]
    low = min((row["matches_needed"] for row in usable), default=None)
    high = max((row["matches_needed"] for row in usable), default=None)
    # Current club is the latest non-national match. Country is the latest national match.
    club_match = next((row for row in reversed(matches) if not row["national"]), None)
    country_match = next((row for row in reversed(matches) if row["national"]), None)
    sides = []
    if club_match:
        sides.append(load_fixtures(club_match["team_id"], 2026, latest or RETRIEVED_ON, club_match["team"] or "Club"))
    if country_match:
        sides.append(load_fixtures(country_match["team_id"], 2026, latest or RETRIEVED_ON, country_match["team"] or "Country"))
    available_sides = [side for side in sides if side["available"]]
    failed_sides = [side["side"] for side in sides if not side["available"]]
    merged = []
    seen = set()
    for side in available_sides:
        for fixture in side["matches"]:
            key_row = (fixture["date"], fixture.get("opponent"), fixture.get("competition"))
            if key_row in seen:
                continue
            seen.add(key_row)
            merged.append({**fixture, "side": side["side"]})
    merged.sort(key=lambda row: row["date"])
    dates = project_dates(merged, low, high)
    fixtures_available = bool(merged)
    bits = []
    for side in sides:
        if not side["available"]:
            bits.append(f"{side['side']}: the schedule page could not be read.")
        elif not side.get("dated"):
            bits.append(f"{side['side']}: the schedule page had no dated fixture table this build could read.")
        elif not side["matches"]:
            bits.append(f"{side['side']}: the schedule lists no match still shown as -:- after {latest}.")
        else:
            count = len(side["matches"])
            bits.append(f"{side['side']}: {count} {'match' if count == 1 else 'matches'} still shown as -:-.")
    if not merged:
        fixture_note = " ".join(bits) + " The projection is a count of matches only."
    else:
        empty = [side["side"] for side in sides if side["available"] and not side["matches"]]
        fixture_note = (
            "Upcoming matches are rows on Transfermarkt's schedule pages whose result is still -:- "
            f"and whose date is after {latest}. A match that already has a score is not upcoming, and its goals are not added. "
            + " ".join(bits)
        )
        if empty:
            fixture_note += " The dates below are only the sides that still have a fixture listed."
    return {
        "id": key,
        "name": PLAYERS[key]["name"],
        "goals": total,
        "remaining": remaining,
        "reached": reached,
        "milestone_goal": milestone_goal,
        "latest_played": latest,
        "season": season,
        "matches": len(matches),
        "rates": windows,
        "projection": {
            "matches_low": low,
            "matches_high": high,
            "windows": [row["window"] for row in usable],
            "idle_windows": [row["window"] for row in windows if not row["per_game"]],
        },
        "fixtures": {
            "available": fixtures_available,
            "note": fixture_note,
            "sides": [
                {"side": side["side"], "available": side["available"], "upcoming": len(side["matches"]), "url": side.get("url")}
                for side in sides
            ],
            "upcoming": merged[:12],
            "upcoming_count": len(merged),
            **dates,
        },
    }


def result_of(match: dict) -> str | None:
    scored = match["goals_for"]
    conceded = match["goals_against"]
    if scored is None or conceded is None:
        return None
    if scored > conceded:
        return "W"
    if scored < conceded:
        return "L"
    return "D"


def score_line(match: dict) -> str | None:
    if match["goals_for"] is None or match["goals_against"] is None or not match["team"] or not match["opponent"]:
        return None
    if match["venue"] == "home":
        return f"{match['team']} {match['goals_for']}–{match['goals_against']} {match['opponent']}"
    return f"{match['opponent']} {match['goals_against']}–{match['goals_for']} {match['team']}"


def head_to_head(ronaldo: list[dict], messi: list[dict]) -> list[dict]:
    left = defaultdict(list)
    right = defaultdict(list)
    for match in ronaldo:
        left[(match["date"], frozenset((match["team_id"], match["opponent_id"])))].append(match)
    for match in messi:
        right[(match["date"], frozenset((match["team_id"], match["opponent_id"])))].append(match)
    meetings = []
    for key in sorted(set(left) & set(right)):
        a = left[key][0]
        b = right[key][0]
        r_result = result_of(a)
        m_result = result_of(b)
        if r_result == "W":
            winner = "ronaldo"
        elif r_result == "L":
            winner = "messi"
        elif r_result == "D":
            winner = "draw"
        else:
            winner = None
        meetings.append({
            "date": a["date"],
            "competition": a["competition"],
            "competition_id": a["competition_id"],
            "score": score_line(a),
            "score_agrees": a["goals_for"] == b["goals_against"] and a["goals_against"] == b["goals_for"],
            "winner": winner,
            "ronaldo": {
                "team": a["team"],
                "opponent": a["opponent"],
                "goals": a["goals"],
                "assists": a["feed_assists"],
                "result": r_result,
                "minutes": a["minutes"],
                "venue": a["venue"],
            },
            "messi": {
                "team": b["team"],
                "opponent": b["opponent"],
                "goals": b["goals"],
                "assists": b["feed_assists"],
                "result": m_result,
                "minutes": b["minutes"],
                "venue": b["venue"],
            },
        })
    return meetings


def summarise_meetings(meetings: list[dict]) -> dict:
    def pack(side: str) -> dict:
        return {
            "wins": sum(1 for row in meetings if row[side]["result"] == "W"),
            "draws": sum(1 for row in meetings if row[side]["result"] == "D"),
            "losses": sum(1 for row in meetings if row[side]["result"] == "L"),
            "unscored": sum(1 for row in meetings if row[side]["result"] is None),
            "goals": sum(row[side]["goals"] for row in meetings),
            "assists": sum(row[side]["assists"] for row in meetings),
        }
    by_comp = []
    comps = []
    for row in meetings:
        if row["competition_id"] not in comps:
            comps.append(row["competition_id"])
    for comp_id in comps:
        rows = [row for row in meetings if row["competition_id"] == comp_id]
        by_comp.append({
            "id": comp_id,
            "name": rows[0]["competition"],
            "matches": len(rows),
            "ronaldo_wins": sum(1 for row in rows if row["ronaldo"]["result"] == "W"),
            "draws": sum(1 for row in rows if row["winner"] == "draw"),
            "messi_wins": sum(1 for row in rows if row["messi"]["result"] == "W"),
            "ronaldo_goals": sum(row["ronaldo"]["goals"] for row in rows),
            "messi_goals": sum(row["messi"]["goals"] for row in rows),
            "ronaldo_assists": sum(row["ronaldo"]["assists"] for row in rows),
            "messi_assists": sum(row["messi"]["assists"] for row in rows),
        })
    return {"matches": len(meetings), "ronaldo": pack("ronaldo"), "messi": pack("messi"), "by_competition": by_comp}


def shift(iso: str, days: int) -> str:
    year, month, day = (int(part) for part in iso.split("-"))
    return date(year, month, day).fromordinal(date(year, month, day).toordinal() + days).isoformat()


def wikipedia_rivalry(ledger_dates: list[str]) -> dict:
    try:
        import json
        payload = json.loads(fetch(WIKI_API, "wiki-messi-ronaldo-rivalry.json", "application/json").decode("utf-8"))
        text = payload["parse"]["wikitext"]["*"]
    except Exception as exc:  # noqa: BLE001
        if os.environ.get("GOAT_STRICT"):
            raise SystemExit("wikipedia rivalry fetch failed") from exc
        return {"available": False, "url": WIKI_RIVALRY, "reason": str(exc)}
    section_at = text.find("== Head-to-head ==")
    summary_at = text.find("=== Head-to-head summary ===")
    summary = text[summary_at:] if summary_at >= 0 else ""
    table = text[section_at:summary_at] if section_at >= 0 and summary_at > section_at else ""
    total = re.search(r"Total !! (\d+) !! (\d+) !! (\d+) !! (\d+) !! (\d+) !! (\d+)", summary)
    updated = re.search(r"Last updated (\d+ [A-Za-z]+ \d{4})", summary)
    rows = []
    for block in re.findall(r"! ?(?:\{\{nowrap\|)?([^!\n|]+?)(?:\}\})?\n\| (\d+) \|\| (\d+) \|\| (\d+) \|\| (\d+) \|\| (\d+) \|\| (\d+)", summary):
        label = re.sub(r"\[\[(?:[^|\]]*\|)?([^\]]+)\]\]", r"\1", block[0]).strip()
        if label.lower().startswith("total"):
            continue
        rows.append({
            "competition": label,
            "matches": int(block[1]),
            "messi_wins": int(block[2]),
            "draws": int(block[3]),
            "ronaldo_wins": int(block[4]),
            "messi_goals": int(block[5]),
            "ronaldo_goals": int(block[6]),
        })
    wiki_dates = [f"{year}-{int(month):02d}-{int(day):02d}" for year, month, day in re.findall(r"\{\{dts\|format=dmy\|(\d+)\|(\d+)\|(\d+)\}\}", table)]
    ledger = set(ledger_dates)
    wiki = set(wiki_dates)
    adjacent = []
    for iso in sorted(wiki - ledger):
        if shift(iso, -1) in ledger or shift(iso, 1) in ledger:
            adjacent.append(iso)
    return {
        "available": True,
        "url": WIKI_RIVALRY,
        "updated": updated.group(1) if updated else None,
        "summary_matches": int(total.group(1)) if total else None,
        "summary_messi_wins": int(total.group(2)) if total else None,
        "summary_draws": int(total.group(3)) if total else None,
        "summary_ronaldo_wins": int(total.group(4)) if total else None,
        "summary_messi_goals": int(total.group(5)) if total else None,
        "summary_ronaldo_goals": int(total.group(6)) if total else None,
        "by_competition": rows,
        "table_dates": len(wiki_dates),
        "table_dates_also_in_ledger": len(wiki & ledger),
        "table_dates_one_day_off": adjacent,
        "note": (
            "The summary table is the published count. The match-by-match table on the same page is shorter than that summary, "
            "so a date that is in this ledger and absent from the row table is not treated as a match Wikipedia rejected."
        ),
    }


def coverage(matches: list[dict]) -> dict:
    known = [row for row in matches if isinstance(row["minutes"], int)]
    unknown = [row for row in matches if not isinstance(row["minutes"], int)]
    goals = sum(row["goals"] for row in matches)
    penalties = sum(row["penalties"] for row in matches)
    goals_known = sum(row["goals"] for row in known)
    penalties_known = sum(row["penalties"] for row in known)
    return {
        "matches": len(matches),
        "minutes_known": len(known),
        "minutes_unknown": len(unknown),
        "minutes": sum(row["minutes"] or 0 for row in known),
        "goals": goals,
        "penalties": penalties,
        "non_penalty": goals - penalties,
        "goals_with_minutes": goals_known,
        "penalties_with_minutes": penalties_known,
        "non_penalty_with_minutes": goals_known - penalties_known,
        "assists": sum(row["feed_assists"] for row in matches),
        "assists_with_minutes": sum(row["feed_assists"] for row in known),
    }


def bucket_rows(matches: list[dict], key_fn, label_fn) -> list[dict]:
    grouped: dict[str, list[dict]] = defaultdict(list)
    for match in matches:
        grouped[key_fn(match)].append(match)
    rows = []
    for key, group in grouped.items():
        if not key:
            continue
        known = [row for row in group if isinstance(row["minutes"], int)]
        goals = sum(row["goals"] for row in group)
        penalties = sum(row["penalties"] for row in group)
        rows.append({
            "key": key,
            "label": label_fn(group[0]),
            "matches": len(group),
            "minutes_known": len(known),
            "minutes": sum(row["minutes"] or 0 for row in known),
            "goals": goals,
            "non_penalty": goals - penalties,
            "assists": sum(row["feed_assists"] for row in group),
        })
    return rows


def age_series(matches_by_key: dict, dobs: dict) -> list[dict]:
    points = []
    for age in range(17, 43):
        point = {"age": age}
        for key, matches in matches_by_key.items():
            dob = dobs[key]
            chosen = [row for row in matches if age_years(dob, row["date"]) < age]
            known = [row for row in chosen if isinstance(row["minutes"], int)]
            goals = sum(row["goals"] for row in chosen)
            penalties = sum(row["penalties"] for row in chosen)
            point[f"{key}_goals"] = goals
            point[f"{key}_non_penalty"] = goals - penalties
            point[f"{key}_assists"] = sum(row["feed_assists"] for row in chosen)
            point[f"{key}_minutes"] = sum(row["minutes"] or 0 for row in known)
            point[f"{key}_matches"] = len(chosen)
        points.append(point)
    return points


def build(built: dict, feeds: dict, clubs: dict, competitions: dict) -> dict:
    matches = {}
    for key in PLAYERS:
        rows = top_matches(feeds[key], clubs, competitions)
        attach_ledger_goals(rows, built[key]["goals"])
        matches[key] = rows
    road = {
        "milestone": MILESTONE,
        "retrieved_on": RETRIEVED_ON,
        "definition": (
            f"The milestone is {MILESTONE} top-level goals, the same cut as the rest of the ledger. "
            "Goals remaining are that milestone minus the current top-level total. "
            "A rate is goals in the window divided by matches in the window. "
            "Matches needed are the remaining goals divided by that rate, rounded up to a whole match. "
            "The projected range is the lowest and highest of those counts across the last 10, last 25, last 50 and the current season. "
            "A window with no goals does not produce a count. "
            "A date is the match on the published fixture list that lands on that count. It is not a forecast of form."
        ),
        "players": {key: road_player(key, matches[key], built[key]["goals"], clubs) for key in PLAYERS},
    }
    meetings = head_to_head(matches["ronaldo"], matches["messi"])
    h2h = {
        "retrieved_on": RETRIEVED_ON,
        "definition": (
            "A meeting is a top-level match in both players' Transfermarkt performance feeds with the same date "
            "and the same two clubs, one as the team and one as the opponent. Both have to have played. "
            "Being named in the squad is not enough. Goals are the top-level goal-log rows for that match. "
            "Assists are the match feed's assist count. The result is the feed's score. "
            "The same rule is used for both players."
        ),
        "summary": summarise_meetings(meetings),
        "meetings": meetings,
        "wikipedia": wikipedia_rivalry([row["date"] for row in meetings]),
    }
    view = {
        "retrieved_on": RETRIEVED_ON,
        "definition": (
            "Non-penalty goals are top-level goals whose Transfermarkt type is not Penalty. "
            "Per match divides by top-level appearances, including matches with no goal. "
            "Per 90 uses only matches whose feed records a minute count, including zero. "
            "Goals in a match with no minute count are left out of the per-90 numerator and the match is counted in the unknown column. "
            "Assists are not split into penalty and non-penalty."
        ),
        "players": {key: coverage(matches[key]) for key in PLAYERS},
        "by_year": {
            key: sorted(bucket_rows(matches[key], lambda row: row["date"][:4], lambda row: row["date"][:4]), key=lambda row: row["key"])
            for key in PLAYERS
        },
        "by_competition": {
            key: sorted(
                bucket_rows(matches[key], lambda row: row["competition"] or "", lambda row: row["competition"] or ""),
                key=lambda row: (-row["goals"], row["label"]),
            )
            for key in PLAYERS
        },
        "international": {
            key: sorted(
                bucket_rows(
                    [row for row in matches[key] if row["national"]],
                    lambda row: row["competition"] or "",
                    lambda row: row["competition"] or "",
                ),
                key=lambda row: row["label"],
            )
            for key in PLAYERS
        },
        "leagues": {
            key: bucket_rows(
                [row for row in matches[key] if row["category"] == "domestic_league"],
                lambda row: row["competition_id"],
                lambda row: row["competition"] or row["competition_id"],
            )
            for key in PLAYERS
        },
        "age": age_series(matches, {key: PLAYERS[key]["dob"] for key in PLAYERS}),
    }
    return {"road": road, "head_to_head": h2h, "view": view}


def minute_band(text: str | None, base: int | None) -> str:
    raw = text or ""
    if re.search(r"45'\s*\+", raw):
        return "45+ stoppage"
    if re.search(r"90'\s*\+", raw):
        return "90+ stoppage"
    if base is None:
        return "not recorded"
    if base <= 15:
        return "1–15"
    if base <= 30:
        return "16–30"
    if base <= 45:
        return "31–45"
    if base <= 60:
        return "46–60"
    if base <= 75:
        return "61–75"
    if base <= 90:
        return "76–90"
    return "Extra time"


BANDS = ["1–15", "16–30", "31–45", "45+ stoppage", "46–60", "61–75", "76–90", "90+ stoppage", "Extra time", "not recorded"]


def anatomy_player(goals: list[dict]) -> dict:
    top = [row for row in goals if row.get("scope") == "top_level"]
    finish = {"open_play": 0, "penalty": 0, "free_kick": 0, "not_reported": 0}
    body = {"left": 0, "right": 0, "header": 0, "other": 0, "not_named": 0}
    bands = {name: 0 for name in BANDS}
    for row in top:
        kind = row.get("type_simple") or "not_reported"
        if kind == "penalty":
            finish["penalty"] += 1
            body["not_named"] += 1
        elif kind == "free_kick":
            finish["free_kick"] += 1
            body["not_named"] += 1
        elif kind == "not_reported":
            finish["not_reported"] += 1
            body["not_named"] += 1
        else:
            finish["open_play"] += 1
            if kind in {"left", "right", "header"}:
                body[kind] += 1
            else:
                body["other"] += 1
        band = minute_band(row.get("minute"), row.get("minute_base"))
        bands[band] = bands.get(band, 0) + 1
    named = body["left"] + body["right"] + body["header"] + body["other"]
    minute_known = sum(count for name, count in bands.items() if name != "not recorded")
    return {
        "goals": len(top),
        "finish": finish,
        "body": body,
        "body_named": named,
        "body_not_named": body["not_named"],
        "minute_bands": [{"band": name, "goals": bands[name]} for name in BANDS if bands[name]],
        "minutes_known": minute_known,
        "minutes_missing": bands.get("not recorded", 0),
    }


def anatomy(built: dict) -> dict:
    return {
        "retrieved_on": RETRIEVED_ON,
        "definition": (
            "Finish and body part come from Transfermarkt’s all-goals type cell, top-level goals only. "
            "Left foot, right foot, header and other named finishes are open play. "
            "A penalty or a direct free kick is the whole type: the cell does not also name a foot, so those goals are counted in the finish and as body part not named. "
            "Other is a named finish that is not a foot or a header, such as a tap-in, a chest, a solo run or a penalty rebound. "
            "Inside or outside the box is not a column on that table. It is not estimated from the finish name. "
            "Minute bands use the minute text. 45'+ and 90'+ stay in stoppage. A minute above 90 that is not written as 90'+ is extra time. "
            "The same bands are used for both players."
        ),
        "box": {
            "recorded": False,
            "ronaldo": 0,
            "messi": 0,
            "note": "Transfermarkt’s all-goals table does not say whether the shot was inside the penalty area. No box count is published here.",
        },
        "players": {key: anatomy_player(built[key]["goals"]) for key in PLAYERS},
    }


def compare_index(matches: dict) -> dict:
    packed = {}
    seasons = {}
    for key, rows in matches.items():
        dob = PLAYERS[key]["dob"]
        packed[key] = []
        seen = []
        for row in rows:
            season = row.get("season")
            if season and season not in seen:
                seen.append(season)
            packed[key].append({
                "date": row["date"],
                "season": season,
                "age": int(age_years(dob, row["date"])),
                "category": row["category"],
                "country": bool(row["national"]),
                "venue": row["venue"] if row["venue"] in {"home", "away"} else None,
                "competition": row["competition"],
                "goals": row["goals"],
                "non_penalty": row["non_penalty"],
                "assists": row["feed_assists"],
                "minutes": row["minutes"] if isinstance(row["minutes"], int) else None,
            })
        seasons[key] = seen
    # top_matches stores venue as home/away from the feed. Goal log uses H/A.
    # Normalise to H/A so the page can say home or away.
    for key in packed:
        for row in packed[key]:
            if row["venue"] == "home":
                row["venue"] = "H"
            elif row["venue"] == "away":
                row["venue"] = "A"
    return {
        "retrieved_on": RETRIEVED_ON,
        "definition": (
            "Each row is a top-level match the player played. Goals are the goal-log rows for that match. "
            "Assists and minutes are the match feed. Home and away are the feed’s venue. "
            "Age is completed years on the day of the match. "
            "A per-90 figure uses only rows whose minutes are a number. Goals in a row with no minutes stay out of that rate."
        ),
        "categories": [
            "domestic_league",
            "domestic_cup",
            "continental",
            "international_tournament",
            "international_friendly",
        ],
        "seasons": seasons,
        "players": packed,
    }


def race_series(matches: dict) -> dict:
    by_match = {}
    for key, rows in matches.items():
        goals = []
        non_penalty = []
        assists = []
        dates = []
        g = np = a = 0
        for row in rows:
            g += row["goals"]
            np += row["non_penalty"]
            a += row["feed_assists"]
            goals.append(g)
            non_penalty.append(np)
            assists.append(a)
            dates.append(row["date"])
        by_match[key] = {"dates": dates, "goals": goals, "non_penalty": non_penalty, "assists": assists}
    return {
        "retrieved_on": RETRIEVED_ON,
        "definition": (
            "By age, the total is every top-level goal or assist before that birthday. "
            "By match, the matches are top-level appearances in date order, and the line is the cumulative total after each of them. "
            "The two careers are not the same length. The shorter line stops. "
            "Assists are the match feed and are not split into penalties."
        ),
        "age": age_series(matches, {key: PLAYERS[key]["dob"] for key in PLAYERS}),
        "by_match": by_match,
    }


def write(built: dict, feeds: dict, clubs: dict, competitions: dict) -> None:
    import json
    payload = build(built, feeds, clubs, competitions)
    # Rebuild the match lists once more for the comparison index and the race.
    # build() does not return them.
    matches = {}
    for key in PLAYERS:
        rows = top_matches(feeds[key], clubs, competitions)
        attach_ledger_goals(rows, built[key]["goals"])
        matches[key] = rows
    from match_log import write as write_match_log
    write_match_log(feeds, matches)
    extra = {
        "anatomy.json": anatomy(built),
        "compare-index.json": compare_index(matches),
        "race.json": race_series(matches),
    }
    for name, body in (
        ("road-to-1000.json", payload["road"]),
        ("head-to-head.json", payload["head_to_head"]),
        ("view-stats.json", payload["view"]),
        *extra.items(),
    ):
        (OUT / name).write_text(json.dumps(body, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    road = payload["road"]["players"]
    h2h = payload["head_to_head"]["summary"]
    view = payload["view"]["players"]
    print("road", {key: {"goals": road[key]["goals"], "remaining": road[key]["remaining"], "fixtures": road[key]["fixtures"]["upcoming_count"]} for key in road})
    print("h2h", h2h["matches"], "R", h2h["ronaldo"], "M", h2h["messi"])
    print("minutes", {key: {"known": view[key]["minutes_known"], "of": view[key]["matches"], "np": view[key]["non_penalty"]} for key in view})
    body = extra["anatomy.json"]["players"]
    print("anatomy", {key: {"named": body[key]["body_named"], "not_named": body[key]["body_not_named"], "minutes_missing": body[key]["minutes_missing"]} for key in body})
