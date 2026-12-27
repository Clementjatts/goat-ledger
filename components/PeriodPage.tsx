import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MethodNote } from "@/components/MethodNote";
import { PLAYER_META, summary } from "@/lib/data";
import { int, num, pluralise, prettyDate, teamShort } from "@/lib/format";
import type { PlayerKey } from "@/lib/goal-stats";
import { loadPeriods, PERIOD_PLAYERS, periodPath, SEASON_RULE, seasonStart, type Period, type PeriodKind, type PeriodSide } from "@/lib/periods";
import { OG_DEFAULTS, path, SITE_URL } from "@/lib/site";

const YEAR_RULE = "A year here is 1 January to 31 December, for club and country together.";

export function periodParams(kind: PeriodKind) {
  return loadPeriods()[kind].map((period) => ({ slug: period.slug }));
}

const find = (kind: PeriodKind, slug: string) => loadPeriods()[kind].find((period) => period.slug === slug);

/** True while matches can still be added to the period. */
export function isRunning(period: Period): boolean {
  const today = summary.retrieved_on;
  return period.kind === "year"
    ? period.label === today.slice(0, 4)
    : period.slug.startsWith(String(seasonStart({ date: today, category: "", competition: "" })));
}

export function periodMetadata(kind: PeriodKind, slug: string): Metadata {
  const period = find(kind, slug);
  if (!period) return {};
  const { ronaldo, messi } = period.sides;
  const title = `Messi v Ronaldo in ${period.label}`;
  const line = (name: string, side: PeriodSide) =>
    (side.matches ? `${name}: ${pluralise(side.goals, "goal")} and ${pluralise(side.assists, "assist")} in ${pluralise(side.matches, "match")}.` : "");
  const description = [line("Ronaldo", ronaldo), line("Messi", messi), "Club and country, with every goal listed."].filter(Boolean).join(" ");
  const url = `${path(periodPath(period))}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { ...OG_DEFAULTS, url: `${SITE_URL}${url}`, title, description },
    twitter: { card: "summary_large_image", title, description, images: OG_DEFAULTS.images },
  };
}

type Row = { label: string; value: (side: PeriodSide) => number | null; show?: (value: number) => string; lowWins?: boolean; neutral?: boolean };

const ROWS: Row[] = [
  { label: "Goals", value: (side) => side.goals },
  { label: "Assists", value: (side) => side.assists },
  { label: "Goals and assists", value: (side) => side.goals + side.assists },
  { label: "Matches", value: (side) => side.matches, neutral: true },
  { label: "Goals per match", value: (side) => (side.matches ? side.goals / side.matches : null), show: (value) => num(value) },
  { label: "Minutes per goal", value: (side) => (side.goals ? side.minutes / side.goals : null), show: (value) => int(Math.round(value)), lowWins: true },
  { label: "Penalties scored", value: (side) => side.penalties },
  { label: "Two in a match", value: (side) => side.braces },
  { label: "Three or more in a match", value: (side) => side.hatTricks },
  { label: "Club goals", value: (side) => side.club.goals },
  { label: "Country goals", value: (side) => side.country.goals },
];

function DuelRow({ row, period }: { row: Row; period: Period }) {
  const show = row.show ?? int;
  const values = PERIOD_PLAYERS.map((player) => (period.sides[player].matches ? row.value(period.sides[player]) : null));
  const known = values.filter((value) => value != null);
  const top = Math.max(...known, 0);
  // The better figure gets the longer bar, so a low one fills it when low wins.
  const width = (own: number | null) => {
    if (own == null || !top) return 0;
    return row.lowWins ? (Math.min(...known) / own) * 100 : (own / top) * 100;
  };
  const [left, right] = values;
  const leads = (own: number | null, other: number | null) =>
    !row.neutral && own != null && other != null && own !== other && (row.lowWins ? own < other : own > other);
  const cell = (player: PlayerKey, own: number | null, other: number | null) => (
    <td className={`period-duel-side is-${player}${leads(own, other) ? " is-lead" : ""}`}>
      <b>{own == null ? "—" : show(own)}</b>
      <i aria-hidden="true"><span style={{ width: `${width(own)}%` }} /></i>
    </td>
  );
  return (
    <tr>
      {cell("ronaldo", left, right)}
      <th scope="row">{row.label}</th>
      {cell("messi", right, left)}
    </tr>
  );
}

function SideDetail({ player, side, label }: { player: PlayerKey; side: PeriodSide; label: string }) {
  const name = PLAYER_META[player].short;
  return (
    <section className={`dash-card ${player} period-side`} aria-label={`${name} in ${label}`}>
      <h2 className={`name-${player}`}>{name}</h2>
      {side.matches === 0 ? (
        <p className="stat-note">{name} had not made his senior debut yet.</p>
      ) : (
        <>
          {side.teams.length ? <p className="period-teams">Scored for {side.teams.map(teamShort).join(", ")}</p> : null}
          <table className="period-comps">
            <caption className="sr-only">{name} by competition</caption>
            <thead><tr><th scope="col">Competition</th><th scope="col"><abbr title="Matches">M</abbr></th><th scope="col"><abbr title="Goals">G</abbr></th><th scope="col"><abbr title="Assists">A</abbr></th></tr></thead>
            <tbody>
              {side.competitions.map((line) => (
                <tr key={line.name}><th scope="row">{line.name}</th><td>{line.matches}</td><td><b>{line.goals}</b></td><td>{line.assists}</td></tr>
              ))}
            </tbody>
          </table>
          {side.goalList.length ? (
            <details className="period-goals">
              <summary>{side.goalList.length === 1 ? "The goal" : `All ${int(side.goalList.length)} goals`}</summary>
              <ol>
                {side.goalList.map((goal) => (
                  <li key={goal.slug}>
                    <Link href={path(`/goal/${goal.slug}`)}>
                      <span className="period-goal-n">{int(goal.career)}</span>
                      <span className="period-goal-main">
                        <b>{goal.opponent ?? "Opponent not recorded"}</b>
                        <small>{prettyDate(goal.date)} · {goal.competition}</small>
                      </span>
                      <span className="period-goal-min">{goal.minute ?? "—"}{goal.penalty ? <small>pen</small> : null}</span>
                    </Link>
                  </li>
                ))}
              </ol>
            </details>
          ) : null}
        </>
      )}
    </section>
  );
}

export function PeriodPage({ kind, slug }: { kind: PeriodKind; slug: string }) {
  const period = find(kind, slug);
  if (!period) notFound();
  const all = loadPeriods()[kind];
  const at = all.indexOf(period);
  const step = (to: Period | undefined, word: string, className: string) =>
    (to ? <Link href={path(periodPath(to))} className={className}><small>{word}</small><b>{to.label}</b></Link> : <span />);
  return (
    <div className="frame page period-page">
      <nav className="goal-crumbs" aria-label="Breadcrumb">
        <Link href={path("/seasons")}>Seasons and years</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{period.label}</span>
      </nav>
      <div className="period-head">
        {step(all[at - 1], "Before", "period-step")}
        <h1>{period.label}</h1>
        {step(all[at + 1], "After", "period-step is-next")}
      </div>
      <p className="lede period-lede">{kind === "season" ? "Season" : "Calendar year"}, club and country{isRunning(period) ? ". Still being played" : ""}.</p>
      <table className="period-duel">
        <caption className="sr-only">Ronaldo and Messi in {period.label}</caption>
        <thead><tr><th scope="col" className="name-ronaldo">Ronaldo</th><td /><th scope="col" className="name-messi">Messi</th></tr></thead>
        <tbody>{ROWS.map((row) => <DuelRow key={row.label} row={row} period={period} />)}</tbody>
      </table>
      <div className="period-sides">
        {PERIOD_PLAYERS.map((player) => <SideDetail key={player} player={player} side={period.sides[player]} label={period.label} />)}
      </div>
      <MethodNote>{`${kind === "season" ? SEASON_RULE : YEAR_RULE} Senior matches only. Goals, assists and minutes are Transfermarkt’s.`}</MethodNote>
    </div>
  );
}
