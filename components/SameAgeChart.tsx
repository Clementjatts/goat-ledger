"use client";

import { useEffect, useMemo, useState } from "react";
import { useStatView } from "@/components/StatView";
import { MethodNote } from "@/components/MethodNote";
import { longDate, pluralise } from "@/lib/format";
import {
  ageIndex,
  ageParts,
  formatAge,
  leadSegments,
  londonISO,
  lookup,
  readoutLine,
  splitIndex,
} from "@/lib/career-age.mjs";

type Series = "goals" | "assists" | "appearances";
type Point = {
  date: string;
  index: number;
  goals: number;
  nonPenalty: number;
  assists: number;
  appearances: number;
};
type Model = {
  asOf: string;
  dob: { ronaldo: string; messi: string };
  curves: { ronaldo: Point[]; messi: Point[] };
  definition: string;
};

const COLOUR = { ronaldo: "#F6AE00", messi: "#00D8F6" };
const WIDTH = 1100;
const HEIGHT = 390;
const PAD = { l: 52, r: 56, t: 42, b: 58 };

export function SameAgeChart({ model }: { model: Model }) {
  const { basis } = useStatView();
  const [series, setSeries] = useState<Series>("goals");
  const [asOf, setAsOf] = useState(model.asOf);
  const [index, setIndex] = useState(() => youngerIndex(model, model.asOf));

  useEffect(() => {
    const today = londonISO(new Date());
    if (today === model.asOf) return;
    setAsOf(today);
    setIndex(youngerIndex(model, today));
  }, [model]);

  const key = series === "goals" && basis === "np" ? "nonPenalty" : series;
  const unit = series === "assists" ? "assist" : series === "appearances" ? "appearance" : "goal";
  const today = useMemo(() => ({
    ronaldo: ageIndexOf(model.dob.ronaldo, asOf),
    messi: ageIndexOf(model.dob.messi, asOf),
  }), [model, asOf]);
  const x0 = Math.min(model.curves.ronaldo[0].index, model.curves.messi[0].index);
  const x1 = Math.max(today.ronaldo, today.messi);
  const safe = Math.min(x1, Math.max(x0, index));
  const age = splitIndex(safe);
  const label = formatAge(age.years, age.days);
  const reads = {
    ronaldo: lookup(model.curves.ronaldo, model.dob.ronaldo, age.years, age.days, asOf, key),
    messi: lookup(model.curves.messi, model.dob.messi, age.years, age.days, asOf, key),
  };
  const rText = reads.ronaldo.value == null ? "not at this age" : pluralise(reads.ronaldo.value, unit);
  const mText = reads.messi.value == null ? "not at this age" : pluralise(reads.messi.value, unit);
  const line = readoutLine(label, rText, mText);
  const rawMax = Math.max(
    1,
    ...(["ronaldo", "messi"] as const).map((player) => {
      const found = lookup(model.curves[player], model.dob[player], ageParts(model.dob[player], asOf).years, ageParts(model.dob[player], asOf).days, asOf, key);
      return found.value ?? 0;
    }),
  );
  const max = rawMax > 100 ? Math.ceil(rawMax / 100) * 100 : rawMax > 10 ? Math.ceil(rawMax / 10) * 10 : Math.max(1, Math.ceil(rawMax));
  const plotBottom = HEIGHT - PAD.b;
  const x = (value: number) => PAD.l + ((value - x0) * (WIDTH - PAD.l - PAD.r)) / Math.max(1, x1 - x0);
  const y = (value: number) => PAD.t + (1 - value / max) * (plotBottom - PAD.t);
  const segments = useMemo(
    () => leadSegments(
      model.curves.ronaldo,
      model.curves.messi,
      model.dob.ronaldo,
      model.dob.messi,
      x0,
      Math.min(today.ronaldo, today.messi),
      key,
      asOf,
    ) as { fromIndex: number; toIndex: number; leader: string }[],
    [model, x0, today, key, asOf],
  );

  function scrub(next: number) {
    setIndex(Math.min(x1, Math.max(x0, Math.round(next))));
  }

  return (
    <section className="same-age-panel" id="same-age" aria-label="Same-age race">
      <div className="same-age-head">
        <div>
          <p className="kicker">Same-age race</p>
          <h2>To the day.</h2>
        </div>
        <div className="toggles same-age-toggles" role="group" aria-label="What the lines count">
          {(["goals", "assists", "appearances"] as Series[]).map((id) => (
            <button key={id} type="button" aria-pressed={series === id} onClick={() => setSeries(id)}>
              {id === "goals" ? "Goals" : id === "assists" ? "Assists" : "Appearances"}
            </button>
          ))}
        </div>
      </div>
      <p className="lede">Cumulative top-level totals at the same age, in years and days.</p>
      <div className="side-legend">
        <span className="name-ronaldo">Ronaldo</span>
        <span className="name-messi">Messi</span>
      </div>
      <div className="same-age-scroll">
      <svg
        className="age-chart same-age-chart"
        preserveAspectRatio="xMidYMid meet"
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-label={line}
        onPointerMove={(event) => {
          const rect = event.currentTarget.getBoundingClientRect();
          const viewX = ((event.clientX - rect.left) / rect.width) * WIDTH;
          const span = WIDTH - PAD.l - PAD.r;
          scrub(x0 + ((viewX - PAD.l) / span) * (x1 - x0));
        }}
      >
        <defs>
          <linearGradient id="same-age-ron" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F6AE00" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#F6AE00" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="same-age-messi" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#00D8F6" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#00D8F6" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0, Math.round(max / 2), max].map((tick) => (
          <g key={tick}>
            <line x1={PAD.l} x2={WIDTH - PAD.r} y1={y(tick)} y2={y(tick)} stroke="#2A3A48" />
            <text x="0" y={y(tick) + 4}>{tick.toLocaleString("en-GB")}</text>
          </g>
        ))}
        {segments.map((segment) => (
          <rect
            key={`${segment.fromIndex}-${segment.leader}`}
            x={x(segment.fromIndex)}
            y={HEIGHT - 16}
            width={Math.max(0, x(segment.toIndex) - x(segment.fromIndex))}
            height="8"
            fill={segment.leader === "ronaldo" ? "#F6AE00" : segment.leader === "messi" ? "#00D8F6" : "#8A9BAD"}
            opacity={segment.leader === "level" ? 0.45 : 0.9}
          />
        ))}
        {(["ronaldo", "messi"] as const).map((player) => (
          <path key={`${player}-area`} d={areaPath(model.curves[player], asOf, key, x, y, plotBottom)} fill={`url(#same-age-${player === "ronaldo" ? "ron" : "messi"})`} />
        ))}
        {(["ronaldo", "messi"] as const).map((player) => (
          <path key={player} d={stepPath(model.curves[player], asOf, key, x, y)} fill="none" stroke={COLOUR[player]} strokeWidth="2.5" />
        ))}
        {(["ronaldo", "messi"] as const).map((player) => {
          const last = lastOn(model.curves[player], asOf);
          const end = today[player];
          if (!last || last.index >= end) return null;
          return (
            <line
              key={`${player}-held`}
              x1={x(last.index)}
              x2={x(end)}
              y1={y(last[key])}
              y2={y(last[key])}
              stroke={COLOUR[player]}
              strokeWidth="2"
              strokeDasharray="5 4"
            />
          );
        })}
        {(["ronaldo", "messi"] as const).map((player) => {
          const raw = x(today[player]);
          const nearEdge = raw > WIDTH - 72;
          return (
            <g key={`${player}-today`}>
              <line x1={raw} x2={raw} y1={PAD.t} y2={plotBottom} stroke={COLOUR[player]} strokeDasharray="2 3" strokeOpacity="0.8" />
              <text x={nearEdge ? WIDTH - 8 : raw} y={player === "ronaldo" ? 16 : 32} textAnchor={nearEdge ? "end" : "middle"} fill={COLOUR[player]} fontSize="11">Today</text>
            </g>
          );
        })}
        <line x1={x(safe)} x2={x(safe)} y1={PAD.t} y2={plotBottom} stroke="#F2F5F8" strokeOpacity="0.45" />
        {(["ronaldo", "messi"] as const).map((player) => {
          const value = reads[player].value;
          if (value == null) return null;
          return <circle key={`${player}-dot`} cx={x(safe)} cy={y(value)} r="4" fill={COLOUR[player]} />;
        })}
        {Array.from({ length: 13 }, (_, offset) => 18 + offset * 2).map((year) => {
          const at = ageIndex(year, 0);
          if (at < x0 || at > x1) return null;
          return <text key={year} x={x(at)} y={plotBottom + 18} textAnchor="middle">{year}y</text>;
        })}
      </svg>
      </div>
      <div className="same-age-jumps">
        <button type="button" onClick={() => scrub(today.ronaldo)}>Ronaldo today</button>
        <button type="button" onClick={() => scrub(today.messi)}>Messi today</button>
      </div>
      <label className="race-scrub">
        <span className="label">Age</span>
        <input
          type="range"
          min={x0}
          max={x1}
          value={safe}
          aria-valuetext={line}
          onChange={(event) => scrub(Number(event.target.value))}
        />
      </label>
      <p className="race-readout tooltip-card same-age-readout" aria-live="polite">
        <span>{`At ${label}`}</span>
        <span className="name-ronaldo">{`Ronaldo ${rText}`}</span>
        <span className="name-messi">{`Messi ${mText}`}</span>
      </p>
      <LeadLine label={label} ronaldo={reads.ronaldo.value} messi={reads.messi.value} unit={unit} />
      <p className="coverage-note">
        {`Top-level matches only. Youth and reserve games are not in these lines. A dashed stroke holds the total after the last recorded match. Today is ${longDate(asOf)}, Europe/London. The band under the chart marks who leads at each age: gold Ronaldo, cyan Messi, grey level.`}
        {basis === "np" && series === "goals" ? " Non-penalty is on, so penalties are left out of the goal line." : ""}
      </p>
      <MethodNote>{model.definition}</MethodNote>
    </section>
  );
}

