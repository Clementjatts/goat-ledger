"""One row per senior appearance, with penalties and cards.

data/generated/matches-<player>.json comes from Transfermarkt's performance
feed, the same one behind the appearance and minute totals. The ground, manager,
shirt number and round of each match come from messivsronaldo.app and sit in
data/generated/match-details.json, one committed record per match. Two more things
the feed lacks come from messivsronaldo.app and sit in data/generated/penalty-details.json,
one committed record each: how a missed penalty was missed, and what he did in a
shoot-out. A new miss or shoot-out is looked up there on every refresh until it
is listed. If the site is down the row simply has no detail.

A record with a "source" address was entered by hand from that page, because the
two sources disagree or the site does not list it. The refresh leaves it alone.

Run on its own, this rebuilds the match logs from the feed and the committed
goal logs, without the slow match-report step.
"""

from __future__ import annotations

import json
from datetime import date

from build_dataset import (
    OUT,
    PLAYERS,
    fetch_json,
    load_clubs,
    load_competitions,
    load_feed,
    round_name,
)

DETAILS_PATH = OUT / "penalty-details.json"
GROUNDS_PATH = OUT / "match-details.json"
SITE = "https://www.messivsronaldo.app/page-data/detailed-stats"
HISTORIES = "https://www.messivsronaldo.app/page-data/match-histories"
STAGES = {
    "Group": "Group stage", "R96": "Round of 96", "R64": "Round of 64", "R32": "Round of 32", "R16": "Round of 16",
    "QF": "Quarter-final", "SF": "Semi-final", "F": "Final", "3rd Place Play-off": "Third-place match", "Play-off": "Play-off",
}
OUTCOMES = {"saved", "off-target", "woodwork", "passed"}
KICKS = {"scored", "missed", "scheduled", "subbed"}
VENUES = {"home": "H", "away": "A", "neutral": "N"}


def card_minute(card: dict | None) -> str | None:
    """"45'+4". A card with no minute in the source is an empty string."""
    if not card:
        return None
    if not card.get("minute"):
        return ""
    extra = card.get("minuteOvertime")
    return f"{card['minute']}'" + (f"+{extra}" if extra else "")


def site_minute(text: str | None) -> str | None:
    """The site writes 45+2 where the ledger writes 45'+2."""
    if not text:
        return None
    base, _, extra = text.partition("+")
    return f"{base}'" + (f"+{extra}" if extra else "")


def match_rows(feed: dict, matches: list[dict]) -> list[dict]:
    """matches is features.top_matches() with the ledger goals attached."""
    raw = {str(match["gameInformation"]["gameId"]): match for match in feed["data"]["performance"]}
    rows = []
    for match in matches:
        source = raw[match["match_id"]]
        info = source["gameInformation"]
        stats = source["statistics"]
        cards = stats["cardStatistics"]
        shots = stats["goalStatistics"]
        code = info.get("competitionGroupId")
        day = info.get("gameDay")
        rows.append({
            "match_id": match["match_id"],
            "date": match["date"],
            "team": match["team"],
            "opponent": match["opponent"],
            "venue": VENUES.get(match["venue"] or ""),
            "competition": match["competition"],
            "competition_id": match["competition_id"],
            "category": match["category"],
            "round": round_name(code, str(day) if day else None),
            # Transfermarkt adds shoot-out kicks to the score. finish_shootouts() takes them off.
            "goals_for": match["goals_for"],
            "goals_against": match["goals_against"],
            "extra_time": info.get("gameState") in {"extra_time", "penalty_shootout"},
            "shootout": info.get("gameState") == "penalty_shootout",
            "started": bool(stats["playingTimeStatistics"].get("isStarting")),
            "minutes": match["minutes"],
            "captain": bool(stats["generalStatistics"].get("isCaptain")),
            "goals": match["goals"],
            "assists": match["feed_assists"],
            "pens_taken": shots.get("penaltyShooterAttempts") or 0,
            "pens_scored": shots.get("penaltyShooterGoalsScored") or 0,
            "yellow": card_minute(cards.get("yellowCard")),
            "second_yellow": card_minute(cards.get("yellowRedCard")),
            "red": card_minute(cards.get("redCard")),
        })
    return rows


def load_details() -> dict:
    if not DETAILS_PATH.exists():
        return {"misses": [], "shootouts": []}
    body = json.loads(DETAILS_PATH.read_text(encoding="utf-8"))
    for row in body["misses"]:
        if row["outcome"] not in OUTCOMES:
            raise SystemExit(f"bad penalty miss record: {row}")
    for row in body["shootouts"]:
        if row["kick"] not in KICKS:
            raise SystemExit(f"bad shoot-out record: {row}")
    return body


