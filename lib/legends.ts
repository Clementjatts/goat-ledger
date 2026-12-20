// The all-time greats in the Legends comparison. Messi and Ronaldo are built
// from this ledger's own logs (see lib/legends-ledger.ts); every other legend
// is typed here by hand from the sources listed on each record.
//
// A figure is one of four kinds:
//   verified       a published figure from the sources below
//   partial        a published figure that is known to be incomplete or disputed
//   not_recorded   nobody kept the number for that era, so it is left blank, never zero
//   not_applicable the award or competition did not exist in the player's career
//
// LEGENDS_CHECKED_ON is the day the hand-typed figures were last checked.

export const LEGENDS_CHECKED_ON = "2026-12-20";

export type Status = "verified" | "partial" | "not_recorded" | "not_applicable";

// gap is the short chip text shown in place of a missing value.
export type Cell = { value: number | null; status: Status; note?: string; label?: string; gap?: string };

export type StatKey =
  | "official_apps" | "official_goals" | "club_goals" | "intl_caps" | "intl_goals" | "assists" | "penalty_goals"
  | "wc_tournaments" | "wc_apps" | "wc_goals" | "wc_assists" | "wc_titles" | "wc_best_player"
  | "continental_goals" | "continental_final_goals"
  | "league_titles" | "continental_titles" | "intl_titles" | "ballon_dor" | "world_player" | "top_scorer_titles"
  | "best_season" | "best_three_seasons" | "seasons_30" | "career_span" | "seasons_20";

export type StatGroup = "output" | "big_games" | "honours" | "peak" | "longevity";

export type StatDef = {
  key: StatKey | "goals_per_game" | "intl_goals_per_game";
  group: StatGroup;
  label: string;
  hint: string;
  // Rates are worked out from two counts, never typed.
  rate?: [StatKey, StatKey];
};

export const GROUPS: { id: StatGroup; label: string; lede: string }[] = [
  { id: "output", label: "Output", lede: "Official senior matches only. Club friendlies and tour games are left out for everyone." },
  { id: "big_games", label: "Big stage", lede: "World Cups and the top continental club cups, where the best play the best." },
  { id: "honours", label: "Trophies and awards", lede: "Major team titles and the individual awards that existed in each player's time." },
  { id: "peak", label: "Peak", lede: "How high the best years went. Club goals in official matches, by season." },
  { id: "longevity", label: "Longevity", lede: "How long the player stayed at the top." },
];

