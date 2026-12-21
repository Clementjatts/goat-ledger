import Link from "next/link";
import { int, num, pluralise, prettyDate } from "@/lib/format";
import { GAME_STATE_HINT, GAME_STATE_LABEL, GAME_STATES, type GameState, type PlayerKey } from "@/lib/goal-stats";
import type { StatsModel } from "@/lib/stats-model";
import { path } from "@/lib/site";

const NAME: Record<PlayerKey, string> = { ronaldo: "Ronaldo", messi: "Messi" };

function share(count: number, total: number): number {
  return total ? (count / total) * 100 : 0;
}

function pct(count: number, total: number): string {
  return `${num(share(count, total), 1)}%`;
}

/**
 * Every top-level goal in one of seven states, so each player's rows add up
 * to his total. Bars are each player's share of his own goals, so the two
 * sides compare like for like.
 */
export function GameStateSplit({ model, players }: { model: StatsModel; players: PlayerKey[] }) {
  const states = GAME_STATES.filter((state) => state !== "unknown" || players.some((player) => model.split[player].counts.unknown > 0));
  const pair = players.length === 2;
  const max = Math.max(...states.flatMap((state) => players.map((player) => share(model.split[player].counts[state], model.split[player].total))), 1);
  const unknown = model.unknown.filter((row) => players.includes(row.player));

  return (
    <section className="dash-card stats-block gs-block" aria-labelledby="gs-head">
      <div className="stats-head">
        <div>
          <p className="kicker">Game state</p>
          <h2 id="gs-head" className="stats-title">What each goal did to the score</h2>
        </div>
        {pair ? (
          <div className="side-legend stats-legend">
            <span className="name-ronaldo">Ronaldo · {pluralise(model.split.ronaldo.total, "goal")}</span>
            <span className="name-messi">Messi · {pluralise(model.split.messi.total, "goal")}</span>
          </div>
        ) : null}
      </div>
      <div className={pair ? "gs-rows is-pair" : "gs-rows is-single"}>
        {states.map((state) => (
          <StateRow key={state} state={state} model={model} players={players} max={max} />
        ))}
      </div>
      <p className="stat-note">
        From the scorer’s team. The score before a goal is the recorded score after it, less that goal.
        {" "}<b>Opener</b>: 0–0 to 1–0. <b>Equaliser</b>: one behind to level. <b>Go-ahead</b>: level at 1–1 or higher, then ahead.
        {" "}<b>Lead to two</b>: one ahead to two ahead. <b>Already two up</b>: scored with a lead of two or more. <b>Still behind</b>: behind before and after.
        {" "}Percentages are of each player’s own top-level goals, and each column adds up to his total. Penalties count like any other goal.
      </p>
      {unknown.length ? (
        <p className="stat-note gs-partial">
          Partial coverage: {pluralise(unknown.length, "goal")} {unknown.length === 1 ? "is" : "are"} counted as unknown.{" "}
          {unknown.map((row, index) => (
            <span key={`${row.player}-${row.career}`}>
              {index ? " " : ""}
              <Link href={path(`/goal/${row.player}-${row.career}`)} className={`goal-link name-${row.player}`}>{NAME[row.player]} goal {int(row.career)}</Link>
              {` v ${row.opponent ?? "unrecorded opponent"}, ${prettyDate(row.date)}: ${row.reason.replace(/\.$/, "")}.`}
            </span>
          ))}
        </p>
      ) : (
        <p className="stat-note gs-partial">Every goal has a usable score, so nothing is counted as unknown.</p>
      )}
    </section>
  );
}

function StateRow({ state, model, players, max }: { state: GameState; model: StatsModel; players: PlayerKey[]; max: number }) {
  const cell = (player: PlayerKey, side: "l" | "r") => {
    const { counts, total } = model.split[player];
    const count = counts[state];
    return (
      <div className={`gs-arm gs-arm-${side} is-${player}`} aria-label={`${NAME[player]}: ${pluralise(count, "goal")}, ${pct(count, total)}`}>
        <span className="gs-figures">
          <b>{int(count)}</b>
          <span className="gs-pct">{pct(count, total)}</span>
        </span>
        <span className="gs-track"><i className={count ? undefined : "is-zero"} style={{ width: `${(share(count, total) / max) * 100}%` }} /></span>
      </div>
    );
  };
  const axis = (
    <div className="gs-axis">
      <span className="gs-label">{GAME_STATE_LABEL[state]}</span>
      <span className="gs-hint">{GAME_STATE_HINT[state]}</span>
    </div>
  );
  if (players.length === 2) {
    return (
      <div className={`gs-row is-${state}`}>
        {cell("ronaldo", "l")}
        {axis}
        {cell("messi", "r")}
      </div>
    );
  }
  return (
    <div className={`gs-row is-${state}`}>
      {axis}
      {cell(players[0], "r")}
    </div>
  );
}