function youngerIndex(model: Model, asOf: string) {
  return Math.min(ageIndexOf(model.dob.ronaldo, asOf), ageIndexOf(model.dob.messi, asOf));
}

function ageIndexOf(dob: string, asOf: string) {
  const age = ageParts(dob, asOf);
  return ageIndex(age.years, age.days);
}

function lastOn(curve: Point[], asOf: string) {
  let last: Point | null = null;
  for (const point of curve) {
    if (point.date > asOf) break;
    last = point;
  }
  return last;
}

function stepPath(curve: Point[], asOf: string, key: "goals" | "nonPenalty" | "assists" | "appearances", x: (value: number) => number, y: (value: number) => number) {
  const drawn = curve.filter((point) => point.date <= asOf);
  if (!drawn.length) return "";
  let path = `M${x(drawn[0].index).toFixed(1)} ${y(drawn[0][key]).toFixed(1)}`;
  for (let i = 1; i < drawn.length; i += 1) {
    path += ` H${x(drawn[i].index).toFixed(1)} V${y(drawn[i][key]).toFixed(1)}`;
  }
  return path;
}

function areaPath(curve: Point[], asOf: string, key: "goals" | "nonPenalty" | "assists" | "appearances", x: (value: number) => number, y: (value: number) => number, baseline: number) {
  const drawn = curve.filter((point) => point.date <= asOf);
  const line = stepPath(curve, asOf, key, x, y);
  if (!line || !drawn.length) return "";
  const end = drawn[drawn.length - 1];
  return `${line} L${x(end.index).toFixed(1)} ${baseline.toFixed(1)} L${x(drawn[0].index).toFixed(1)} ${baseline.toFixed(1)} Z`;
}

