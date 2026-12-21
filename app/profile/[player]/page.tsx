import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { trophySummary } from "@/components/Dashboards";
import { isPlayer, PLAYER_META, summary, type PlayerId } from "@/lib/data";
import { int, longDate, pluralise } from "@/lib/format";
import { LegendProfile } from "@/components/LegendProfile";
import { GameStateSplit } from "@/components/GameStateSplit";
import { ScoringCalendar } from "@/components/ScoringCalendar";
import { ScoringRuns } from "@/components/ScoringRuns";
import { loadStatsModel } from "@/lib/stats-model";
import { LEGENDS } from "@/lib/legends";
import { PROFILES, type ClubSpell } from "@/lib/profiles";
import { OG_DEFAULTS, path, SITE_URL } from "@/lib/site";

type LogRow = { date: string; team: string; scope: string; type_simple?: string };

function readLog(player: PlayerId, kind: "goals" | "assists"): LogRow[] {
  return JSON.parse(readFileSync(join(process.cwd(), "data/generated", `${kind}-${player}.json`), "utf8"));
}

// Rows for the spell's team dated inside its calendar years. Ronaldo's two
// Manchester United spells are years apart, so the windows never overlap.
function spellRows(rows: LogRow[], spell: ClubSpell) {
  const start = `${spell.from}-01-01`;
  const end = spell.to == null ? "9999-12-31" : `${spell.to}-12-31`;
  return rows.filter((row) => row.scope === "top_level" && row.team === spell.team && row.date >= start && row.date <= end);
}

function ageOn(born: string, on: string) {
  const [by, bm, bd] = born.split("-").map(Number);
  const [y, m, d] = on.split("-").map(Number);
  return y - by - (m < bm || (m === bm && d < bd) ? 1 : 0);
}

function years(from: number, to: number | null) {
  return to == null ? `${from}–` : `${from}–${to}`;
}

export function generateStaticParams() {
  return [{ player: "ronaldo" }, { player: "messi" }, ...LEGENDS.map((legend) => ({ player: legend.id }))];
}

export async function generateMetadata({ params }: { params: Promise<{ player: string }> }): Promise<Metadata> {
  const { player } = await params;
  const legend = LEGENDS.find((row) => row.id === player);
  if (legend) {
    return {
      title: `${legend.name} profile`,
      description: `${legend.fullName}. Born ${longDate(legend.born)} in ${legend.birthplace}. Clubs, career figures and honours, with sources.`,
      alternates: { canonical: `/profile/${legend.id}/` },
      openGraph: { ...OG_DEFAULTS, url: `${SITE_URL}/profile/${legend.id}/` },
    };
  }
  if (!isPlayer(player)) return {};
  const profile = PROFILES[player];
  return {
    title: `${PLAYER_META[player].name} profile`,
    description: `${profile.fullName}. Born ${longDate(profile.born)} in ${profile.birthplace}. Clubs, debuts and career figures, each fact linked to its source.`,
    alternates: { canonical: `/profile/${player}/` },
    openGraph: { ...OG_DEFAULTS, url: `${SITE_URL}/profile/${player}/` },
  };
}

