/** Shareable ledger filters. Defaults are omitted from the query string. */

export const LEDGER_QUERY_KEYS = [
  "competition",
  "season",
  "team",
  "club",
  "opponent",
  "venue",
  "type",
  "minute",
  "distance",
  "zone",
  "sort",
  "q",
  "scope",
  "assistedBy",
  "scorer",
  "side",
];

export function emptyLedgerQuery() {
  return {
    competition: "",
    season: "",
    team: "",
    opponent: "",
    venue: "",
    type: "",
    minuteFrom: null,
    minuteTo: null,
    distanceFrom: null,
    distanceTo: null,
    zone: "",
    sort: "",
    q: "",
    scope: "top_level",
    assistedBy: "",
    scorer: "",
    side: "",
  };
}

export function fold(value) {
  return (value || "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase();
}

/** Stoppage is added on, so 90'+5 is minute 95 and a 1–90 filter leaves it out. */
export function minuteValue(text) {
  if (!text) return null;
  const match = String(text).match(/(\d+)\s*'?\s*(?:\+\s*'?\s*(\d+))?/);
  if (!match) return null;
  return Number(match[1]) + (match[2] ? Number(match[2]) : 0);
}

/** The six-yard box runs from y=30 to y=50 on a pitch 80 yards wide. y=0 is on the left as the scorer faces goal. */
export const CENTRE_ZONE = { from: 30, to: 50 };

/** Which side of the goal a shot came from. Penalties have no side: they are always taken from the spot. */
export function shotZone(row) {
  if (row.shot_y == null || row.type_simple === "penalty") return "";
  if (row.shot_y < CENTRE_ZONE.from) return "left";
  return row.shot_y > CENTRE_ZONE.to ? "right" : "centre";
}

/** Orders rows by shot distance. Rows without one go last either way, and ties keep date order. */
export function sortLedgerRows(rows, sort) {
  if (sort !== "longest" && sort !== "shortest") return rows;
  const sign = sort === "longest" ? -1 : 1;
  return [...rows].sort((a, b) => {
    if (a.distance_m == null || b.distance_m == null) return Number(a.distance_m == null) - Number(b.distance_m == null);
    return sign * (a.distance_m - b.distance_m);
  });
}

/** Reads a "from-to" range, either end optional. */
export function parseMinuteParam(value) {
  if (!value || !String(value).includes("-")) return { from: null, to: null };
  const [rawFrom, rawTo] = String(value).split("-", 2);
  const from = rawFrom.trim() === "" ? null : Number(rawFrom);
  const to = rawTo.trim() === "" ? null : Number(rawTo);
  let minuteFrom = Number.isFinite(from) ? from : null;
  let minuteTo = Number.isFinite(to) ? to : null;
  if (minuteFrom != null && minuteTo != null && minuteFrom > minuteTo) {
    const swap = minuteFrom;
    minuteFrom = minuteTo;
    minuteTo = swap;
  }
  return { from: minuteFrom, to: minuteTo };
}

function clean(value) {
  const text = (value || "").trim();
  return text === "all" ? "" : text;
}

export function parseLedgerQuery(search) {
  const params = new URLSearchParams(String(search || "").replace(/^\?/, ""));
  const minute = parseMinuteParam(params.get("minute"));
  const distance = parseMinuteParam(params.get("distance"));
  const zone = (params.get("zone") || "").trim().toLowerCase();
  const sort = (params.get("sort") || "").trim().toLowerCase();
  const venueRaw = (params.get("venue") || "").trim().toLowerCase();
  const venue = venueRaw === "home" || venueRaw === "h" ? "home" : venueRaw === "away" || venueRaw === "a" ? "away" : "";
  const sideRaw = (params.get("side") || "").trim().toLowerCase();
  const query = emptyLedgerQuery();
  query.competition = clean(params.get("competition"));
  query.season = clean(params.get("season"));
  query.team = clean(params.get("team") || params.get("club"));
  query.opponent = clean(params.get("opponent"));
  query.venue = venue;
  query.type = clean(params.get("type"));
  query.minuteFrom = minute.from;
  query.minuteTo = minute.to;
  query.distanceFrom = distance.from;
  query.distanceTo = distance.to;
  query.zone = zone === "center" ? "centre" : ["left", "centre", "right"].includes(zone) ? zone : "";
  query.sort = sort === "longest" || sort === "shortest" ? sort : "";
  query.q = (params.get("q") || "").trim();
  query.scope = params.get("scope") === "all" ? "all" : "top_level";
  query.assistedBy = clean(params.get("assistedBy"));
  query.scorer = clean(params.get("scorer"));
  query.side = sideRaw === "country" || sideRaw === "club" ? sideRaw : "";
  return query;
}