export const STATS: StatDef[] = [
  { key: "official_goals", group: "output", label: "Official goals", hint: "Club and national team, official matches" },
  { key: "official_apps", group: "output", label: "Official appearances", hint: "Club and national team" },
  { key: "goals_per_game", group: "output", label: "Goals per game", hint: "Official goals divided by appearances", rate: ["official_goals", "official_apps"] },
  { key: "club_goals", group: "output", label: "Club goals", hint: "League, cups, continental and other official club matches" },
  { key: "intl_goals", group: "output", label: "International goals", hint: "Senior national team, friendlies included" },
  { key: "intl_caps", group: "output", label: "International caps", hint: "Senior national team" },
  { key: "intl_goals_per_game", group: "output", label: "International goals per cap", hint: "International goals divided by caps", rate: ["intl_goals", "intl_caps"] },
  { key: "assists", group: "output", label: "Assists", hint: "Only counted reliably from the 1990s on" },
  { key: "penalty_goals", group: "output", label: "Penalty goals", hint: "Rarely recorded before the 2000s" },
  { key: "wc_tournaments", group: "big_games", label: "World Cups played", hint: "Tournaments with at least one appearance" },
  { key: "wc_apps", group: "big_games", label: "World Cup matches", hint: "Finals tournaments only" },
  { key: "wc_goals", group: "big_games", label: "World Cup goals", hint: "Finals tournaments only" },
  { key: "wc_assists", group: "big_games", label: "World Cup assists", hint: "Patchy before 1966" },
  { key: "wc_titles", group: "big_games", label: "World Cups won", hint: "As a player who appeared or was in the squad" },
  { key: "wc_best_player", group: "big_games", label: "World Cup best player", hint: "Golden Ball from 1982; earlier winners named by FIFA later" },
  { key: "continental_goals", group: "big_games", label: "Continental club goals", hint: "European Cup, Champions League, UEFA cups, Libertadores and the Asian and North American equivalents" },
  { key: "continental_final_goals", group: "big_games", label: "Goals in continental cup finals", hint: "European Cup, Champions League or Libertadores finals" },
  { key: "league_titles", group: "honours", label: "League titles", hint: "National top-flight titles" },
  { key: "continental_titles", group: "honours", label: "Continental club titles", hint: "European Cup, Champions League or Libertadores" },
  { key: "intl_titles", group: "honours", label: "Major international titles", hint: "World Cup, continental championship, and Olympic gold while it was a senior event" },
  { key: "ballon_dor", group: "honours", label: "Ballon d'Or", hint: "Won at the time. Open to non-Europeans only from 1995" },
  { key: "world_player", group: "honours", label: "FIFA world player award", hint: "FIFA World Player, FIFA Ballon d'Or and The Best. First given in 1991" },
  { key: "top_scorer_titles", group: "honours", label: "League top-scorer titles", hint: "National top flight" },
  { key: "best_season", group: "peak", label: "Best club season", hint: "Most club goals in one season" },
  { key: "best_three_seasons", group: "peak", label: "Best three seasons", hint: "Most club goals in three seasons in a row" },
  { key: "seasons_30", group: "peak", label: "30-goal club seasons", hint: "Seasons with 30 or more club goals" },
  { key: "seasons_20", group: "longevity", label: "20-goal club seasons", hint: "Seasons with 20 or more club goals" },
  { key: "career_span", group: "longevity", label: "Senior career, years", hint: "First senior season to last, counted inclusively" },
];

export type LegendSource = { id: string; label: string; url: string };

export type LegendSpell = { club: string; from: number; to: number | null; apps: number | null; goals: number | null; note?: string };

export type Legend = {
  id: string;
  name: string;
  short: string;
  country: string;
  era: string;
  fullName: string;
  born: string;
  died?: string;
  birthplace: string;
  position: string;
  clubs: LegendSpell[];
  nations: LegendSpell[];
  stats: Record<StatKey, Cell>;
  notes: string[];
  sources: LegendSource[];
};

const v = (value: number, note?: string): Cell => ({ value, status: "verified", ...(note ? { note } : {}) });
const p = (value: number, note: string): Cell => ({ value, status: "partial", note });
const nr = (note = "Not recorded for this era"): Cell => ({ value: null, status: "not_recorded", note });
const na = (note: string, gap = "Did not exist"): Cell => ({ value: null, status: "not_applicable", note, gap });
const season = (value: number, label: string): Cell => ({ value, status: "verified", label });

const BALLON_BEFORE_1995 = "Ballon d'Or was open only to Europeans until 1995";
const WORLD_PLAYER_BEFORE_1991 = "First given in 1991, after this player's career";
const NO_ASSISTS = "Assists were not recorded for this era";
const NO_PENALTIES = "Penalty goals are not split out in published records for this era";

const wiki = (title: string, label: string): LegendSource => ({ id: "wiki", label: `Wikipedia: ${label}, career statistics and honours`, url: `https://en.wikipedia.org/wiki/${title}` });
const WC_LIST: LegendSource = { id: "wc", label: "Wikipedia: List of FIFA World Cup top goalscorers (cites FIFA)", url: "https://en.wikipedia.org/wiki/List_of_FIFA_World_Cup_top_goalscorers" };

