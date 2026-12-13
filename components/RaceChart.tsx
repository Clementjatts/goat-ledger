"use client";

import { useEffect, useMemo, useState } from "react";
import race from "@/data/generated/race.json";
import { useStatView } from "@/components/StatView";
import { int, prettyDate } from "@/lib/format";
import { MethodNote } from "@/components/MethodNote";

type Series = "goals" | "assists";
type Axis = "age" | "match";

export function RaceChart() {
  const { basis } = useStatView();
  const [series, setSeries] = useState<Series>("goals");
  const [axis, setAxis] = useState<Axis>("age");
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => setReduced(media.matches);
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, []);

  const points = useMemo(() => buildPoints(axis, series, basis), [axis, series, basis]);
  const maxIndex = Math.max(0, points.length - 1);
  const safeIndex = Math.min(index, maxIndex);

  useEffect(() => {
    if (reduced) {
      setIndex(9999);
      return undefined;
    }
    setIndex(0);
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 1400);
      const eased = 1 - (1 - t) ** 3;
      setIndex(Math.round(maxIndex * eased));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [reduced, maxIndex, axis, series]);

  useEffect(() => {
    if (!playing || reduced) return undefined;
    const timer = window.setInterval(() => {
      setIndex((value) => (value >= maxIndex ? 0 : value + 1));
    }, axis === "age" ? 700 : 40);
    return () => window.clearInterval(timer);
  }, [playing, reduced, maxIndex, axis]);

  const current = points[safeIndex];
  const caption = `${series === "goals" ? "Cumulative goals" : "Cumulative assists"} ${axis === "age" ? "before each birthday" : "after each top-level match"}`;
  const width = 1100;
  const height = 320;
  const pad = { l: 44, r: 16, t: 18, b: 32 };
  const rawMax = Math.max(1, ...points.flatMap((point) => [point.ronaldo, point.messi]));
  const max = rawMax > 100 ? Math.ceil(rawMax / 100) * 100 : rawMax > 10 ? Math.ceil(rawMax / 10) * 10 : Math.max(1, Math.ceil(rawMax));
  const x = (i: number) => pad.l + (i * (width - pad.l - pad.r)) / Math.max(1, points.length - 1);
  const y = (value: number) => pad.t + (1 - value / max) * (height - pad.t - pad.b);
  const pathFor = (key: "ronaldo" | "messi") => points
    .slice(0, safeIndex + 1)
    .map((point, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(point[key]).toFixed(1)}`)
    .join(" ");

  return (
    <>
      <p className="lede">Both careers, drawn as they accumulated. Move along by age, or by match.</p>
      <div className="toggles">
        <button type="button" aria-pressed={series === "goals"} onClick={() => setSeries("goals")}>Goals</button>
        <button type="button" aria-pressed={series === "assists"} onClick={() => setSeries("assists")}>Assists</button>
        <button type="button" aria-pressed={axis === "age"} onClick={() => { setAxis("age"); setIndex(9999); setPlaying(false); }}>By age</button>
        <button type="button" aria-pressed={axis === "match"} onClick={() => { setAxis("match"); setIndex(9999); setPlaying(false); }}>By match</button>
        {reduced ? null : (
          <button type="button" aria-pressed={playing} onClick={() => setPlaying((value) => !value)}>{playing ? "Pause" : "Play"}</button>
        )}
      </div>
      <div className="side-legend"><span className="name-ronaldo">Ronaldo</span><span className="name-messi">Messi</span></div>
      <svg className="age-chart race-chart" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={caption}>
        {[0, Math.round(max / 2), max].map((tick) => (
          <g key={tick}>
            <line x1={pad.l} x2={width - pad.r} y1={y(tick)} y2={y(tick)} stroke="#C9A96E" strokeOpacity="0.28" />
            <text x="0" y={y(tick) + 4}>{tick}</text>
          </g>
        ))}
        <path d={pathFor("ronaldo")} fill="none" stroke="#F6AE00" strokeWidth="2.5" />
        <path d={pathFor("messi")} fill="none" stroke="#00D8F6" strokeWidth="2.5" />
        {points.map((point, index) => {
          if (axis !== "age" || index > safeIndex) return null;
          const age = Number(point.label.replace(/\D/g, ""));
          if (![20, 25, 30, 35, 40].includes(age)) return null;
          return (
            <g key={age}>
              <circle cx={x(index)} cy={y(point.ronaldo)} r="4" fill="#F6AE00" />
              <circle cx={x(index)} cy={y(point.messi)} r="4" fill="#00D8F6" />
              <text x={x(index)} y={height - 6} textAnchor="middle" fill="#D8DEE4" fontSize="10">{age}</text>
            </g>
          );
        })}
        {current ? (
          <>
            <line x1={x(safeIndex)} x2={x(safeIndex)} y1={pad.t} y2={height - pad.b} stroke="#C9A96E" strokeOpacity="0.45" />
            <circle cx={x(safeIndex)} cy={y(current.ronaldo)} r="3.2" fill="#F6AE00" />
            <circle cx={x(safeIndex)} cy={y(current.messi)} r="3.2" fill="#00D8F6" />
          </>
        ) : null}
      </svg>
      <label className="race-scrub">
        <span className="label">{axis === "age" ? "Birthday" : "Match"}</span>
        <input
          type="range"
          min={0}
          max={maxIndex}
          value={safeIndex}
          aria-valuetext={current ? current.label : ""}
          onChange={(event) => { setPlaying(false); setIndex(Number(event.target.value)); }}
        />
      </label>
      <p className="race-readout tooltip-card" aria-live="polite">
        {current ? (
          <>
            <span>{current.label}</span>
            <span className="name-ronaldo">Ronaldo {int(current.ronaldo)}</span>
            <span className="name-messi">Messi {int(current.messi)}</span>
          </>
        ) : "No matches in this series."}
      </p>
      <p className="stat-note">
        {basis === "np" && series === "goals" ? "Non-penalty is on, so the goal line leaves penalties out. " : ""}
        {series === "assists" ? "Assists follow the header switch for the rate pages, but this line is always the assist total. " : ""}
        {reduced ? "Animation stays off because reduced motion is on. The slider still moves the chart." : "Play walks the line. Pause, or move the slider, to stop it."}
      </p>
      <MethodNote>{race.definition}</MethodNote>
    </>
  );
}

function buildPoints(axis: Axis, series: Series, basis: "all" | "np") {
  if (axis === "age") {
    return race.age.filter((point) => point.age >= 17 && point.age <= 42).map((point) => ({
      label: `Before age ${point.age}`,
      ronaldo: series === "assists" ? point.ronaldo_assists : basis === "np" ? point.ronaldo_non_penalty : point.ronaldo_goals,
      messi: series === "assists" ? point.messi_assists : basis === "np" ? point.messi_non_penalty : point.messi_goals,
    }));
  }
  const length = Math.max(race.by_match.ronaldo.dates.length, race.by_match.messi.dates.length);
  const points = [];
  for (let i = 0; i < length; i += 1) {
    const ronaldoDate = race.by_match.ronaldo.dates[i];
    const messiDate = race.by_match.messi.dates[i];
    const key = series === "assists" ? "assists" : basis === "np" ? "non_penalty" : "goals";
    points.push({
      label: `Match ${i + 1}${ronaldoDate || messiDate ? ` · Ronaldo ${ronaldoDate ? prettyDate(ronaldoDate) : "—"} · Messi ${messiDate ? prettyDate(messiDate) : "—"}` : ""}`,
      ronaldo: race.by_match.ronaldo[key][i] ?? race.by_match.ronaldo[key].at(-1) ?? 0,
      messi: race.by_match.messi[key][i] ?? race.by_match.messi[key].at(-1) ?? 0,
    });
  }
  return points;
}