def write_details(body: dict) -> None:
    def lines(rows: list[dict]) -> str:
        rows.sort(key=lambda r: (r["player"] != "ronaldo", r["date"], r["match_id"], r.get("n", 0)))
        return ",\n".join("  " + json.dumps(row, ensure_ascii=False) for row in rows)
    note = "How each missed penalty was missed and each shoot-out went, mostly from messivsronaldo.app. See scripts/match_log.py."
    DETAILS_PATH.write_text(
        f'{{"note": {json.dumps(note)}, "misses": [\n{lines(body["misses"])}\n], "shootouts": [\n{lines(body["shootouts"])}\n]}}\n',
        encoding="utf-8",
    )


def nearest(rows: list[dict], played: date, wanted) -> dict | None:
    """The match a site entry belongs to. Transfermarkt's UTC date can be a day out."""
    near = [row for row in rows if wanted(row) and abs((date.fromisoformat(row["date"]) - played).days) <= 1]
    near.sort(key=lambda row: abs((date.fromisoformat(row["date"]) - played).days))
    return near[0] if near else None


def update_details(logs: dict[str, list[dict]], get=fetch_json) -> dict:
    body = load_details()
    misses_known = {}
    for row in body["misses"]:
        key = (row["player"], row["match_id"])
        misses_known[key] = misses_known.get(key, 0) + 1
    shootouts_known = {(row["player"], row["match_id"]) for row in body["shootouts"]}
    lacking = {
        player: [row for row in rows if misses_known.get((player, row["match_id"]), 0) < row["pens_taken"] - row["pens_scored"]]
        for player, rows in logs.items()
    }
    open_shootouts = {
        player: [row for row in rows if row["shootout"] and (player, row["match_id"]) not in shootouts_known]
        for player, rows in logs.items()
    }
    changed = False
    try:
        if any(lacking.values()):
            listed = get(f"{SITE}/penalties/page-data.json", "messivsronaldo-penalties.json")["result"]["pageContext"]["misses"]
            for player, rows in lacking.items():
                fresh = {}
                for miss in listed[player.capitalize()]:
                    played = date(int(miss["year"]), int(miss["month"]), int(miss["day"]))
                    match = nearest(rows, played, lambda row: True)
                    if match:
                        fresh.setdefault(match["match_id"], (match, []))[1].append(miss)
                for match, found in fresh.values():
                    if len(found) != match["pens_taken"] - match["pens_scored"]:
                        continue
                    body["misses"] = [row for row in body["misses"] if (row["player"], row["match_id"]) != (player, match["match_id"])]
                    for n, miss in enumerate(found, start=1):
                        body["misses"].append({
                            "player": player, "match_id": match["match_id"], "n": n, "date": match["date"],
                            "minute": site_minute(miss.get("minute")), "outcome": miss["outcome"],
                        })
                    changed = True
        if any(open_shootouts.values()):
            listed = get(f"{SITE}/penalty-shootouts/page-data.json", "messivsronaldo-shootouts.json")["result"]["pageContext"]
            for player, rows in open_shootouts.items():
                for entry in listed[player]:
                    day, month = entry["date"].split("-")
                    match = nearest(rows, date(int(entry["year"]), int(month), int(day)), lambda row: True)
                    if not match:
                        continue
                    kicks = [int(part) for part in entry["penScore"].split("-")]
                    score = [int(entry["scoreTeam"]), int(entry["scoreOpponent"])]
                    if [score[0] + kicks[0], score[1] + kicks[1]] != [match["goals_for"], match["goals_against"]]:
                        # One source has mixed the kicks into the score. Look it up and add the record by hand.
                        print("shoot-out sources disagree:", player, match["match_id"], match["date"], score, kicks)
                        continue
                    body["shootouts"].append({
                        "player": player, "match_id": match["match_id"], "date": match["date"],
                        "score_for": score[0], "score_against": score[1],
                        "kicks_for": kicks[0], "kicks_against": kicks[1], "kick": entry["kick"], "taker": entry["taker"],
                    })
                    changed = True
    except Exception as error:  # a detail is never worth failing the refresh
        print("penalty details not refreshed:", error)
    if changed:
        write_details(body)
    return body