export const LEGENDS: Legend[] = [
  {
    id: "pele", name: "Pelé", short: "Pelé", country: "Brazil", era: "1956–1977",
    fullName: "Edson Arantes do Nascimento", born: "1940-10-23", died: "2022-12-29",
    birthplace: "Três Corações, Minas Gerais, Brazil", position: "Forward",
    clubs: [
      { club: "Santos", from: 1956, to: 1974, apps: 636, goals: 618, note: "Official matches, partly rebuilt from match lists. Santos counts 643." },
      { club: "New York Cosmos", from: 1975, to: 1977, apps: 64, goals: 37, note: "NASL league and playoffs" },
    ],
    nations: [{ club: "Brazil", from: 1957, to: 1971, apps: 92, goals: 77 }],
    stats: {
      official_apps: p(840, "RSSSF count. The 1,281 figure FIFA quotes includes friendlies and tour games."),
      official_goals: p(775, "RSSSF count of official matches. Sources range from 757 to 775."),
      club_goals: p(698, "Official total less international goals"),
      intl_caps: v(92), intl_goals: v(77),
      assists: nr(NO_ASSISTS), penalty_goals: nr(NO_PENALTIES),
      wc_tournaments: v(4), wc_apps: v(14), wc_goals: v(12),
      wc_assists: p(10, "Credited by later match reviews; not an official FIFA count"),
      wc_titles: v(3, "1958, 1962, 1970"), wc_best_player: v(1, "1970, named retrospectively"),
      continental_goals: p(17, "Copa Libertadores and Intercontinental Cup"),
      continental_final_goals: nr("Goals in the 1962 and 1963 Libertadores finals are not reliably split out"),
      league_titles: v(7, "Six Brazilian national titles and the 1977 NASL. Ten Paulista state titles are not counted."),
      continental_titles: v(2, "Copa Libertadores 1962, 1963"),
      intl_titles: v(3, "World Cups 1958, 1962, 1970"),
      ballon_dor: na(`${BALLON_BEFORE_1995}. France Football later named him the winner for 7 years.`, "Not eligible"),
      world_player: na(WORLD_PLAYER_BEFORE_1991),
      top_scorer_titles: v(3, "Brazilian national top scorer 1961, 1963, 1964. Also top scorer of the Paulista 11 times."),
      best_season: season(66, "1958"), best_three_seasons: season(161, "1961 to 1963"), seasons_30: v(12), seasons_20: v(13),
      career_span: v(22),
    },
    notes: ["Brazil had no single national league until 1971. Santos's league football was the São Paulo state championship plus national cups, now recognized as national titles."],
    sources: [wiki("Pel%C3%A9", "Pelé"), WC_LIST],
  },
  {
    id: "maradona", name: "Diego Maradona", short: "Maradona", country: "Argentina", era: "1976–1997",
    fullName: "Diego Armando Maradona", born: "1960-10-30", died: "2020-11-25",
    birthplace: "Lanús, Buenos Aires, Argentina", position: "Attacking midfielder",
    clubs: [
      { club: "Argentinos Juniors", from: 1976, to: 1981, apps: 166, goals: 116 },
      { club: "Boca Juniors", from: 1981, to: 1982, apps: 40, goals: 28 },
      { club: "Barcelona", from: 1982, to: 1984, apps: 58, goals: 38 },
      { club: "Napoli", from: 1984, to: 1991, apps: 259, goals: 115 },
      { club: "Sevilla", from: 1992, to: 1993, apps: 30, goals: 7 },
      { club: "Newell's Old Boys", from: 1993, to: 1994, apps: 5, goals: 0 },
      { club: "Boca Juniors", from: 1995, to: 1997, apps: 31, goals: 7 },
    ],
    nations: [{ club: "Argentina", from: 1977, to: 1994, apps: 91, goals: 34 }],
    stats: {
      official_apps: v(680), official_goals: v(345), club_goals: v(311), intl_caps: v(91), intl_goals: v(34),
      assists: nr(NO_ASSISTS), penalty_goals: nr(NO_PENALTIES),
      wc_tournaments: v(4), wc_apps: v(21), wc_goals: v(8),
      wc_assists: nr("Five in 1986 alone, but no full count across four tournaments"),
      wc_titles: v(1, "1986"), wc_best_player: v(1, "1986"),
      continental_goals: v(13),
      continental_final_goals: v(0, "Never reached a European Cup or Libertadores final"),
      league_titles: v(3, "1981 Metropolitano, Serie A 1987 and 1990"),
      continental_titles: v(0, "Won the 1989 UEFA Cup, the second-tier European cup"),
      intl_titles: v(1, "World Cup 1986"),
      ballon_dor: na(`${BALLON_BEFORE_1995}. Given an honorary award in 1995; France Football later named him the winner for 1986 and 1990.`, "Not eligible"),
      world_player: na(WORLD_PLAYER_BEFORE_1991),
      top_scorer_titles: v(6, "Five Argentine titles (1978 to 1980) and Serie A 1987–88"),
      best_season: season(43, "1980"), best_three_seasons: season(97, "1979 to 1981"), seasons_30: v(1), seasons_20: v(6),
      career_span: v(22),
    },
    notes: ["Argentina ran two league championships a year in this period (Metropolitano and Nacional). Seasons here are calendar years."],
    sources: [wiki("Diego_Maradona", "Diego Maradona"), WC_LIST],
  },
  {
    id: "cruyff", name: "Johan Cruyff", short: "Cruyff", country: "Netherlands", era: "1964–1984",
    fullName: "Hendrik Johannes Cruijff", born: "1947-04-25", died: "2016-03-24",
    birthplace: "Amsterdam, Netherlands", position: "Forward",
    clubs: [
      { club: "Ajax", from: 1964, to: 1973, apps: 329, goals: 257 },
      { club: "Barcelona", from: 1973, to: 1978, apps: 227, goals: 85 },
      { club: "Los Angeles Aztecs", from: 1979, to: 1979, apps: 26, goals: 15 },
      { club: "Washington Diplomats", from: 1980, to: 1981, apps: 31, goals: 12 },
      { club: "Levante", from: 1981, to: 1981, apps: 10, goals: 2 },
      { club: "Ajax", from: 1981, to: 1983, apps: 46, goals: 16 },
      { club: "Feyenoord", from: 1983, to: 1984, apps: 44, goals: 13 },
    ],
    nations: [{ club: "Netherlands", from: 1966, to: 1977, apps: 48, goals: 33 }],
    stats: {
      official_apps: v(761), official_goals: v(433), club_goals: v(400), intl_caps: v(48), intl_goals: v(33),
      assists: nr(NO_ASSISTS), penalty_goals: nr(NO_PENALTIES),
      wc_tournaments: v(1), wc_apps: v(7), wc_goals: v(3), wc_assists: nr(),
      wc_titles: v(0, "Runner-up 1974"), wc_best_player: v(1, "1974, named retrospectively"),
      continental_goals: v(36), continental_final_goals: v(2, "Both goals in the 1972 European Cup final"),
      league_titles: v(10, "Nine Eredivisie titles and La Liga 1973–74"),
      continental_titles: v(3, "European Cup 1971, 1972, 1973"),
      intl_titles: v(0, "Euro 1976 third place"),
      ballon_dor: v(3, "1971, 1973, 1974"), world_player: na(WORLD_PLAYER_BEFORE_1991),
      top_scorer_titles: v(2, "Eredivisie 1966–67, 1971–72"),
      best_season: season(41, "1966–67"), best_three_seasons: season(109, "1966–67 to 1968–69"), seasons_30: v(5), seasons_20: v(10),
      career_span: v(21),
    },
    notes: [],
    sources: [wiki("Johan_Cruyff", "Johan Cruyff")],
  },
  {
    id: "di-stefano", name: "Alfredo Di Stéfano", short: "Di Stéfano", country: "Argentina and Spain", era: "1945–1966",
    fullName: "Alfredo Stéfano Di Stéfano Laulhé", born: "1926-07-04", died: "2014-07-07",
    birthplace: "Buenos Aires, Argentina", position: "Forward",
    clubs: [
      { club: "River Plate", from: 1945, to: 1949, apps: 75, goals: 55 },
      { club: "Huracán (loan)", from: 1946, to: 1946, apps: 27, goals: 10 },
      { club: "Millonarios", from: 1949, to: 1953, apps: 111, goals: 93 },
      { club: "Real Madrid", from: 1953, to: 1964, apps: 396, goals: 308 },
      { club: "Espanyol", from: 1964, to: 1966, apps: 60, goals: 14 },
    ],
    nations: [
      { club: "Argentina", from: 1947, to: 1947, apps: 6, goals: 6 },
      { club: "Spain", from: 1957, to: 1961, apps: 31, goals: 23 },
    ],
    stats: {
      official_apps: v(706), official_goals: v(509), club_goals: v(480),
      intl_caps: v(37, "Argentina 6, Spain 31. Four games for Colombia were not FIFA-recognized."),
      intl_goals: v(29, "Argentina 6, Spain 23"),
      assists: nr(NO_ASSISTS), penalty_goals: nr(NO_PENALTIES),
      wc_tournaments: v(0, "Never played at a World Cup; injured in 1962"), wc_apps: v(0), wc_goals: v(0), wc_assists: v(0),
      wc_titles: v(0), wc_best_player: v(0),
      continental_goals: v(57, "Includes the Latin Cup and the 1948 South American club championship. 49 in the European Cup alone."),
      continental_final_goals: v(7, "Scored in five straight European Cup finals"),
      league_titles: v(13, "Argentina 2, Colombia 3, La Liga 8"),
      continental_titles: v(5, "European Cup 1956 to 1960"),
      intl_titles: v(1, "South American Championship 1947"),
      ballon_dor: v(2, "1957, 1959"), world_player: na(WORLD_PLAYER_BEFORE_1991),
      top_scorer_titles: v(8, "Argentina 1, Colombia 2, Pichichi 5"),
      best_season: season(43, "1956–57"), best_three_seasons: season(113, "1956–57 to 1958–59"), seasons_30: v(5), seasons_20: v(15),
      career_span: v(22),
    },
    notes: ["The only player given the Super Ballon d'Or (1989)."],
    sources: [wiki("Alfredo_Di_St%C3%A9fano", "Alfredo Di Stéfano")],
  },
  {
    id: "puskas", name: "Ferenc Puskás", short: "Puskás", country: "Hungary and Spain", era: "1943–1966",
    fullName: "Ferenc Puskás", born: "1927-04-01", died: "2006-11-17",
    birthplace: "Budapest, Hungary", position: "Forward",
    clubs: [
      { club: "Budapest Honvéd", from: 1943, to: 1956, apps: 397, goals: 428 },
      { club: "Real Madrid", from: 1958, to: 1966, apps: 262, goals: 242 },
    ],
    nations: [
      { club: "Hungary", from: 1945, to: 1956, apps: 85, goals: 84 },
      { club: "Spain", from: 1961, to: 1962, apps: 4, goals: 0 },
    ],
    stats: {
      official_apps: v(748), official_goals: v(754), club_goals: v(670),
      intl_caps: v(89, "Hungary 85, Spain 4"), intl_goals: v(84, "All for Hungary"),
      assists: nr(NO_ASSISTS), penalty_goals: nr(NO_PENALTIES),
      wc_tournaments: v(2, "1954 with Hungary, 1962 with Spain"), wc_apps: v(6), wc_goals: v(4), wc_assists: nr(),
      wc_titles: v(0, "Runner-up 1954"), wc_best_player: v(1, "1954, named retrospectively"),
      continental_goals: v(39), continental_final_goals: v(7, "Four in 1960, three in 1962"),
      league_titles: v(10, "Hungary 5, La Liga 5"),
      continental_titles: v(3, "European Cup 1959, 1960, 1966"),
      intl_titles: v(1, "Olympic gold 1952. Also won the 1948–53 Central European International Cup."),
      ballon_dor: v(0, "Runner-up 1960"), world_player: na(WORLD_PLAYER_BEFORE_1991),
      top_scorer_titles: v(8, "Hungary 4, Pichichi 4"),
      best_season: season(50, "1947–48"), best_three_seasons: season(131, "1959–60 to 1961–62"), seasons_30: v(11), seasons_20: v(17),
      career_span: v(24),
    },
    notes: ["Missed almost two years (1956 to 1958) after leaving Hungary, then joined Real Madrid at 31."],
    sources: [wiki("Ferenc_Pusk%C3%A1s", "Ferenc Puskás")],
  },
  {
    id: "eusebio", name: "Eusébio", short: "Eusébio", country: "Portugal", era: "1957–1980",
    fullName: "Eusébio da Silva Ferreira", born: "1942-01-25", died: "2014-01-05",
    birthplace: "Lourenço Marques (now Maputo), Mozambique", position: "Striker",
    clubs: [
      { club: "Sporting de Lourenço Marques", from: 1957, to: 1960, apps: 42, goals: 77 },
      { club: "Benfica", from: 1961, to: 1975, apps: 440, goals: 473 },
      { club: "North America, Mexico and Portugal", from: 1975, to: 1980, apps: 95, goals: 32, note: "Eight short spells at the end of his career" },
    ],
    nations: [{ club: "Portugal", from: 1961, to: 1973, apps: 64, goals: 41 }],
    stats: {
      official_apps: v(641), official_goals: v(623), club_goals: v(582), intl_caps: v(64), intl_goals: v(41),
      assists: nr(NO_ASSISTS), penalty_goals: nr(NO_PENALTIES),
      wc_tournaments: v(1), wc_apps: v(6), wc_goals: v(9, "Top scorer at the 1966 World Cup"), wc_assists: nr(),
      wc_titles: v(0, "Third place 1966"), wc_best_player: v(0),
      continental_goals: v(57), continental_final_goals: v(2, "1962 European Cup final"),
      league_titles: v(11, "Primeira Liga"),
      continental_titles: v(1, "European Cup 1962"),
      intl_titles: v(0),
      ballon_dor: v(1, "1965"), world_player: na(WORLD_PLAYER_BEFORE_1991),
      top_scorer_titles: v(7, "Portuguese top scorer (Bola de Prata). Also the first European Golden Shoe, 1968."),
      best_season: season(50, "1967–68"), best_three_seasons: season(132, "1962–63 to 1964–65"), seasons_30: v(9), seasons_20: v(14),
      career_span: v(24),
    },
    notes: [],
    sources: [wiki("Eus%C3%A9bio", "Eusébio"), WC_LIST],
  },
  {
    id: "beckenbauer", name: "Franz Beckenbauer", short: "Beckenbauer", country: "West Germany", era: "1964–1983",
    fullName: "Franz Anton Beckenbauer", born: "1945-09-11", died: "2024-01-07",
    birthplace: "Munich, Germany", position: "Defender (sweeper)",
    clubs: [
      { club: "Bayern Munich", from: 1964, to: 1977, apps: 584, goals: 75 },
      { club: "New York Cosmos", from: 1977, to: 1980, apps: 105, goals: 21 },
      { club: "Hamburger SV", from: 1980, to: 1982, apps: 38, goals: 0 },
      { club: "New York Cosmos", from: 1983, to: 1983, apps: 27, goals: 2 },
    ],
    nations: [{ club: "West Germany", from: 1965, to: 1977, apps: 103, goals: 14 }],
    stats: {
      official_apps: v(857), official_goals: v(112), club_goals: v(98), intl_caps: v(103), intl_goals: v(14),
      assists: nr(NO_ASSISTS), penalty_goals: nr(NO_PENALTIES),
      wc_tournaments: v(3), wc_apps: v(18), wc_goals: v(5), wc_assists: nr(),
      wc_titles: v(1, "1974"), wc_best_player: v(0),
      continental_goals: v(6), continental_final_goals: v(0),
      league_titles: v(8, "Bundesliga 5, NASL 3"),
      continental_titles: v(3, "European Cup 1974, 1975, 1976"),
      intl_titles: v(2, "Euro 1972, World Cup 1974"),
      ballon_dor: v(2, "1972, 1976"), world_player: na(WORLD_PLAYER_BEFORE_1991),
      top_scorer_titles: v(0),
      best_season: season(18, "1964–65"), best_three_seasons: season(25, "1963–64 to 1965–66"), seasons_30: v(0), seasons_20: v(0),
      career_span: v(20),
    },
    notes: ["A defender. Scoring rows undersell him by design; his case rests on trophies, awards and big games."],
    sources: [wiki("Franz_Beckenbauer", "Franz Beckenbauer"), WC_LIST],
  },
  {
    id: "platini", name: "Michel Platini", short: "Platini", country: "France", era: "1972–1987",
    fullName: "Michel François Platini", born: "1955-06-21",
    birthplace: "Jœuf, France", position: "Attacking midfielder",
    clubs: [
      { club: "Nancy", from: 1972, to: 1979, apps: 213, goals: 127 },
      { club: "Saint-Étienne", from: 1979, to: 1982, apps: 145, goals: 82 },
      { club: "Juventus", from: 1982, to: 1987, apps: 224, goals: 104 },
    ],
    nations: [{ club: "France", from: 1976, to: 1987, apps: 72, goals: 41 }],
    stats: {
      official_apps: v(654), official_goals: v(354), club_goals: v(313), intl_caps: v(72), intl_goals: v(41),
      assists: nr(NO_ASSISTS), penalty_goals: nr(NO_PENALTIES),
      wc_tournaments: v(3), wc_apps: v(14), wc_goals: v(5), wc_assists: nr(),
      wc_titles: v(0, "Semi-finals 1982 and 1986"), wc_best_player: v(0),
      continental_goals: v(28), continental_final_goals: v(1, "Penalty in the 1985 European Cup final"),
      league_titles: v(3, "Division 1 1981, Serie A 1984 and 1986"),
      continental_titles: v(1, "European Cup 1985"),
      intl_titles: v(1, "Euro 1984, scoring 9 goals in 5 games"),
      ballon_dor: v(3, "1983, 1984, 1985"), world_player: na(WORLD_PLAYER_BEFORE_1991),
      top_scorer_titles: v(3, "Serie A 1982–83 to 1984–85"),
      best_season: season(30, "1974–75"), best_three_seasons: season(84, "1980–81 to 1982–83"), seasons_30: v(1), seasons_20: v(10),
      career_span: v(16),
    },
    notes: [],
    sources: [wiki("Michel_Platini", "Michel Platini"), WC_LIST],
  },
  {
    id: "zidane", name: "Zinedine Zidane", short: "Zidane", country: "France", era: "1988–2006",
    fullName: "Zinedine Yazid Zidane", born: "1972-06-23",
    birthplace: "Marseille, France", position: "Attacking midfielder",
    clubs: [
      { club: "Cannes", from: 1988, to: 1992, apps: 71, goals: 6 },
      { club: "Bordeaux", from: 1992, to: 1996, apps: 179, goals: 39 },
      { club: "Juventus", from: 1996, to: 2001, apps: 214, goals: 31 },
      { club: "Real Madrid", from: 2001, to: 2006, apps: 230, goals: 49 },
    ],
    nations: [{ club: "France", from: 1994, to: 2006, apps: 108, goals: 31 }],
    stats: {
      official_apps: v(803), official_goals: v(156), club_goals: v(125), intl_caps: v(108), intl_goals: v(31),
      assists: nr("Not reliably recorded across his whole career"), penalty_goals: nr("Not reliably recorded across his whole career"),
      wc_tournaments: v(3, "1998, 2002, 2006"), wc_apps: v(12), wc_goals: v(5), wc_assists: nr(),
      wc_titles: v(1, "1998, two headed goals in the final"), wc_best_player: v(1, "2006"),
      continental_goals: v(23), continental_final_goals: v(1, "The 2002 Champions League final volley"),
      league_titles: v(3, "Serie A 1997, 1998, La Liga 2003"),
      continental_titles: v(1, "Champions League 2002"),
      intl_titles: v(2, "World Cup 1998, Euro 2000"),
      ballon_dor: v(1, "1998"), world_player: v(3, "1998, 2000, 2003"),
      top_scorer_titles: v(0),
      best_season: season(12, "1995–96"), best_three_seasons: season(34, "2001–02 to 2003–04"), seasons_30: v(0), seasons_20: v(0),
      career_span: v(19),
    },
    notes: ["A playmaker. Goal counts undersell him; World Cup and Champions League final goals are where his case sits."],
    sources: [wiki("Zinedine_Zidane", "Zinedine Zidane"), WC_LIST],
  },
  {
    id: "ronaldo-nazario", name: "Ronaldo Nazário", short: "R9", country: "Brazil", era: "1993–2011",
    fullName: "Ronaldo Luís Nazário de Lima", born: "1976-09-18",
    birthplace: "Itaguaí, Rio de Janeiro, Brazil", position: "Striker",
    clubs: [
      { club: "Cruzeiro", from: 1993, to: 1994, apps: 47, goals: 44 },
      { club: "PSV", from: 1994, to: 1996, apps: 57, goals: 54 },
      { club: "Barcelona", from: 1996, to: 1997, apps: 49, goals: 47 },
      { club: "Inter Milan", from: 1997, to: 2002, apps: 99, goals: 59 },
      { club: "Real Madrid", from: 2002, to: 2007, apps: 177, goals: 104 },
      { club: "AC Milan", from: 2007, to: 2008, apps: 20, goals: 9 },
      { club: "Corinthians", from: 2009, to: 2011, apps: 69, goals: 35 },
    ],
    nations: [{ club: "Brazil", from: 1994, to: 2011, apps: 98, goals: 62 }],
    stats: {
      official_apps: v(616), official_goals: v(414), club_goals: v(352), intl_caps: v(98), intl_goals: v(62),
      assists: nr("Not reliably recorded across his whole career"), penalty_goals: nr("Not reliably recorded across his whole career"),
      wc_tournaments: v(3, "Also in the 1994 squad without playing"), wc_apps: v(19), wc_goals: v(15), wc_assists: nr(),
      wc_titles: v(2, "1994 (unused squad member) and 2002"), wc_best_player: v(1, "1998"),
      continental_goals: v(49), continental_final_goals: v(0, "Never played a Champions League final"),
      league_titles: v(2, "La Liga 2003, 2007"),
      continental_titles: v(0, "Won the 1997 Cup Winners' Cup and 1998 UEFA Cup"),
      intl_titles: v(4, "World Cups 1994, 2002; Copa América 1997, 1999"),
      ballon_dor: v(2, "1997, 2002"), world_player: v(3, "1996, 1997, 2002"),
      top_scorer_titles: v(3, "Eredivisie 1994–95, Pichichi 1996–97 and 2003–04"),
      best_season: season(47, "1996–97"), best_three_seasons: season(100, "1995–96 to 1997–98"), seasons_30: v(4), seasons_20: v(8),
      career_span: v(19),
    },
    notes: ["Two serious knee injuries (1999 and 2000) cost him most of three seasons at Inter."],
    sources: [wiki("Ronaldo_(Brazilian_footballer)", "Ronaldo Nazário"), WC_LIST],
  },
];
