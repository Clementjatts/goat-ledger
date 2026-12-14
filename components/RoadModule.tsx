import Link from "next/link";
import { road, type PlayerId } from "@/lib/data";
import { int, noun, pluralise, prettyDate } from "@/lib/format";
import { path } from "@/lib/site";

function Gauge({ value, total, tone }: { value: number; total: number; tone: string }) {
  const radius = 42;
  const circ = 2 * Math.PI * radius;
  const progress = Math.max(0, Math.min(1, value / total));
  return (
    <svg className="gauge" viewBox="0 0 120 120" role="img" aria-label={`${value} of ${total}`}>
      <circle cx="60" cy="60" r={radius} fill="none" stroke="#C9A96E" strokeOpacity="0.25" strokeWidth="1" />
      <circle cx="60" cy="60" r={radius - 7} fill="none" stroke="#C9A96E" strokeOpacity="0.18" strokeWidth="0.6" />
      <circle
        cx="60"
        cy="60"
        r={radius}
        fill="none"
        stroke={tone}
        strokeWidth="3"
        strokeDasharray={`${circ * progress} ${circ}`}
        strokeLinecap="butt"
        transform="rotate(-90 60 60)"
      />
      <text x="60" y="56" textAnchor="middle" fill="#F2EDE4" fontSize="18" fontFamily="var(--font-display), Didot, serif">{int(value)}</text>
      <text x="60" y="74" textAnchor="middle" fill="#C9A96E" fontSize="8" letterSpacing="0.14em">OF {int(total)}</text>
    </svg>
  );
}

export function RoadModule({ compact = false }: { compact?: boolean }) {
  return (
    <section className={compact ? "road-module" : "road-board"} aria-label="Road to 1,000">
      {(["ronaldo", "messi"] as PlayerId[]).map((player) => {
        const row = road.players[player];
        const tone = player === "ronaldo" ? "#7A1E22" : "#4B6A8A";
        const low = row.projection.matches_low;
        const high = row.projection.matches_high;
        return (
          <article key={player} className={`road-card road-${player}`}>
            <Gauge value={Math.min(row.goals, road.milestone)} total={road.milestone} tone={tone} />
            <div>
              <p className="kicker">{row.name}</p>
              {row.reached ? (
                <h2>The 1,000th goal.</h2>
              ) : (
                <h2>{int(row.remaining)} to go.</h2>
              )}
              <p className="lede">
                {int(row.goals)} top-level goals. The last played match in the log is {prettyDate(row.latest_played)}.
              </p>
              {!compact && row.reached ? (
                <Milestone goal={row.milestone_goal ?? {}} total={road.milestone} />
              ) : null}
              {!compact ? <RateTable player={player} /> : null}
              <p className="stat-note">
                {row.reached
                  ? "The total is already at the milestone. The rates below are the recent scoring record, not a forecast."
                  : low != null && high != null
                    ? `At the recent rates, that is ${low === high ? pluralise(low, "match") : `${int(low)} to ${int(high)} ${noun(high, "match")}`}.`
                    : "None of the recent windows has a scoring rate, so there is no match projection."}
                {" "}
                {row.fixtures.available && row.fixtures.date_low
                  ? `On the published fixture list, match ${int(low)} falls on ${prettyDate(row.fixtures.date_low)}${row.fixtures.date_high && row.fixtures.date_high !== row.fixtures.date_low ? ` and match ${int(high)} on ${prettyDate(row.fixtures.date_high)}` : ""}.`
                  : "No fixture date is attached."}
              </p>
              {compact ? <Link className="text-link" href={path("/road-to-1000")}>The full projection</Link> : null}
            </div>
          </article>
        );
      })}
    </section>
  );
}

function Milestone({ goal, total }: { goal: { date?: string; opponent?: string; minute?: string | null; competition?: string }; total: number }) {
  return (
    <p>
      The goal that made it {int(total)} was {prettyDate(goal.date)} against {goal.opponent}
      {goal.minute ? `, ${goal.minute}` : ""}, {goal.competition}.
    </p>
  );
}

function RateTable({ player }: { player: PlayerId }) {
  const row = road.players[player];
  return (
    <div className="table-wrap">
      <table className="ledger-table loose phone-rows">
        <thead>
          <tr><th>Window</th><th>Goals</th><th>Matches</th><th>Per game</th><th>Matches at this rate</th></tr>
        </thead>
        <tbody>
          {row.rates.map((rate) => (
            <tr key={rate.window}>
              <td>{rate.label}</td>
              <td data-label="Goals">{int(rate.goals)}</td>
              <td data-label="Matches">{int(rate.matches)}</td>
              <td data-label="Per game">{rate.per_game == null ? "—" : rate.per_game.toFixed(3)}</td>
              <td data-label="Matches at this rate">{rate.matches_needed == null ? "No goals in this window" : int(rate.matches_needed)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function FixtureNote({ player }: { player: PlayerId }) {
  const row = road.players[player];
  return (
    <div>
      <p className="stat-note">{row.fixtures.note}</p>
      {row.fixtures.upcoming.length ? (
        <ul className="fixture-list">
          {row.fixtures.upcoming.slice(0, 8).map((fixture) => (
            <li key={`${fixture.date}-${fixture.opponent}-${fixture.competition}`}>
              {prettyDate(fixture.date)} · {fixture.side} · {fixture.competition}{fixture.opponent ? ` · ${fixture.opponent}` : ""}
            </li>
          ))}
        </ul>
      ) : null}
      {row.fixtures.upcoming_count > 8 ? (
        <p className="stat-note">{int(row.fixtures.upcoming_count)} upcoming rows in all. The first eight are listed.</p>
      ) : null}
    </div>
  );
}
