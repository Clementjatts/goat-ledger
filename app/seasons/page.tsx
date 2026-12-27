import type { Metadata } from "next";
import Link from "next/link";
import { MethodNote } from "@/components/MethodNote";
import { isRunning } from "@/components/PeriodPage";
import { int, pluralise } from "@/lib/format";
import { loadPeriods, periodPath, SEASON_RULE, type Period } from "@/lib/periods";
import { OG_DEFAULTS, path, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Seasons and years",
  description: "Messi and Ronaldo side by side in every season and every calendar year: goals, assists and matches for club and country.",
  alternates: { canonical: "/seasons/" },
  openGraph: { ...OG_DEFAULTS, url: `${SITE_URL}/seasons/` },
};

function List({ id, title, periods }: { id: string; title: string; periods: Period[] }) {
  const top = Math.max(...periods.flatMap((period) => [period.sides.ronaldo.goals, period.sides.messi.goals]));
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="period-list-head">{title}</h2>
      <div className="period-key" aria-hidden="true"><span className="name-ronaldo">Ronaldo goals</span><span className="name-messi">Messi goals</span></div>
      <ol className="period-list">
        {[...periods].reverse().map((period) => {
          const { ronaldo, messi } = period.sides;
          const cell = (player: "ronaldo" | "messi", own: number, other: number, played: number) => (
            <span className={`period-duel-side is-${player}${own > other ? " is-lead" : ""}`}>
              <b>{played ? int(own) : "—"}</b>
              <i><span style={{ width: `${(own / top) * 100}%` }} /></i>
            </span>
          );
          return (
            <li key={period.slug}>
              <Link href={path(periodPath(period))} aria-label={`${period.label}: Ronaldo ${pluralise(ronaldo.goals, "goal")}, Messi ${pluralise(messi.goals, "goal")}`}>
                {cell("ronaldo", ronaldo.goals, messi.goals, ronaldo.matches)}
                <span className="period-label">{period.label}{isRunning(period) ? <small>so far</small> : null}</span>
                {cell("messi", messi.goals, ronaldo.goals, messi.matches)}
              </Link>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

export default function Page() {
  const { season, year } = loadPeriods();
  return (
    <div className="frame page period-page">
      <p className="kicker">Matches</p>
      <div className="section-head"><h1>Season by season.</h1></div>
      <p className="lede">Pick a season or a calendar year to see both players side by side. Club and country goals together.</p>
      <p className="period-jump"><a href="#seasons">Seasons</a><a href="#years">Calendar years</a></p>
      <div className="period-lists">
        <List id="seasons" title="Seasons" periods={season} />
        <List id="years" title="Calendar years" periods={year} />
      </div>
      <MethodNote>{SEASON_RULE}</MethodNote>
    </div>
  );
}
