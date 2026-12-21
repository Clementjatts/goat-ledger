import { existsSync } from "node:fs";
import { join } from "node:path";
import Link from "next/link";
import { LEGENDS_CHECKED_ON, STATS, type Cell, type Legend, type StatKey } from "@/lib/legends";
import { int, longDate } from "@/lib/format";
import { path } from "@/lib/site";

// Profile page for a legend outside this ledger. Same layout as the Messi and
// Ronaldo profiles; career figures come from lib/legends.ts, not match logs.

function ageAt(born: string, on: string) {
  const [by, bm, bd] = born.split("-").map(Number);
  const [y, m, d] = on.split("-").map(Number);
  return y - by - (m < bm || (m === bm && d < bd) ? 1 : 0);
}

function years(from: number, to: number | null) {
  return to == null ? `${from}–` : from === to ? `${from}` : `${from}–${to}`;
}

const HEADLINE: StatKey[] = ["official_goals", "wc_titles", "ballon_dor", "league_titles", "continental_titles", "intl_titles"];

function figure(cell: Cell) {
  if (cell.value == null) return cell.gap ?? (cell.status === "not_applicable" ? "Did not exist" : "Not recorded");
  return `${int(cell.value)}${cell.status === "partial" ? "*" : ""}`;
}

export function LegendProfile({ legend }: { legend: Legend }) {
  const portrait = `/players/${legend.id}-cutout-glow.webp`;
  const hasPortrait = existsSync(join(process.cwd(), "public", portrait));
  const facts = [
    { label: "Born", value: longDate(legend.born), sub: legend.birthplace },
    legend.died
      ? { label: "Died", value: longDate(legend.died), sub: `Aged ${ageAt(legend.born, legend.died)}` }
      : null,
    { label: "Position", value: legend.position },
    { label: "Represented", value: legend.country },
    { label: "Senior career", value: legend.era },
  ].filter((fact): fact is { label: string; value: string; sub?: string } => fact != null);

  return (
    <div className="frame page profile tone-legend">
      <section className="profile-hero legend" aria-labelledby="profile-name">
        <div className="profile-copy">
          <p className="kicker">{legend.country} · Legend profile</p>
          <h1 id="profile-name" className="profile-name">{legend.name}</h1>
          <p className="profile-full">
            <span className="label">Full name</span>
            <span className="profile-full-name">{legend.fullName}</span>
          </p>
          <dl className="profile-facts">
            {facts.map((fact) => (
              <div key={fact.label}>
                <dt className="label">{fact.label}</dt>
                <dd>{fact.value}</dd>
                {fact.sub ? <dd className="profile-sub">{fact.sub}</dd> : null}
              </div>
            ))}
          </dl>
        </div>
        <div className="profile-portrait">
          {hasPortrait
            ? <img src={portrait} alt={`Illustration of ${legend.name}`} width={1024} height={1024} />
            : <span className="legend-initials legend-initials-lg" aria-hidden="true">{legend.name.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase()}</span>}
        </div>
      </section>

      <section className="profile-section" aria-labelledby="career-path">
        <div className="section-head"><h2 id="career-path">Career path</h2></div>
        <p className="lede">Senior clubs in order, with appearances and goals in official matches.</p>
        <ol className="career-path">
          {legend.clubs.map((spell) => (
            <li key={`${spell.club}-${spell.from}`}>
              <span className="career-years">{years(spell.from, spell.to)}</span>
              <span className="career-club">{spell.club}{spell.note ? <small className="profile-sub"> {spell.note}</small> : null}</span>
              <span className="career-figures"><b>{spell.goals == null ? "?" : int(spell.goals)}</b> goals <b>{spell.apps == null ? "?" : int(spell.apps)}</b> apps</span>
            </li>
          ))}
          {legend.nations.map((spell) => (
            <li key={spell.club} className="career-nation">
              <span className="career-years">{years(spell.from, spell.to)}</span>
              <span className="career-club">{spell.club}</span>
              <span className="career-figures"><b>{spell.goals == null ? "?" : int(spell.goals)}</b> goals <b>{spell.apps == null ? "?" : int(spell.apps)}</b> caps</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="profile-section" aria-labelledby="ledger-head">
        <div className="section-head"><h2 id="ledger-head">At a glance</h2></div>
        <div className="profile-ledger legend-glance">
          {HEADLINE.map((key) => {
            const stat = STATS.find((row) => row.key === key);
            const cell = legend.stats[key];
            return (
              <Link key={key} href={path(`/legends?p=${legend.id}`)} className="stat">
                <span className="label">{stat?.label}</span>
                <b className="stat-value">{figure(cell)}</b>
                <span className="stat-caption">{cell.note ?? stat?.hint}</span>
              </Link>
            );
          })}
        </div>
        {legend.notes.length ? <p className="profile-aside">{legend.notes.join(" ")}</p> : null}
      </section>

      <section className="profile-section profile-sources" aria-labelledby="sources-head">
        <h2 id="sources-head" className="label">Sources</h2>
        <ol>
          {legend.sources.map((source) => (
            <li key={source.id}><a href={source.url} rel="noopener noreferrer" target="_blank">{source.label}</a></li>
          ))}
        </ol>
        <p className="stat-note">Checked on {longDate(LEGENDS_CHECKED_ON)}. A starred figure is incomplete or disputed.</p>
      </section>
    </div>
  );
}
