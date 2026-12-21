import { TeamChip } from "@/components/TeamChip";
import { int, pluralise, prettyDate } from "@/lib/format";
import type { PlayerKey, RunKind, RunSummary } from "@/lib/goal-stats";
import type { StatsModel } from "@/lib/stats-model";

const NAME: Record<PlayerKey, string> = { ronaldo: "Ronaldo", messi: "Messi" };

const KINDS: { kind: RunKind; title: string; hint: string; lead: boolean }[] = [
  { kind: "scoring", title: "Longest scoring run", hint: "Consecutive matches with a goal", lead: true },
  { kind: "involvement", title: "Longest goal-or-assist run", hint: "Consecutive matches with a goal or an assist", lead: true },
  { kind: "drought", title: "Longest drought", hint: "Consecutive matches without a goal", lead: false },
];

function range(run: RunSummary): string {
  return run.startDate === run.endDate ? prettyDate(run.startDate) : `${prettyDate(run.startDate)} – ${prettyDate(run.endDate)}`;
}

function currentLine(kind: RunKind, run: RunSummary | null): string {
  if (kind === "scoring") return run ? `Now: scored in the last ${pluralise(run.length, "match")}` : "Now: no goal in the latest match";
  if (kind === "involvement") return run ? `Now: involved in the last ${pluralise(run.length, "match")}` : "Now: no goal or assist in the latest match";
  return run ? `Now: ${pluralise(run.length, "match")} without a goal` : "Now: scored in the latest match";
}

function RunCard({ player, kind, model }: { player: PlayerKey; kind: RunKind; model: StatsModel }) {
  const run = model.runs[player].longest[kind];
  if (!run) return <article className={`run-card is-${player}`}><p className="stat-note">No run in the data.</p></article>;
  return (
    <article className={`run-card is-${player}`}>
      <p className="run-length">
        <b className={`name-${player}`}>{int(run.length)}</b>
        <span className="label">{run.length === 1 ? "match" : "matches"}</span>
      </p>
      <p className="run-dates">{range(run)}</p>
      <p className="run-ga">
        <span>{pluralise(run.goals, "goal")}</span>
        <span>{pluralise(run.assists, "assist")}</span>
      </p>
      <div className="run-teams">
        {run.teams.map((team) => <TeamChip key={team} name={team} tone={player} />)}
      </div>
      <p className="run-comps">{run.competitions.join(" · ")}</p>
      <p className="run-now">{currentLine(kind, model.runs[player].current[kind])}</p>
    </article>
  );
}

function Gap({ kind, model }: { kind: RunKind; model: StatsModel }) {
  const left = model.runs.ronaldo.longest[kind]?.length ?? 0;
  const right = model.runs.messi.longest[kind]?.length ?? 0;
  const gap = left - right;
  if (!gap) return <span className="run-gap">Level</span>;
  const leader: PlayerKey = gap > 0 ? "ronaldo" : "messi";
  return <span className={`run-gap name-${leader}`}>{NAME[leader]} +{pluralise(Math.abs(gap), "match")}</span>;
}

/** Longest runs over every top-level match in the index, Ronaldo left and Messi right. */
export function ScoringRuns({ model, players }: { model: StatsModel; players: PlayerKey[] }) {
  const pair = players.length === 2;
  return (
    <section className="dash-card stats-block runs-block" aria-labelledby="runs-head">
      <div className="stats-head">
        <div>
          <p className="kicker">Streaks and droughts</p>
          <h2 id="runs-head" className="stats-title">Runs of matches</h2>
        </div>
        {pair ? (
          <div className="side-legend stats-legend">
            <span className="name-ronaldo">Ronaldo · {pluralise(model.runs.ronaldo.matches, "match")}</span>
            <span className="name-messi">Messi · {pluralise(model.runs.messi.matches, "match")}</span>
          </div>
        ) : null}
      </div>
      <div className="runs-list">
        {KINDS.map(({ kind, title, hint, lead }) => (
          <div key={kind} className={pair ? "run-row is-pair" : "run-row is-single"}>
            {pair ? <RunCard player="ronaldo" kind={kind} model={model} /> : null}
            <div className="run-axis">
              <h3>{title}</h3>
              <p>{hint}</p>
              {pair && lead ? <Gap kind={kind} model={model} /> : null}
            </div>
            {pair ? <RunCard player="messi" kind={kind} model={model} /> : <RunCard player={players[0]} kind={kind} model={model} />}
          </div>
        ))}
      </div>
      <p className="stat-note">
        Every top-level match in the match index counts: league, cups, continental and national-team matches, friendlies included, and substitute appearances too. Youth and reserve matches are left out. Matches run in date order, the same rules for both players. When two runs are the same length, the earlier one is shown. Teams for a match without a goal or assist come from the nearest logged match in the same season, or the national team for internationals.
      </p>
    </section>
  );
}
