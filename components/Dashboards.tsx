import anatomy from "@/data/generated/anatomy.json";
import honoursJson from "@/data/generated/honours.json";
import awards from "@/data/generated/individual-honours.json";
import viewStats from "@/data/generated/view-stats.json";
import { headToHead, road, summary, type PlayerId } from "@/lib/data";
import { int } from "@/lib/format";

const COLOUR = { ronaldo: "#F6AE00", messi: "#00D8F6" };

export function Donut({ slices, caption }: { slices: { label: string; value: number; color: string }[]; caption: string }) {
  const total = slices.reduce((sum, slice) => sum + slice.value, 0) || 1;
  const radius = 42;
  const circ = 2 * Math.PI * radius;
  let cursor = 0;
  return (
    <figure className="donut">
      <svg viewBox="0 0 120 120" role="img" aria-label={caption}>
        <circle cx="60" cy="60" r={radius} fill="none" stroke="#1E2A33" strokeWidth="14" />
        {slices.map((slice) => {
          const length = (slice.value / total) * circ;
          const dash = `${length} ${circ - length}`;
          const offset = circ - cursor;
          cursor += length;
          return (
            <circle
              key={slice.label}
              cx="60" cy="60" r={radius}
              fill="none"
              stroke={slice.color}
              strokeWidth="14"
              strokeDasharray={dash}
              strokeDashoffset={offset}
              transform="rotate(-90 60 60)"
            />
          );
        })}
        <text x="60" y="64" textAnchor="middle" fill="#F2F5F8" fontSize="16" fontFamily="var(--font-display), sans-serif">{int(total)}</text>
      </svg>
      <figcaption>
        {slices.map((slice) => (
          <span key={slice.label}><i style={{ background: slice.color }} />{slice.label} {int(slice.value)}</span>
        ))}
      </figcaption>
    </figure>
  );
}

export function FinishDonut({ player }: { player: PlayerId }) {
  const finish = anatomy.players[player].finish;
  const color = COLOUR[player];
  return (
    <Donut
      caption={`${player} finish`}
      slices={[
        { label: "Open play", value: finish.open_play, color },
        { label: "Penalty", value: finish.penalty, color: "#FFC54D" },
        { label: "Free kick", value: finish.free_kick, color: "#5BE8FF" },
        { label: "Not reported", value: finish.not_reported, color: "#8A9BAD" },
      ]}
    />
  );
}

export function BodyDonut({ player }: { player: PlayerId }) {
  const body = anatomy.players[player].body;
  const color = COLOUR[player];
  return (
    <Donut
      caption={`${player} body part`}
      slices={[
        { label: "Left", value: body.left, color },
        { label: "Right", value: body.right, color: player === "ronaldo" ? "#FFC54D" : "#5BE8FF" },
        { label: "Header", value: body.header, color: "#F2F5F8" },
        { label: "Other", value: body.other, color: "#8A9BAD" },
        { label: "Not named", value: body.not_named, color: "#2A3A48" },
      ]}
    />
  );
}

function yearCount(detail: string | null | undefined): number {
  const years = (detail || "").match(/\d{4}/g);
  return years && years.length ? years.length : 1;
}

function youthSide(team: string): boolean {
  return /\bu-?\d{2}\b|under[-\s]?\d{2}|olympic/i.test(team);
}

