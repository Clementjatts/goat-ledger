const ALIASES = {
  "FA Cup": ["FA Cup"],
  "Football League Cup": ["EFL Cup"],
  "FA Community Shield": ["Community Shield"],
  "UEFA Champions League": ["UEFA Champions League"],
  "Copa del Rey": ["Copa del Rey"],
  "UEFA Super Cup": ["UEFA Super Cup"],
  "FIFA Club World Cup": ["FIFA Club World Cup"],
  "Supercopa de España": ["Supercopa"],
  "Supercoppa Italiana": ["Supercoppa Italiana"],
  "Coppa Italia": ["Italy Cup", "Coppa Italia"],
  "Arab Club Champions Cup": ["Arab Club Champions Cup"],
  "Saudi Super Cup": ["Saudi Super Cup"],
  "UEFA Nations League": ["UEFA Nations League Finals"],
  "UEFA European Championship": ["UEFA Euro"],
  "FIFA World Cup": ["World Cup"],
  "Trophée des Champions": ["Trophée des Champions"],
  "Leagues Cup": ["Leagues Cup"],
  "Campeones Cup": ["Campeones Cup"],
  "Copa América": ["Copa América", "Copa América Centenario 2016"],
  "Finalissima": ["CONMEBOL-UEFA Cup of Champions"],
  "MLS Cup": ["MLS Cup", "MLS Cup Playoffs"],
};

const KIND_ORDER = { debut: 0, goal: 1, trophy: 2, ballon: 3 };

function normalise(token) {
  return String(token || "").replace(/[\u2010-\u2015\u2212]/g, "-").replace(/\s+/g, "").trim();
}

function seasonTokens(detail) {
  return String(detail || "").split(",").map((part) => part.trim()).filter(Boolean);
}

export function seasonMatches(token, goal) {
  const norm = normalise(token);
  const span = norm.match(/^(\d{4})-(\d{2})$/);
  if (span) {
    const start = span[1];
    const end = `${start.slice(0, 2)}${span[2]}`;
    const season = String(goal.season || "").replace(/\s+/g, "");
    return season === `${start}/${end.slice(2)}` || season === `${start}/${end}` || season === `${start.slice(2)}/${end.slice(2)}`;
  }
  const year = norm.match(/^(\d{4})$/);
  if (year) return String(goal.date || "").startsWith(year[1]);
  return false;
}

export function ordinal(n) {
  const mod = n % 100;
  if (mod >= 11 && mod <= 13) return `${n}th`;
  const last = n % 10;
  if (last === 1) return `${n}st`;
  if (last === 2) return `${n}nd`;
  if (last === 3) return `${n}rd`;
  return `${n}th`;
}

function topGoals(goals) {
  return goals
    .filter((goal) => goal.scope === "top_level" && goal.date)
    .sort((a, b) => a.date.localeCompare(b.date) || (a.source_order ?? 0) - (b.source_order ?? 0) || String(a.id).localeCompare(String(b.id)));
}

function goalMilestones(player, goals) {
  return topGoals(goals).flatMap((goal, index) => {
    const n = index + 1;
    if (n !== 1 && n % 100 !== 0) return [];
    return [{
      id: `${player}-goal-${n}`,
      player,
      kind: "goal",
      sort: goal.date,
      date: goal.date,
      awardYear: null,
      seasonLabel: null,
      title: n === 1 ? "First goal" : `${ordinal(n)} goal`,
      count: n,
      opponent: goal.opponent || null,
      competition: goal.competition || "",
      minute: goal.minute || null,
      finalScore: goal.final_score || null,
      note: null,
      partial: false,
    }];
  });
}

function finals(goals) {
  const rows = goals.filter((goal) => goal.scope === "top_level" && goal.final_match && goal.date);
  const byMatch = new Map();
  for (const goal of rows) {
    const key = goal.match_id || `${goal.date}|${goal.competition}`;
    const existing = byMatch.get(key);
    if (!existing || (goal.source_order ?? 0) < (existing.source_order ?? 0)) byMatch.set(key, goal);
  }
  return [...byMatch.values()];
}

function youthTeam(team) {
  return /\bu-?\d{2}\b|under[-\s]?\d{2}|olympic/i.test(team || "");
}

export function seasonLabelOf(token) {
  const norm = normalise(token);
  const span = norm.match(/^(\d{4})-(\d{2})$/);
  if (span) return `${span[1]}/${span[2]}`;
  const year = norm.match(/^(\d{4})$/);
  if (year) return year[1];
  return String(token || "").trim();
}

export function seasonSort(token) {
  const norm = normalise(token);
  const span = norm.match(/^(\d{4})-(\d{2})$/);
  if (span) {
    const end = `${span[1].slice(0, 2)}${span[2]}`;
    return `${end}-06-32`;
  }
  const year = norm.match(/^(\d{4})$/);
  if (year) return `${year[1]}-12-31`;
  return "9999-12-32";
}