export function serializeLedgerQuery(query) {
  const params = new URLSearchParams();
  const set = (key, value) => {
    if (value) params.set(key, value);
  };
  set("competition", query.competition);
  set("season", query.season);
  set("team", query.team);
  set("opponent", query.opponent);
  set("venue", query.venue);
  set("type", query.type);
  if (query.minuteFrom != null || query.minuteTo != null) {
    params.set("minute", `${query.minuteFrom ?? ""}-${query.minuteTo ?? ""}`);
  }
  if (query.distanceFrom != null || query.distanceTo != null) {
    params.set("distance", `${query.distanceFrom ?? ""}-${query.distanceTo ?? ""}`);
  }
  set("zone", query.zone);
  set("sort", query.sort);
  set("q", query.q);
  if (query.scope === "all") params.set("scope", "all");
  set("assistedBy", query.assistedBy);
  set("scorer", query.scorer);
  set("side", query.side);
  const text = params.toString();
  return text ? `?${text}` : "";
}

/** Writes filter keys onto an existing query string and drops page. Unknown keys stay. */
export function applyLedgerQuery(currentSearch, query) {
  const params = new URLSearchParams(String(currentSearch || "").replace(/^\?/, ""));
  for (const key of LEDGER_QUERY_KEYS) params.delete(key);
  params.delete("page");
  const next = new URLSearchParams(serializeLedgerQuery(query).replace(/^\?/, ""));
  for (const [key, value] of next) params.set(key, value);
  const text = params.toString();
  return text ? `?${text}` : "";
}

export function hasLedgerFilters(query) {
  return Boolean(
    query.competition
    || query.season
    || query.team
    || query.opponent
    || query.venue
    || query.type
    || query.minuteFrom != null
    || query.minuteTo != null
    || query.distanceFrom != null
    || query.distanceTo != null
    || query.zone
    || query.q
    || query.assistedBy
    || query.scorer
    || query.side,
  );
}

export function ledgerQueryActive(query) {
  return hasLedgerFilters(query) || query.scope === "all";
}

export function filterLedgerRows(rows, query, options = {}) {
  const country = options.country || "";
  const basis = options.basis || "all";
  const kind = options.kind || "goal";
  const needle = fold((query.q || "").trim());
  return rows.filter((row) => {
    if ((query.scope || "top_level") === "top_level" && row.scope !== "top_level") return false;
    if (query.team && row.team !== query.team) return false;
    if (query.side === "country" && row.team !== country) return false;
    if (query.side === "club" && country && row.team === country) return false;
    if (query.competition && row.competition !== query.competition) return false;
    if (query.season && (row.season || "") !== query.season) return false;
    if (query.opponent && fold(row.opponent) !== fold(query.opponent)) return false;
    if (query.venue === "home" && row.venue !== "H") return false;
    if (query.venue === "away" && row.venue !== "A") return false;
    if (kind === "goal" && basis === "np" && row.type_simple === "penalty") return false;
    if (kind === "goal" && query.type && row.type_simple !== query.type) return false;
    if (kind === "goal" && (query.minuteFrom != null || query.minuteTo != null)) {
      const minute = minuteValue(row.minute);
      if (minute == null) return false;
      if (query.minuteFrom != null && minute < query.minuteFrom) return false;
      if (query.minuteTo != null && minute > query.minuteTo) return false;
    }
    if (kind === "goal" && query.zone && shotZone(row) !== query.zone) return false;
    if (kind === "goal" && (query.distanceFrom != null || query.distanceTo != null)) {
      if (row.distance_m == null) return false;
      if (query.distanceFrom != null && row.distance_m < query.distanceFrom) return false;
      if (query.distanceTo != null && row.distance_m > query.distanceTo) return false;
    }
    if (query.assistedBy && fold(row.assisted_by) !== fold(query.assistedBy)) return false;
    if (query.scorer && fold(row.scorer) !== fold(query.scorer)) return false;
    if (!needle) return true;
    return fold(`${row.opponent || ""} ${row.competition || ""}`).includes(needle);
  });
}
