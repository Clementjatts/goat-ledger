"""Goalkeeper, ground, manager and shirt number for each top-level goal.

data/generated/goal-details.json holds one committed record per goal, joined on
player, match_id and the goal's place in that match, like goal-distances.json.
Every detail comes from messivsronaldo.app, which serves all goals in one file.
A goal scored since the last refresh is looked up there. If the site is down or
has not listed the goal yet, the next refresh tries again.

The source spells some goalkeepers differently for each player and names the
wrong one now and then. KEEPER_NAMES and KEEPER_FIXES put that right, both
checked against Transfermarkt's line-ups.
"""

from __future__ import annotations

import json

from goal_distance import ROOT, SHOT_MAP_URL, keyed, match_shots

DETAILS_PATH = ROOT / "data" / "generated" / "goal-details.json"
FIELDS = {
    "goalkeeper": "opponentGoalkeeper",
    "stadium": "stadium",
    "city": "city",
    "country": "country",
    "manager": "manager",
    "shirt": "shirt",
}

# The source's spelling to ours. Each pair has one Transfermarkt player id.
KEEPER_NAMES = {
    "Angel Moya": "Miguel Ángel Moya",
    "Antonio Rodríguez Martínez": "Toño",
    "Bono": "Yassine Bounou",
    "Cristian Alvarez": "Cristian Álvarez",
    "Cristian Darío Álvarez": "Cristian Álvarez",
    "David Cabeno": "David Cobeño",
    "Esteban Andrés Suárez": "Esteban",
    "Fabri": "Fabricio",
    "Idriss Kaméni": "Carlos Kameni",
    "Jaime Jimenez": "Jaime Jiménez",
    "Jaime Jiménez Merlo": "Jaime Jiménez",
    "José Manuel Reina": "Pepe Reina",
    "Juan Pablo": "Juan Pablo Colinas",
    "Kepa": "Kepa Arrizabalaga",
    "Manu Fernández Muñíz": "Manu Fernández",
    "Monir El Kajoui": "Munir El Kajoui",
    "Mshari Sanyoor": "Meshary Sanyor",
    "Munir": "Munir El Kajoui",
    "Munir Mohamedi": "Munir El Kajoui",
    "Ricardo Lopez": "Ricardo López",
    "Ricardo López Felipe": "Ricardo López",
    "Roberto": "Roberto Jiménez",
    "Roberto Fernández Alvarellos": "Roberto Fernández",
    "Roberto Jiménez Gago": "Roberto Jiménez",
    "Rubén Martinez": "Rubén Martínez",
    "Rubén Martínez Andrade": "Rubén Martínez",
    "Wilfredo Caballero": "Willy Caballero",
    "Xabi Irurerta": "Xabi Irureta",
    "Yoel Rodriguez": "Yoel Rodríguez",
    "Yoel Rodríguez Oterino": "Yoel Rodríguez",
}
# (match id, the source's name) to the goalkeeper in the line-up at
# transfermarkt.com/spielbericht/aufstellung/spielbericht/<match id>.
KEEPER_FIXES = {
    ("88443", "Martin O'Neill"): "Scott Carson",  # Villa's manager
    ("81775", "Gary Megson"): "Ali Al-Habsi",  # Bolton's manager
    ("1125451", "Roberto"): "Gustavo Munúa",
    ("4138245", "Paulo Vitor"): "Paulo Victor",
    ("4138239", "Mohammed Al-Absi"): "Mailson",
}


def right_keeper(match_id: str, name: str | None) -> str | None:
    return KEEPER_FIXES.get((match_id, name)) or KEEPER_NAMES.get(name, name)


def load_records() -> list[dict]:
    if not DETAILS_PATH.exists():
        return []
    records = json.loads(DETAILS_PATH.read_text(encoding="utf-8"))["goals"]
    for record in records:
        if any(not isinstance(record.get(field), (str, type(None))) for field in FIELDS):
            raise SystemExit(f"bad goal detail record: {record}")
    return records


def write_records(records: list[dict]) -> None:
    records.sort(key=lambda r: (r["player"] != "ronaldo", r["date"], r["match_id"], r["goal_in_match"]))
    lines = ",\n".join("  " + json.dumps(record, ensure_ascii=False) for record in records)
    note = "Goalkeeper, ground, manager and shirt number per top-level goal, from messivsronaldo.app. See scripts/goal_details.py."
    DETAILS_PATH.write_text(f'{{"note": {json.dumps(note)}, "goals": [\n{lines}\n]}}\n', encoding="utf-8")


def record_for(player: str, key: tuple[str, int], row: dict, shot: dict) -> dict:
    record = {"player": player, "match_id": key[0], "goal_in_match": key[1], "date": row["date"]}
    for field, source in FIELDS.items():
        record[field] = str(shot.get(source) or "").strip() or None
    record["goalkeeper"] = right_keeper(record["match_id"], record["goalkeeper"])
    return record


def update_details(goals_by_player: dict[str, list[dict]], fetch_json=None) -> None:
    """Look up and save the details of every goal that has none yet."""
    records = load_records()
    known = {(r["player"], r["match_id"], r["goal_in_match"]) for r in records}
    careers = {player: keyed(goals) for player, goals in goals_by_player.items()}
    missing = {
        player: {key for key, _ in career if (player, *key) not in known}
        for player, career in careers.items()
    }
    if not any(missing.values()) or not fetch_json:
        return
    added = []
    try:
        page = fetch_json(SHOT_MAP_URL, "messivsronaldo-shot-map.json")["result"]["pageContext"]
        site = {page["player"].lower(): page["goals"], page["other"].lower(): page["otherGoals"]}
        for player, career in careers.items():
            # Match against the whole career so each site goal is used once.
            shots = match_shots([row for _, row in career], site[player])
            added += [
                record_for(player, key, row, shots[index])
                for index, (key, row) in enumerate(career)
                if key in missing[player] and index in shots
            ]
    except Exception as error:  # a detail is never worth failing the refresh
        print("goal details not refreshed:", error)
    if added:
        write_records(records + added)
        print("new goal details:", len(added))
    left = sum(len(keys) for keys in missing.values()) - len(added)
    if left:
        print("goals without details:", left)
