/** The site map behind the header menus, the footer and the related links. */

export type NavLink = { href: string; label: string; hint: string };
export type NavGroup = { id: string; label: string; links: NavLink[] };

export const NAV_GROUPS: NavGroup[] = [
  {
    id: "goals",
    label: "Goals",
    links: [
      { href: "/goals/ronaldo", label: "Ronaldo goals", hint: "Every goal, with the shot map" },
      { href: "/goals/messi", label: "Messi goals", hint: "Every goal, with the shot map" },
      { href: "/anatomy", label: "Anatomy", hint: "Foot, type and minute" },
      { href: "/goals-by", label: "Goals by", hint: "Goalkeeper, stadium, manager, shirt" },
      { href: "/penalties", label: "Penalties", hint: "Conversion, misses, shoot-outs" },
      { href: "/points-won", label: "Points won", hint: "What his goals were worth" },
      { href: "/bingo", label: "Goal bingo", hint: "Every minute and every date" },
      { href: "/multi-goal-games", label: "Multi-goal games", hint: "Braces, hat-tricks and more" },
      { href: "/big-games", label: "Big games", hint: "Finals, knockouts, late goals" },
      { href: "/road-to-1000", label: "Road to 1,000", hint: "Goals to go and likely dates" },
    ],
  },
  {
    id: "assists",
    label: "Assists",
    links: [
      { href: "/assists/ronaldo", label: "Ronaldo assists", hint: "Every assist, with the scorer" },
      { href: "/assists/messi", label: "Messi assists", hint: "Every assist, with the scorer" },
    ],
  },
  {
    id: "matches",
    label: "Matches",
    links: [
      { href: "/matches/ronaldo", label: "Ronaldo matches", hint: "Every senior game he played" },
      { href: "/matches/messi", label: "Messi matches", hint: "Every senior game he played" },
      { href: "/seasons", label: "Season by season", hint: "Every season and calendar year" },
      { href: "/head-to-head", label: "Head to head", hint: "Every match they both played" },
      { href: "/opponents", label: "Opponents", hint: "The record against each side" },
      { href: "/discipline", label: "Cards", hint: "Yellows, reds and sendings-off" },
    ],
  },
  {
    id: "compare",
    label: "Compare",
    links: [
      { href: "/compare", label: "Comparison", hint: "Filter both careers the same way" },
      { href: "/race", label: "Race", hint: "How the totals grew" },
      { href: "/charts", label: "Charts", hint: "By year, team and competition" },
      { href: "/legends", label: "Legends", hint: "Pelé, Maradona, Cruyff and more" },
      { href: "/profile/ronaldo", label: "Ronaldo profile", hint: "Clubs, firsts and lasts" },
      { href: "/profile/messi", label: "Messi profile", hint: "Clubs, firsts and lasts" },
    ],
  },
  {
    id: "honours",
    label: "Honours",
    links: [
      { href: "/trophies", label: "Trophies", hint: "Team titles" },
      { href: "/honours", label: "Individual awards", hint: "Ballons d’Or, Golden Boots" },
      { href: "/records", label: "Records", hint: "Records each player holds" },
      { href: "/milestones", label: "Milestones", hint: "The big dates in order" },
    ],
  },
  {
    id: "about",
    label: "More",
    links: [
      { href: "/quiz", label: "Quizzes", hint: "Name them all, against the clock" },
      { href: "/claims", label: "Claims vs facts", hint: "Common claims, checked" },
      { href: "/sources", label: "Methodology", hint: "Definitions and sources" },
      { href: "/cards", label: "Share cards", hint: "Images to post" },
    ],
  },
];

const ALL_LINKS = NAV_GROUPS.flatMap((group) => group.links);

const trim = (pathname: string) => (pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname);

/** The menu link for the current page, if the page is in a menu. */
export function linkIsCurrent(pathname: string, href: string): boolean {
  return trim(pathname) === href;
}

/** The menu a page belongs to. Detail pages count as part of their section. */
export function groupFor(pathname: string): string | null {
  const page = trim(pathname);
  const exact = NAV_GROUPS.find((group) => group.links.some((link) => link.href === page));
  if (exact) return exact.id;
  const section = page.split("/")[1];
  if (section === "goal" || section === "goals" || section === "goals-by" || section === "hat-tricks") return "goals";
  if (section === "match" || section === "matches" || section === "opponents" || section === "season" || section === "year") return "matches";
  if (section === "profile") return "compare";
  if (section === "quiz") return "about";
  return null;
}

/** Where a reader is most likely to go next, by section. */
const RELATED: Record<string, string[]> = {
  "/goals/ronaldo": ["/anatomy", "/big-games", "/multi-goal-games"],
  "/goals/messi": ["/anatomy", "/big-games", "/multi-goal-games"],
  "/assists/ronaldo": ["/charts", "/compare", "/goals/ronaldo"],
  "/assists/messi": ["/charts", "/compare", "/goals/messi"],
  "/anatomy": ["/goals-by", "/goals/ronaldo", "/goals/messi"],
  "/goals-by": ["/anatomy", "/opponents", "/seasons"],
  "/penalties": ["/anatomy", "/big-games", "/claims"],
  "/discipline": ["/head-to-head", "/seasons", "/penalties"],
  "/points-won": ["/big-games", "/seasons", "/bingo"],
  "/bingo": ["/anatomy", "/goals-by", "/points-won"],
  "/multi-goal-games": ["/records", "/big-games", "/opponents"],
  "/big-games": ["/points-won", "/head-to-head", "/trophies"],
  "/road-to-1000": ["/race", "/milestones", "/goals/ronaldo"],
  "/matches/ronaldo": ["/seasons", "/opponents", "/goals/ronaldo"],
  "/matches/messi": ["/seasons", "/opponents", "/goals/messi"],
  "/match": ["/head-to-head", "/seasons", "/opponents"],
  "/compare": ["/seasons", "/head-to-head", "/legends"],
  "/seasons": ["/charts", "/race", "/compare"],
  "/season": ["/seasons", "/charts", "/race"],
  "/year": ["/seasons", "/charts", "/race"],
  "/race": ["/compare", "/road-to-1000", "/milestones"],
  "/head-to-head": ["/compare", "/big-games", "/opponents"],
  "/opponents": ["/head-to-head", "/big-games", "/multi-goal-games"],
  "/charts": ["/seasons", "/anatomy", "/race"],
  "/legends": ["/compare", "/records", "/trophies"],
  "/trophies": ["/honours", "/records", "/big-games"],
  "/honours": ["/trophies", "/records", "/legends"],
  "/records": ["/honours", "/milestones", "/multi-goal-games"],
  "/milestones": ["/road-to-1000", "/records", "/race"],
  "/claims": ["/sources", "/big-games", "/compare"],
  "/quiz": ["/goals-by", "/bingo", "/opponents"],
  "/sources": ["/claims", "/goals/ronaldo", "/goals/messi"],
  "/cards": ["/compare", "/road-to-1000", "/records"],
  "/profile/ronaldo": ["/compare", "/milestones", "/profile/messi"],
  "/profile/messi": ["/compare", "/milestones", "/profile/ronaldo"],
};

const LEGEND_PROFILE = ["/legends", "/records", "/trophies"];

export function relatedLinks(pathname: string): NavLink[] {
  const page = trim(pathname);
  const section = `/${page.split("/")[1]}`;
  const hrefs = RELATED[page] ?? RELATED[section] ?? (section === "/profile" ? LEGEND_PROFILE : []);
  return hrefs.flatMap((href) => ALL_LINKS.filter((link) => link.href === href));
}