function LeadLine({ label, ronaldo, messi, unit }: { label: string; ronaldo: number | null; messi: number | null; unit: "goal" | "assist" | "appearance" }) {
  if (ronaldo == null && messi == null) return <p className="stat-note same-age-lead">{`Neither player has reached ${label}.`}</p>;
  if (ronaldo == null) {
    return (
      <p className="stat-note same-age-lead">
        <span>{`Ronaldo has not reached ${label}.`}</span>
        {" "}
        <span className="name-messi">{`Messi ${pluralise(messi, unit)}`}</span>
      </p>
    );
  }
  if (messi == null) {
    return (
      <p className="stat-note same-age-lead">
        <span>{`Messi has not reached ${label}.`}</span>
        {" "}
        <span className="name-ronaldo">{`Ronaldo ${pluralise(ronaldo, unit)}`}</span>
      </p>
    );
  }
  if (ronaldo === messi) return <p className="stat-note same-age-lead">{`Level at ${label}, ${pluralise(ronaldo, unit)} each.`}</p>;
  const leader = ronaldo > messi ? "ronaldo" : "messi";
  const name = leader === "ronaldo" ? "Ronaldo" : "Messi";
  const tone = leader === "ronaldo" ? "name-ronaldo" : "name-messi";
  return (
    <p className="stat-note same-age-lead">
      <span className={tone}>{name}</span>
      {" "}
      <span>{`leads at ${label} by`}</span>
      {" "}
      <span className={tone}>{pluralise(Math.abs(ronaldo - messi), unit)}</span>
    </p>
  );
}