function trophyMilestones(player, goals, honours) {
  const matches = finals(goals);
  const events = [];
  let senior = 0;
  let youth = 0;
  let dated = 0;
  const groups = honours?.players?.[player]?.groups || [];
  for (const group of groups) {
    if (group.kind !== "team") continue;
    const isYouth = youthTeam(group.team);
    for (const item of group.items || []) {
      const aliases = ALIASES[item.competition];
      const tokens = seasonTokens(item.detail);
      const list = tokens.length ? tokens : [""];
      for (const token of list) {
        if (isYouth) youth += 1;
        else senior += 1;
        const hits = aliases
          ? matches.filter((goal) => aliases.includes(goal.competition) && seasonMatches(token, goal))
          : [];
        hits.sort((a, b) => a.date.localeCompare(b.date));
        const goal = hits.at(-1);
        const label = seasonLabelOf(token);
        if (goal) {
          dated += 1;
          events.push({
            id: `${player}-trophy-${item.competition}-${normalise(token)}`,
            player,
            kind: "trophy",
            sort: goal.date,
            date: goal.date,
            awardYear: null,
            seasonLabel: label || null,
            title: item.competition,
            count: null,
            opponent: goal.opponent || null,
            competition: goal.competition || item.competition,
            minute: null,
            finalScore: goal.final_score || null,
            note: group.team || null,
            partial: false,
            youth: isYouth,
          });
        } else {
          events.push({
            id: `${player}-trophy-${item.competition}-${normalise(token) || "undated"}`,
            player,
            kind: "trophy",
            sort: seasonSort(token),
            date: null,
            awardYear: null,
            seasonLabel: label || null,
            title: item.competition,
            count: null,
            opponent: null,
            competition: item.competition,
            minute: null,
            finalScore: null,
            note: group.team ? `${group.team}. Season-dated, no match day in the goal log.` : "Season-dated, no match day in the goal log.",
            partial: true,
            youth: isYouth,
          });
        }
      }
    }
  }
  return { events, senior, youth, dated };
}

function ballonMilestones(events) {
  return (events || []).filter((event) => event.family === "ballon").map((event) => {
    const year = String(event.season || "").match(/\d{4}/)?.[0] || "";
    return {
      id: `${event.player}-ballon-${event.season}-${event.award}`,
      player: event.player,
      kind: "ballon",
      sort: year ? `${year}-12-32` : "9999-12-32",
      date: null,
      awardYear: year ? Number(year) : null,
      seasonLabel: null,
      title: event.award,
      count: null,
      opponent: null,
      competition: event.award,
      minute: null,
      finalScore: null,
      note: "No ceremony date in the honours line.",
      partial: true,
    };
  }).filter((event) => event.awardYear);
}

function opponentOn(date, goals, assists) {
  const goal = (goals || []).find((row) => row.scope === "top_level" && row.date === date && row.opponent);
  if (goal) return goal.opponent;
  const assist = (assists || []).find((row) => row.scope === "top_level" && row.date === date && row.opponent);
  return assist ? assist.opponent : null;
}

function debutMilestones(player, matches, goals, assists) {
  const rows = [...(matches || [])].sort((a, b) => String(a.date).localeCompare(String(b.date)));
  const club = rows.find((row) => !row.country);
  const country = rows.find((row) => row.country);
  return [
    club ? { row: club, title: "Club debut" } : null,
    country ? { row: country, title: "International debut" } : null,
  ].filter(Boolean).map(({ row, title }) => {
    const opponent = opponentOn(row.date, goals, assists);
    return {
      id: `${player}-${title}`,
      player,
      kind: "debut",
      sort: row.date,
      date: row.date,
      awardYear: null,
      seasonLabel: null,
      title,
      count: null,
      opponent,
      competition: row.competition || "",
      minute: null,
      finalScore: null,
      note: opponent ? null : "Opponent is not in the match index.",
      partial: !opponent,
    };
  });
}

export function buildMilestones({ goals, assists, honours, individual, matches }) {
  const events = [];
  const coverage = {};
  for (const player of ["ronaldo", "messi"]) {
    events.push(...goalMilestones(player, goals[player] || []));
    const trophies = trophyMilestones(player, goals[player] || [], honours);
    events.push(...trophies.events);
    coverage[player] = { senior: trophies.senior, youth: trophies.youth, dated: trophies.dated, total: trophies.events.length };
    events.push(...debutMilestones(player, matches[player] || [], goals[player] || [], assists[player] || []));
  }
  events.push(...ballonMilestones(individual?.events || []));
  events.sort((a, b) => a.sort.localeCompare(b.sort) || KIND_ORDER[a.kind] - KIND_ORDER[b.kind] || a.title.localeCompare(b.title));
  return { events, coverage };
}

export const MILESTONE_KINDS = ["goal", "trophy", "ballon", "debut"];

export function momentCounts(events) {
  const counts = { all: groupSpine(events).length };
  for (const kind of MILESTONE_KINDS) {
    counts[kind] = groupSpine(events.filter((event) => event.kind === kind)).length;
  }
  return counts;
}

export function groupSpine(events) {
  const map = new Map();
  for (const event of events) {
    if (!map.has(event.sort)) {
      map.set(event.sort, {
        sort: event.sort,
        date: event.date,
        awardYear: event.awardYear,
        seasonLabel: event.seasonLabel || null,
        ronaldo: [],
        messi: [],
      });
    }
    const row = map.get(event.sort);
    if (event.date) row.date = event.date;
    if (event.seasonLabel) row.seasonLabel = event.seasonLabel;
    if (event.awardYear) row.awardYear = event.awardYear;
    row[event.player].push(event);
  }
  return [...map.values()].sort((a, b) => a.sort.localeCompare(b.sort));
}