export function TrophyRoom() {
  return (
    <div className="trophy-room">
      {(["messi", "ronaldo"] as PlayerId[]).map((player) => {
        const groups = honoursJson.players[player].groups.filter((group) => group.kind === "team");
        const rows = groups.flatMap((group) => group.items.map((item) => ({
          team: group.team,
          competition: item.competition,
          detail: item.detail,
          count: yearCount(item.detail),
          youth: youthSide(group.team),
        })));
        const senior = rows.filter((row) => !row.youth).reduce((sum, row) => sum + row.count, 0);
        const ballons = awards.events.filter((event) => event.player === player && event.family === "ballon");
        const boots = awards.events.filter((event) => event.player === player && event.family === "boot").length;
        const fifa = awards.events.filter((event) => event.player === player && event.family === "fifa_best").length;
        return (
          <article key={player} className={`trophy-panel ${player}`}>
            <header>
              <p className="kicker">{player === "ronaldo" ? "Cristiano Ronaldo" : "Lionel Messi"}</p>
              <b>{senior}</b>
              <span>Senior winning seasons</span>
            </header>
            <ul>
              {rows.filter((row) => !row.youth).map((row) => (
                <li key={`${row.team}-${row.competition}`}>
                  <svg className="trophy-pip" viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M5 1h6v2a3 3 0 0 1-6 0V1zM4 2H2v2a3 3 0 0 0 2.2 2.9A4.5 4.5 0 0 0 7 9.4V12H5v2h6v-2H9V9.4a4.5 4.5 0 0 0 2.8-2.5A3 3 0 0 0 14 4V2h-2v1a4 4 0 0 1-8 0V2z" /></svg>
                  <span>{row.count}× {row.competition}</span>
                  <small>{row.team}</small>
                </li>
              ))}
            </ul>
            <div className="honour-sub">
              <p className="kicker">Individual</p>
              <strong>{ballons.length} Ballons d’Or</strong>
              <div className="crown-row" aria-label={`${ballons.length} Ballons d'Or`}>
                {ballons.map((event) => (
                  <svg key={`${event.season}-${event.award}`} viewBox="0 0 16 16" aria-label={`${event.award} ${event.season}`}>
                    <path fill="currentColor" d="M2 6l2 1 2-4 2 4 2-4 2 4 2-1-1 6H3L2 6zm1 7h10v2H3z" />
                  </svg>
                ))}
              </div>
              <p>{boots} boot or top-scorer awards · {fifa} FIFA Best or World Player</p>
            </div>
            <details>
              <summary>Season by season</summary>
              <ul>
                {rows.map((row) => (
                  <li key={`${row.team}-${row.competition}-detail`}>
                    {row.competition} · {row.team}{row.detail ? ` · ${row.detail}` : ""}{row.youth ? " · youth" : ""}
                  </li>
                ))}
              </ul>
            </details>
          </article>
        );
      })}
    </div>
  );
}

export function HonoursGrid() {
  const seasons = [...new Set(awards.events.map((event) => event.sort))].sort((a, b) => a - b);
  return (
    <div className="honour-grid">
      {seasons.map((season) => {
        const rows = awards.events.filter((event) => event.sort === season);
        return (
          <article key={season}>
            <p className="kicker">{season}</p>
            {rows.map((event) => (
              <p key={`${event.player}-${event.award}-${event.season}`} className={event.player === "ronaldo" ? "name-ronaldo" : "name-messi"}>
                {event.award}
                <small>{event.player === "ronaldo" ? "Ronaldo" : "Messi"} · {event.season}</small>
              </p>
            ))}
          </article>
        );
      })}
    </div>
  );
}

export function YearChart() {
  const years = [...new Set([
    ...viewStats.by_year.ronaldo.map((row) => row.key),
    ...viewStats.by_year.messi.map((row) => row.key),
  ])].sort();
  const value = (player: PlayerId, year: string) => viewStats.by_year[player].find((row) => row.key === year)?.goals || 0;
  const max = Math.max(1, ...years.flatMap((year) => [value("ronaldo", year), value("messi", year)]));
  const width = 640;
  const height = 240;
  const pad = { l: 28, r: 8, t: 16, b: 28 };
  const x = (index: number) => pad.l + (index * (width - pad.l - pad.r)) / Math.max(1, years.length - 1);
  const y = (goals: number) => pad.t + (1 - goals / max) * (height - pad.t - pad.b);
  const path = (player: PlayerId) => years.map((year, index) => `${index ? "L" : "M"}${x(index).toFixed(1)},${y(value(player, year)).toFixed(1)}`).join(" ");
  const peak = (player: PlayerId) => years.reduce((best, year) => value(player, year) > best.goals ? { year, goals: value(player, year) } : best, { year: years[0], goals: 0 });
  return (
    <article className="dash-card">
      <h3>Goals by calendar year</h3>
      <svg viewBox={`0 0 ${width} ${height}`} className="year-chart" role="img" aria-label="Goals by calendar year">
        <path d={path("ronaldo")} fill="none" stroke="#F6AE00" strokeWidth="2.5" />
        <path d={path("messi")} fill="none" stroke="#00D8F6" strokeWidth="2.5" />
        {years.filter((_, index) => index % 4 === 0).map((year) => (
          <text key={year} x={x(years.indexOf(year))} y={height - 8} fill="#8A9BAD" fontSize="10">{year}</text>
        ))}
      </svg>
      <p className="stat-note">Peak year in this log: Ronaldo {peak("ronaldo").goals} in {peak("ronaldo").year}, Messi {peak("messi").goals} in {peak("messi").year}.</p>
    </article>
  );
}

