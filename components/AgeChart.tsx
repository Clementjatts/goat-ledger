"use client";

import { useMemo, useState } from "react";
import { useStatView } from "@/components/StatView";
import { viewStats } from "@/lib/data";
import { rateLabel } from "@/lib/stats";

type Mode = "goals" | "assists";
type Shape = "cumulative" | "year";

type Point = { age: number; messi_goals: number; ronaldo_goals: number; messi_assists: number; ronaldo_assists: number };

export function AgeChart() {
  const [mode, setMode] = useState<Mode>("goals");
  const [shape, setShape] = useState<Shape>("cumulative");
  const { basis, rate } = useStatView();
  const curve = viewStats.age;
  const series = useMemo(() => {
    const read = (point: (typeof curve)[number], previous: (typeof curve)[number], player: "ronaldo" | "messi", index: number) => {
      const goalsKey = basis === "np" ? `${player}_non_penalty` as const : `${player}_goals` as const;
      const stockKey = mode === "goals" ? goalsKey : `${player}_assists` as const;
      const total = shape === "cumulative" ? point[stockKey] : point[stockKey] - (index ? previous[stockKey] : 0);
      if (rate === "total") return total;
      if (rate === "per-match") {
        const matches = shape === "cumulative" ? point[`${player}_matches`] : point[`${player}_matches`] - (index ? previous[`${player}_matches`] : 0);
        return matches ? total / matches : 0;
      }
      const minutes = shape === "cumulative" ? point[`${player}_minutes`] : point[`${player}_minutes`] - (index ? previous[`${player}_minutes`] : 0);
      return minutes ? (total * 90) / minutes : 0;
    };
    return curve.map((point, index) => {
      const previous = curve[Math.max(0, index - 1)];
      return {
        age: point.age,
        ronaldo: read(point, previous, "ronaldo", index),
        messi: read(point, previous, "messi", index),
      };
    }).filter((point) => point.age >= 17 && point.age <= 41);
  }, [curve, mode, shape, basis, rate]);

  const width = 1100;
  const height = 280;
  const pad = { l: 36, r: 12, t: 16, b: 28 };
  const rawMax = Math.max(1, ...series.flatMap((point) => [point.ronaldo, point.messi]));
  const max = rawMax > 100 ? Math.ceil(rawMax / 100) * 100 : rawMax > 10 ? Math.ceil(rawMax / 10) * 10 : Math.max(1, Math.ceil(rawMax * 2) / 2);
  const x = (index: number) => pad.l + (index * (width - pad.l - pad.r)) / Math.max(1, series.length - 1);
  const y = (value: number) => pad.t + (1 - value / max) * (height - pad.t - pad.b);
  const pathFor = (key: "ronaldo" | "messi") => series.map((point, index) => `${index ? "L" : "M"}${x(index).toFixed(1)},${y(point[key]).toFixed(1)}`).join(" ");
  const ticks = [0, Math.round(max / 2), max];

  return (
    <section className="chart-block" id="age" aria-label="Goals and assists by age">
      <div className="chart-head">
        <h2>{mode === "goals" ? "Goals by age" : "Assists by age"}</h2>
        <div className="toggles">
          <button type="button" aria-pressed={mode === "goals"} onClick={() => setMode("goals")}>Goals</button>
          <button type="button" aria-pressed={mode === "assists"} onClick={() => setMode("assists")}>Assists</button>
          <button type="button" aria-pressed={shape === "cumulative"} onClick={() => setShape("cumulative")}>Cumulative</button>
          <button type="button" aria-pressed={shape === "year"} onClick={() => setShape("year")}>Each year</button>
        </div>
        <div className="legend">
          <span><i className="swatch ronaldo" /> Cristiano Ronaldo</span>
          <span><i className="swatch messi" /> Lionel Messi</span>
        </div>
      </div>
      <svg className="age-chart" viewBox={`0 0 ${width} ${height}`} role="img">
        <title>
          {shape === "cumulative" ? "Cumulative top-level totals before each birthday" : "Top-level totals scored during each year of age"}
        </title>
        {ticks.map((tick) => (
          <g key={tick}>
            <line x1={pad.l} x2={width - pad.r} y1={y(tick)} y2={y(tick)} stroke="#C9A96E" strokeOpacity="0.35" />
            <text x={0} y={y(tick) + 3}>{tick}</text>
          </g>
        ))}
        <path d={pathFor("ronaldo")} fill="none" stroke="#7A1E22" strokeWidth="1.6" />
        <path d={pathFor("messi")} fill="none" stroke="#4B6A8A" strokeWidth="1.6" />
        {series.map((point, index) => (
          <g key={point.age}>
            <circle cx={x(index)} cy={y(point.ronaldo)} r="2.2" fill="#7A1E22" />
            <circle cx={x(index)} cy={y(point.messi)} r="2.2" fill="#4B6A8A" />
            {point.age % 2 === 1 ? <text x={x(index)} y={height - 6} textAnchor="middle">{point.age}</text> : null}
          </g>
        ))}
      </svg>
      <p className="stat-note">
        {shape === "cumulative"
          ? "Cumulative top-level figures before each birthday. Youth and reserve matches are excluded."
          : "Top-level goals or assists scored from one birthday to the next. The line can fall. A cumulative total cannot."}
        {" "}Showing {basis === "np" && mode === "goals" ? "non-penalty goals" : mode}, {rateLabel(rate)}.
        {" "}Assist points use Transfermarkt’s match-feed count and are not split by penalty. Per 90 uses minutes known up to that birthday.
      </p>
    </section>
  );
}