def finish_shootouts(logs: dict[str, list[dict]], details: dict) -> None:
    """Give a shoot-out match its score before the kicks, where that is known."""
    known = {(row["player"], row["match_id"]): row for row in details["shootouts"]}
    for player, rows in logs.items():
        for row in rows:
            entry = known.get((player, row["match_id"])) if row["shootout"] else None
            row["kicks_for"] = entry["kicks_for"] if entry else None
            row["kicks_against"] = entry["kicks_against"] if entry else None
            if entry:
                row["goals_for"] = entry["score_for"]
                row["goals_against"] = entry["score_against"]


def update_grounds(logs: dict[str, list[dict]], get=fetch_json) -> None:
    """Save the ground, manager, shirt and round of every match that has no record yet."""
    records = json.loads(GROUNDS_PATH.read_text(encoding="utf-8"))["matches"] if GROUNDS_PATH.exists() else []
    known = {(row["player"], row["match_id"]) for row in records}
    added = []
    for player, rows in logs.items():
        missing = [row for row in rows if (player, row["match_id"]) not in known]
        if not missing:
            continue
        try:
            page = get(f"{HISTORIES}/{player}-match-history/page-data.json", f"messivsronaldo-{player}-matches.json")
            listed = page["result"]["pageContext"]["matches"]
            dated = {}
            for entry in listed:
                day, month = entry["date"].split("-")
                dated[date(int(entry["year"]), int(month), int(day))] = entry
            # Exact dates first, over the whole career, so each entry is used once.
            pairs = {}
            for days in (0, 1):
                for row in rows:
                    if row["match_id"] in pairs:
                        continue
                    played = date.fromisoformat(row["date"])
                    near = [when for when in dated if abs((when - played).days) == days]
                    if near:
                        pairs[row["match_id"]] = dated.pop(near[0])
            for row in missing:
                entry = pairs.get(row["match_id"])
                if not entry:
                    continue
                if int(entry["goals"]) != row["goals"]:
                    print("match details do not fit:", player, row["date"], row["opponent"], entry["opponent"])
                    continue
                added.append({
                    "player": player, "match_id": row["match_id"], "date": row["date"],
                    **{field: entry.get(field) or None for field in ("stadium", "city", "country", "manager", "shirt")},
                    "stage": STAGES.get(entry.get("round") or ""),
                })
        except Exception as error:  # a detail is never worth failing the refresh
            print("match details not refreshed:", player, error)
    if added:
        records += added
        records.sort(key=lambda r: (r["player"] != "ronaldo", r["date"], r["match_id"]))
        lines = ",\n".join("  " + json.dumps(row, ensure_ascii=False) for row in records)
        note = "Ground, manager, shirt number and round per senior match, from messivsronaldo.app. See scripts/match_log.py."
        GROUNDS_PATH.write_text(f'{{"note": {json.dumps(note)}, "matches": [\n{lines}\n]}}\n', encoding="utf-8")
        print("new match details:", len(added))


def write(feeds: dict, matches: dict[str, list[dict]]) -> None:
    logs = {player: match_rows(feeds[player], rows) for player, rows in matches.items()}
    finish_shootouts(logs, update_details(logs))
    update_grounds(logs)
    for player, rows in logs.items():
        body = ",\n".join(json.dumps(row, ensure_ascii=False, separators=(",", ":")) for row in rows)
        (OUT / f"matches-{player}.json").write_text(f"[\n{body}\n]\n", encoding="utf-8")
        print(
            "matches", player, len(rows),
            "penalties", sum(row["pens_scored"] for row in rows), "of", sum(row["pens_taken"] for row in rows),
            "yellow", sum(row["yellow"] is not None for row in rows),
            "second yellow", sum(row["second_yellow"] is not None for row in rows),
            "red", sum(row["red"] is not None for row in rows),
        )


def main() -> None:
    from features import attach_ledger_goals, top_matches

    feeds = {key: load_feed(key) for key in PLAYERS}
    games = [match for feed in feeds.values() for match in feed["data"]["performance"]]
    competitions = load_competitions(sorted({match["gameInformation"]["competitionId"] for match in games}))
    clubs = load_clubs(sorted({str(match["clubsInformation"][side]["clubId"]) for match in games for side in ("club", "opponent")}))
    matches = {}
    for key in PLAYERS:
        matches[key] = top_matches(feeds[key], clubs, competitions)
        attach_ledger_goals(matches[key], json.loads((OUT / f"goals-{key}.json").read_text(encoding="utf-8")))
    write(feeds, matches)


if __name__ == "__main__":
    main()