export function CategoryBars() {
  const order = ["domestic_league", "domestic_cup", "continental", "international_tournament", "international_friendly"] as const;
  const labels: Record<string, string> = {
    domestic_league: "Domestic league",
    domestic_cup: "Domestic cup",
    continental: "Continental",
    international_tournament: "International tournaments",
    international_friendly: "International friendlies",
  };
  const max = Math.max(...order.map((key) => Math.max(summary.players.ronaldo.goals_by_category[key], summary.players.messi.goals_by_category[key])));
  return (
    <article className="dash-card">
      <h3>Goals by competition</h3>
      {order.map((key) => (
        <div className="paired" key={key}>
          <span>{labels[key]}</span>
          <i className="ron" style={{ width: `${(summary.players.ronaldo.goals_by_category[key] / max) * 100}%` }} />
          <b className="name-ronaldo">{summary.players.ronaldo.goals_by_category[key]}</b>
          <i className="mes" style={{ width: `${(summary.players.messi.goals_by_category[key] / max) * 100}%` }} />
          <b className="name-messi">{summary.players.messi.goals_by_category[key]}</b>
        </div>
      ))}
    </article>
  );
}

export function InternationalBars() {
  const keys = [...new Set([...viewStats.international.ronaldo, ...viewStats.international.messi].map((row) => row.key))];
  return (
    <article className="dash-card">
      <h3>International tournaments</h3>
      <div className="intl-bars">
        {keys.map((key) => {
          const ronaldo = viewStats.international.ronaldo.find((row) => row.key === key);
          const messi = viewStats.international.messi.find((row) => row.key === key);
          const max = Math.max(ronaldo?.goals || 0, messi?.goals || 0, 1);
          return (
            <div key={key}>
              <span>{ronaldo?.label || messi?.label}</span>
              <i className="ron" style={{ height: `${((ronaldo?.goals || 0) / max) * 72}px` }} />
              <i className="mes" style={{ height: `${((messi?.goals || 0) / max) * 72}px` }} />
              <small className="name-ronaldo">{ronaldo?.goals || 0}</small>
              <small className="name-messi">{messi?.goals || 0}</small>
            </div>
          );
        })}
      </div>
    </article>
  );
}

export function Scoreboard() {
  const row = headToHead.summary;
  return (
    <div className="scoreboard">
      <article className="dash-card">
        <p className="kicker">Meetings</p>
        <b>{row.matches}</b>
      </article>
      <article className="dash-card ronaldo">
        <p className="kicker">Ronaldo</p>
        <b>{row.ronaldo.wins}–{row.ronaldo.draws}–{row.ronaldo.losses}</b>
        <span>{row.ronaldo.goals} goals · {row.ronaldo.assists} assists</span>
      </article>
      <article className="dash-card messi">
        <p className="kicker">Messi</p>
        <b>{row.messi.wins}–{row.messi.draws}–{row.messi.losses}</b>
        <span>{row.messi.goals} goals · {row.messi.assists} assists</span>
      </article>
    </div>
  );
}

export function SegmentRing({ player }: { player: PlayerId }) {
  const goals = Math.min(road.players[player].goals, road.milestone);
  const colour = COLOUR[player];
  const ticks = Array.from({ length: 1000 }, (_, index) => {
    const angle = -Math.PI / 2 + (index / 1000) * Math.PI * 2;
    const inner = 70;
    const outer = index < goals ? 88 : 80;
    return {
      x1: 100 + Math.cos(angle) * inner,
      y1: 100 + Math.sin(angle) * inner,
      x2: 100 + Math.cos(angle) * outer,
      y2: 100 + Math.sin(angle) * outer,
      on: index < goals,
    };
  });
  const low = road.players[player].projection.matches_low;
  const high = road.players[player].projection.matches_high;
  return (
    <figure className={`segment-ring ${player}`}>
      <svg viewBox="0 0 200 200" role="img" aria-label={`${goals} of 1000 top-level goals`}>
        {ticks.map((tick, index) => (
          <line key={index} x1={tick.x1} y1={tick.y1} x2={tick.x2} y2={tick.y2} stroke={tick.on ? colour : "#1E2A33"} strokeWidth="1.1" />
        ))}
        <text x="100" y="96" textAnchor="middle" fill="#F2F5F8" fontSize="28" fontFamily="var(--font-display), sans-serif">{int(road.players[player].remaining)}</text>
        <text x="100" y="114" textAnchor="middle" fill="#8A9BAD" fontSize="9">TO GO</text>
      </svg>
      <figcaption className="stat-note">
        {goals} segments lit of 1,000.
        {low != null && high != null ? ` Recent windows: ${low === high ? low : `${low}–${high}`} matches, not a date.` : " No recent scoring rate, so no match range."}
      </figcaption>
    </figure>
  );
}

export function minutesPerGoal(player: PlayerId): string {
  const row = summary.players[player];
  return (row.minutes_top_level / row.goals_top_level).toLocaleString("en-GB", { maximumFractionDigits: 0 });
}