export default async function Page({ params }: { params: Promise<{ player: string }> }) {
  const { player } = await params;
  const legend = LEGENDS.find((row) => row.id === player);
  if (legend) return <LegendProfile legend={legend} />;
  if (!isPlayer(player)) notFound();
  const id = player as PlayerId;
  const meta = PLAYER_META[id];
  const profile = PROFILES[id];
  const row = summary.players[id];
  const goals = readLog(id, "goals");
  const assists = readLog(id, "assists");
  const trophies = trophySummary(id);

  const order = profile.sources.map((source) => source.id);
  const cite = (ids: string[]) => (
    <sup className="profile-cite">
      {ids.map((sourceId, index) => (
        <a key={sourceId} href={`#src-${sourceId}`} aria-label={`Source ${order.indexOf(sourceId) + 1}`}>
          {index ? "," : ""}{order.indexOf(sourceId) + 1}
        </a>
      ))}
    </sup>
  );

  const stronger = row.goals_left > row.goals_right
    ? { foot: "Left", count: row.goals_left, other: row.goals_right, otherFoot: "right" }
    : { foot: "Right", count: row.goals_right, other: row.goals_left, otherFoot: "left" };
  const nationGoals = goals.filter((goal) => goal.scope === "top_level" && goal.team === profile.nation.team).length;
  const nationAssists = assists.filter((assist) => assist.scope === "top_level" && assist.team === profile.nation.team).length;

  return (
    <div className={`frame page profile tone-${id}`}>
      <section className={`profile-hero ${id}`} aria-labelledby="profile-name">
        <div className="profile-copy">
          <p className="kicker">{meta.country} · Player profile</p>
          <h1 id="profile-name" className="profile-name">{meta.name}</h1>
          <p className="profile-full">
            <span className="label">Full name</span>
            <span className="profile-full-name">{profile.fullName}{cite(profile.fullNameSources)}</span>
          </p>
          {profile.fullNameNote ? <p className="profile-aside">{profile.fullNameNote.text}{cite(profile.fullNameNote.sources)}</p> : null}
          <dl className="profile-facts">
            <div>
              <dt className="label">Born</dt>
              <dd>{longDate(profile.born)}{cite(profile.bornSources)}</dd>
              <dd className="profile-sub">Age {ageOn(profile.born, summary.retrieved_on)} on {longDate(summary.retrieved_on)}</dd>
            </div>
            <div>
              <dt className="label">Birthplace</dt>
              <dd>{profile.birthplace}{cite(profile.birthplaceSources)}</dd>
            </div>
            {profile.facts.map((fact) => (
              <div key={fact.label}>
                <dt className="label">{fact.label}</dt>
                <dd>{fact.value}{cite(fact.sources)}</dd>
                {fact.note ? <dd className="profile-sub">{fact.note}</dd> : null}
              </div>
            ))}
            <div>
              <dt className="label">Stronger foot</dt>
              <dd>{stronger.foot}{cite(["ledger"])}</dd>
              <dd className="profile-sub">{int(stronger.count)} goals, against {int(stronger.other)} with the {stronger.otherFoot}</dd>
            </div>
          </dl>
        </div>
        <div className="profile-portrait">
          <img src={`/players/${id}-cutout-glow.webp`} alt={`Illustration of ${meta.name}`} width={480} height={640} />
        </div>
      </section>

      <section className="profile-section" aria-labelledby="career-path">
        <div className="section-head"><h2 id="career-path">Career path</h2></div>
        <p className="lede">Senior clubs in order. Goals and assists are top-level rows in this ledger for that spell.</p>
        <ol className="career-path">
          {profile.clubs.map((spell) => {
            const spellGoals = spellRows(goals, spell).length;
            const spellAssists = spellRows(assists, spell).length;
            return (
              <li key={`${spell.team}-${spell.from}`} className={spell.to == null ? "is-current" : undefined}>
                <span className="career-years">{years(spell.from, spell.to)}</span>
                <span className="career-club">{spell.club}{cite(spell.sources)}</span>
                <span className="career-figures"><b>{int(spellGoals)}</b> goals <b>{int(spellAssists)}</b> assists</span>
              </li>
            );
          })}
          <li className="career-nation">
            <span className="career-years">{years(profile.nation.from, profile.nation.to)}</span>
            <span className="career-club">{profile.nation.team}{cite(profile.nation.sources)}</span>
            <span className="career-figures"><b>{int(nationGoals)}</b> goals <b>{int(nationAssists)}</b> assists</span>
          </li>
        </ol>
      </section>

      <section className="profile-section" aria-labelledby="milestones-head">
        <div className="section-head"><h2 id="milestones-head">Firsts and lasts</h2></div>
        <ol className="profile-debuts">
          {profile.debuts.map((debut) => (
            <li key={debut.label}>
              <span className="label">{debut.label}</span>
              <b>{longDate(debut.date)}</b>
              <p>{debut.text}{cite(debut.sources)}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="profile-section" aria-labelledby="ledger-head">
        <div className="section-head"><h2 id="ledger-head">In the ledger</h2></div>
        <div className="profile-ledger">
          <Link href={path(`/goals/${id}`)} className="stat">
            <span className="label">Top-level goals</span>
            <b className="stat-value">{int(row.goals_top_level)}</b>
            <span className="stat-caption">Every goal, dated</span>
          </Link>
          <Link href={path(`/assists/${id}`)} className="stat">
            <span className="label">Assists</span>
            <b className="stat-value">{int(row.assists_top_level)}</b>
            <span className="stat-caption">{pluralise(row.appearances_top_level, "appearance")}</span>
          </Link>
          <Link href={path("/trophies")} className="stat">
            <span className="label">Senior winning seasons</span>
            <b className="stat-value">{int(trophies.seniorSeasons)}</b>
            <span className="stat-caption">{trophies.ballons} {trophies.ballons === 1 ? "Ballon d’Or" : "Ballons d’Or"}</span>
          </Link>
        </div>
      </section>

      <section className="profile-section profile-stats" aria-label="Game state, runs and scoring calendar">
        <div className="section-head"><h2>How the goals came</h2></div>
        <p className="lede">The same figures sit side by side on the <Link href={path("/compare")}>compare page</Link>.</p>
        <GameStateSplit model={loadStatsModel()} players={[id]} />
        <ScoringRuns model={loadStatsModel()} players={[id]} />
        <ScoringCalendar players={[id]} />
      </section>

      <section className="profile-section profile-sources" aria-labelledby="sources-head">
        <h2 id="sources-head" className="label">Sources</h2>
        <ol>
          {profile.sources.map((source) => (
            <li key={source.id} id={`src-${source.id}`}>
              {source.url.startsWith("/")
                ? <Link href={path(source.url)}>{source.label}</Link>
                : <a href={source.url} rel="noopener noreferrer" target="_blank">{source.label}</a>}
            </li>
          ))}
        </ol>
        <p className="stat-note">Facts checked against these pages on 17 December 2026. Height is left out because published figures disagree.</p>
      </section>
    </div>
  );
}
