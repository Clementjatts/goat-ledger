"use client";

import anatomy from "@/data/generated/anatomy.json";
import { headToHead, road, summary, type PlayerId } from "@/lib/data";
import { int, noun, pluralise, prettyDate } from "@/lib/format";

export function MeetingWall() {
  return (
    <div className="meeting-wall" aria-label="All meetings">
      {headToHead.meetings.map((row) => {
        const winner = row.winner || "draw";
        const result = winner === "draw" ? "Draw" : winner === "ronaldo" ? "Ronaldo" : "Messi";
        const side = (player: "ronaldo" | "messi") => winner === "draw" || winner === player ? "" : "is-quiet";
        return (
          <article className={`meeting-line ${winner}`} key={`${row.date}-${row.competition_id}`}>
            <span className={`line ronaldo ${side("ronaldo")}`}>
              {pluralise(row.ronaldo.goals, "goal")} · {pluralise(row.ronaldo.assists, "assist")}
            </span>
            {" "}
            <span className="meeting-mid">
              <span className="label">{prettyDate(row.date)}</span>
              {" "}
              <strong>{result}</strong>
              {" "}
              <span>{row.competition}</span>
            </span>
            {" "}
            <span className={`line messi ${side("messi")}`}>
              {pluralise(row.messi.goals, "goal")} · {pluralise(row.messi.assists, "assist")}
            </span>
          </article>
        );
      })}
    </div>
  );
}

export function MilestoneRing({ player }: { player: PlayerId }) {
  const row = road.players[player];
  const total = road.milestone;
  const filled = Math.min(row.goals, total);
  const radius = 86;
  const circ = 2 * Math.PI * radius;
  const colour = player === "ronaldo" ? "#F6AE00" : "#00D8F6";
  const low = row.projection.matches_low;
  const high = row.projection.matches_high;
  return (
    <figure className="mile-ring">
      <svg viewBox="0 0 200 200" role="img" aria-label={`${filled} of ${total} top-level goals`}>
        <circle cx="100" cy="100" r={radius} fill="none" stroke="#1E2A33" strokeWidth="14" />
        <circle
          cx="100" cy="100" r={radius} fill="none" stroke={colour} strokeWidth="14"
          strokeDasharray={`${(filled / total) * circ} ${circ}`}
          strokeLinecap="butt" transform="rotate(-90 100 100)"
        />
        <text x="100" y="96" textAnchor="middle" fill="#F2F5F8" fontSize="28" fontFamily="var(--font-display), sans-serif">{int(row.remaining)}</text>
        <text x="100" y="116" textAnchor="middle" fill="#8A9BAD" fontSize="10">TO GO</text>
      </svg>
      <figcaption className="stat-note">
        {low != null && high != null
          ? `At the recent windows, that is ${low === high ? pluralise(low, "match") : `${int(low)}–${int(high)} ${noun(high, "match")}`}. Not a calendar date.`
          : "No scoring rate in the recent windows, so there is no match range."}
      </figcaption>
    </figure>
  );
}

export function MinuteClock({ player }: { player: PlayerId }) {
  const bands = anatomy.players[player].minute_bands;
  const max = Math.max(...bands.map((band) => band.goals), 1);
  const colour = player === "ronaldo" ? "#F6AE00" : "#00D8F6";
  return (
    <svg className="minute-clock" viewBox="0 0 320 220" role="img" aria-label={`Goals by minute for ${player === "ronaldo" ? "Ronaldo" : "Messi"}: ${bands.map((band) => `${band.band}, ${band.goals}`).join("; ")}`}>
      {bands.map((band, index) => {
        const height = 16 + (band.goals / max) * 120;
        const x = 16 + index * 34;
        return (
          <g key={band.band}>
            <rect x={x} y={160 - height} width="24" height={height} rx="6" fill={colour} opacity={0.35 + (band.goals / max) * 0.65} />
            <text x={x + 12} y="180" textAnchor="middle" fill="#8A9BAD" fontSize="8">{band.band}</text>
          </g>
        );
      })}
    </svg>
  );
}

export function PartnerStars({ player }: { player: PlayerId }) {
  const stars = summary.partners[player].top_scorers.slice(0, 10);
  const max = Math.max(...stars.map((star) => star.count), 1);
  const colour = player === "ronaldo" ? "#F6AE00" : "#00D8F6";
  return (
    <svg className="star-map" viewBox="0 0 360 220" role="img" aria-label={`Scorers set up most often by ${player === "ronaldo" ? "Ronaldo" : "Messi"}: ${stars.map((star) => `${star.name}, ${star.count}`).join("; ")}`}>
      <circle cx="180" cy="110" r="6" fill={colour} />
      {stars.map((star, index) => {
        const angle = (-Math.PI / 2) + (index / stars.length) * Math.PI * 2;
        const reach = 48 + (star.count / max) * 58;
        const x = 180 + Math.cos(angle) * reach;
        const y = 110 + Math.sin(angle) * reach * 0.72;
        const radius = 4 + (star.count / max) * 10;
        return (
          <g key={star.name}>
            <line x1="180" y1="110" x2={x} y2={y} stroke={colour} strokeOpacity="0.35" />
            <circle cx={x} cy={y} r={radius} fill={colour} fillOpacity="0.85" />
            <text x={x} y={y + radius + 10} textAnchor="middle" fill="#D8DEE4" fontSize="9">{star.name.split(" ").slice(-1)}</text>
          </g>
        );
      })}
    </svg>
  );
}

export function SourceGaps() {
  const rows = [
    ["This ledger", summary.players.ronaldo.goals_top_level, summary.players.messi.goals_top_level],
    ...summary.published.goals.filter((row) => row.ronaldo != null && row.messi != null).map((row) => [row.label, row.ronaldo as number, row.messi as number] as const),
  ];
  const max = Math.max(...rows.map((row) => Math.max(row[1] as number, row[2] as number)));
  return (
    <div className="source-gap">
      {rows.map((row) => (
        <div key={String(row[0])}>
          <span>{row[0]}</span>
          <i style={{ width: `${((row[1] as number) / max) * 100}%` }} title={`Ronaldo ${row[1]}, Messi ${row[2]}`} />
          <span>{row[1]} / {row[2]}</span>
        </div>
      ))}
    </div>
  );
}
