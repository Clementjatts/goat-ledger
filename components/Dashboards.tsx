"use client";

import { useState } from "react";
import anatomy from "@/data/generated/anatomy.json";
import honoursJson from "@/data/generated/honours.json";
import awards from "@/data/generated/individual-honours.json";
import viewStats from "@/data/generated/view-stats.json";
import race from "@/data/generated/race.json";
import multiGames from "@/data/generated/multi-goal-games.json";
import goalsRonaldo from "@/data/generated/goals-ronaldo.json";
import { headToHead, road, summary, type PlayerId } from "@/lib/data";
import { int, noun, pluralise } from "@/lib/format";

const COLOUR = { ronaldo: "#F6AE00", messi: "#00D8F6" };

function showCount(value: number) {
  return Number.isInteger(value) ? String(value) : value.toLocaleString("en-GB", { maximumFractionDigits: 3 });
}

export function Butterfly({ label, left, right, max }: { label: string; left: number; right: number; max?: number }) {
  const scale = Math.max(max ?? Math.max(left, right), 0.0001);
  return (
    <div className="butterfly">
      <div className="arm arm-l">
        <b className="name-ronaldo">{showCount(left)}</b>
        <span className="track"><i style={{ width: `${(left / scale) * 100}%` }} /></span>
      </div>
      <span className="axis">{label}</span>
      <div className="arm arm-r">
        <span className="track"><i style={{ width: `${(right / scale) * 100}%` }} /></span>
        <b className="name-messi">{showCount(right)}</b>
      </div>
    </div>
  );
}

export function SideLegend() {
  return (
    <div className="side-legend">
      <span className="name-ronaldo">Ronaldo</span>
      <span className="name-messi">Messi</span>
    </div>
  );
}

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

function trophyBucket(competition: string, team: string): string {
  const name = competition.toLowerCase();
  if (/portugal|argentina/i.test(team) && !/u-?\d|olympic/i.test(team)) return "Country";
  if (/premier league|la liga|serie a|ligue 1|saudi pro league|mls cup|supporters/.test(name)) return "Domestic league";
  if (/champions league|uefa super cup|club world cup|arab club/.test(name)) return "Continental club";
  return "Domestic cup";
}

function groupTrophies(rows: { team: string; competition: string; count: number }[]) {
  const grouped = new Map<string, { team: string; bucket: string; count: number }>();
  for (const row of rows) {
    const bucket = trophyBucket(row.competition, row.team);
    const key = `${row.team}|${bucket}`;
    const current = grouped.get(key) || { team: row.team, bucket, count: 0 };
    current.count += row.count;
    grouped.set(key, current);
  }
  return [...grouped.values()].sort((a, b) => b.count - a.count);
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
      {(["ronaldo", "messi"] as PlayerId[]).map((player) => {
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
              {" "}
              <b>{senior}</b>
              {" "}
              <span>Senior winning seasons</span>
            </header>
            <ul>
              {groupTrophies(rows.filter((row) => !row.youth)).map((row) => (
                <li key={`${row.team}-${row.bucket}`}>
                  <svg className="trophy-pip" viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M5 1h6v2a3 3 0 0 1-6 0V1zM4 2H2v2a3 3 0 0 0 2.2 2.9A4.5 4.5 0 0 0 7 9.4V12H5v2h6v-2H9V9.4a4.5 4.5 0 0 0 2.8-2.5A3 3 0 0 0 14 4V2h-2v1a4 4 0 0 1-8 0V2z" /></svg>
                  <span>{row.count}× {row.bucket}</span>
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

function HonoursStatic() {
  const families = ["ballon", "boot", "fifa_best", "selection", "other"] as const;
  const label: Record<string, string> = { ballon: "Ballon d’Or", boot: "Golden boots", fifa_best: "FIFA Best", selection: "Team of the year", other: "Other" };
  const [family, setFamily] = useState("all");
  const count = (player: string, family: string) => awards.events.filter((event) => event.player === player && event.family === family).length;
  const start = Math.min(...awards.events.map((event) => event.sort));
  const end = Math.max(...awards.events.map((event) => event.sort));
  const years = Array.from({ length: end - start + 1 }, (_, index) => start + index);
  const maxFamily = Math.max(...families.map((family) => Math.max(count("ronaldo", family), count("messi", family))), 1);
  const flags = { ronaldo: "🇵🇹", messi: "🇦🇷" };
  return (
    <div className="honours-layout">
      <div>
        <div className="honour-heroes">
          {(["ronaldo", "messi"] as PlayerId[]).map((player) => (
            <article key={player} className={`dash-card ${player}`}>
              <p className="kicker"><span className="chip-flag">{flags[player]}</span> {player === "ronaldo" ? "Cristiano Ronaldo" : "Lionel Messi"}</p>
              {" "}
              <b className="stat-value">{awards.events.filter((event) => event.player === player).length}</b>
              {" "}
              <span>Awards</span>
            </article>
          ))}
        </div>
        <div className="pill-row" role="group" aria-label="Award family">
          {[["all", "All families"], ["ballon", "Ballon d’Or"], ["boot", "Golden boots"], ["fifa_best", "FIFA Best"], ["selection", "Selections"]].map(([id, name]) => (
            <button key={id} type="button" aria-pressed={family === id} onClick={() => setFamily(id)}>{name}</button>
          ))}
        </div>
        {(["ronaldo", "messi"] as PlayerId[]).map((player) => (
          <div className="tl-row" key={player}>
            <span className={player === "ronaldo" ? "name-ronaldo" : "name-messi"}>{player === "ronaldo" ? "Ronaldo" : "Messi"}</span>
            <div className="tl-track">
              {years.map((year) => {
                const marks = awards.events.filter((event) => event.player === player && event.sort === year && (family === "all" || event.family === family));
                return (
                  <div className="tl-cell" key={year}>
                    <small>{String(year).slice(2)}</small>
                    <div>
                      {marks.length ? marks.map((event) => <i key={event.award} className={`hex ${player === "ronaldo" ? "ron" : "mes"}`} title={`${event.award} ${event.season}`} />) : <i className="hex empty" />}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <article className="dash-card family-card">
        <h3>Award families</h3>
        <SideLegend />
        {families.map((family) => (
          <Butterfly key={family} label={label[family]} left={count("ronaldo", family)} right={count("messi", family)} max={maxFamily} />
        ))}
        <p className="stat-note">{awards.unparsed.length} lines had no year and are not on the timeline.</p>
      </article>
    </div>
  );
}

export function HonoursGrid() {
  return <HonoursStatic />;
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
  const pad = { l: 36, r: 36, t: 22, b: 28 };
  const x = (index: number) => pad.l + (index * (width - pad.l - pad.r)) / Math.max(1, years.length - 1);
  const y = (goals: number) => pad.t + (1 - goals / max) * (height - pad.t - pad.b);
  const path = (player: PlayerId) => years.map((year, index) => `${index ? "L" : "M"}${x(index).toFixed(1)},${y(value(player, year)).toFixed(1)}`).join(" ");
  const peak = (player: PlayerId) => years.reduce((best, year) => value(player, year) > best.goals ? { year, goals: value(player, year) } : best, { year: years[0], goals: 0 });
  return (
    <article className="dash-card">
      <h3>Goals by calendar year</h3>
      <SideLegend />
      <svg viewBox={`0 0 ${width} ${height}`} className="year-chart" role="img" aria-label="Goals by calendar year">
        <defs>
          <linearGradient id="area-ron" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#F6AE00" stopOpacity="0.45" /><stop offset="100%" stopColor="#F6AE00" stopOpacity="0" /></linearGradient>
          <linearGradient id="area-mes" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#00D8F6" stopOpacity="0.35" /><stop offset="100%" stopColor="#00D8F6" stopOpacity="0" /></linearGradient>
        </defs>
        <path d={`${path("messi")} L ${x(years.length - 1)},${height - pad.b} L ${x(0)},${height - pad.b} Z`} fill="url(#area-mes)" />
        <path d={`${path("ronaldo")} L ${x(years.length - 1)},${height - pad.b} L ${x(0)},${height - pad.b} Z`} fill="url(#area-ron)" />
        <path d={path("ronaldo")} fill="none" stroke="#F6AE00" strokeWidth="2.5" />
        <path d={path("messi")} fill="none" stroke="#00D8F6" strokeWidth="2.5" />
        {(["ronaldo", "messi"] as PlayerId[]).map((player) => {
          const best = peak(player);
          const index = years.indexOf(best.year);
          return <text key={player} x={x(index)} y={y(best.goals) - 8} textAnchor="middle" fill={player === "ronaldo" ? "#F6AE00" : "#00D8F6"} fontSize="11">{best.goals} · {best.year}</text>;
        })}
        {years.filter((_, index) => index % 4 === 0).map((year) => {
          const index = years.indexOf(year);
          const anchor = index === 0 ? "start" : index >= years.length - 2 ? "end" : "middle";
          return <text key={year} x={x(index)} y={height - 8} textAnchor={anchor} fill="#8A9BAD" fontSize="10">{year}</text>;
        })}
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
      <SideLegend />
      {order.map((key) => (
        <Butterfly
          key={key}
          label={labels[key]}
          left={summary.players.ronaldo.goals_by_category[key]}
          right={summary.players.messi.goals_by_category[key]}
          max={max}
        />
      ))}
    </article>
  );
}

export function InternationalBars() {
  const keys = [...new Set([...viewStats.international.ronaldo, ...viewStats.international.messi].map((row) => row.key))];
  const max = Math.max(1, ...keys.map((key) => {
    const ronaldo = viewStats.international.ronaldo.find((row) => row.key === key)?.goals || 0;
    const messi = viewStats.international.messi.find((row) => row.key === key)?.goals || 0;
    return Math.max(ronaldo, messi);
  }));
  return (
    <article className="dash-card">
      <h3>International tournaments</h3>
      <SideLegend />
      {keys.map((key) => {
        const ronaldo = viewStats.international.ronaldo.find((row) => row.key === key);
        const messi = viewStats.international.messi.find((row) => row.key === key);
        return (
          <Butterfly
            key={key}
            label={ronaldo?.label || messi?.label || key}
            left={ronaldo?.goals || 0}
            right={messi?.goals || 0}
            max={max}
          />
        );
      })}
    </article>
  );
}

export function Scoreboard() {
  const row = headToHead.summary;
  return (
    <div className="scoreboard">
      <article className="dash-card ronaldo">
        <p className="kicker">Ronaldo</p>
        <b>{row.ronaldo.wins}–{row.ronaldo.draws}–{row.ronaldo.losses}</b>
        <span>{pluralise(row.ronaldo.goals, "goal")} · {pluralise(row.ronaldo.assists, "assist")}</span>
      </article>
      <article className="dash-card">
        <p className="kicker">Meetings</p>
        <b>{row.matches}</b>
      </article>
      <article className="dash-card messi">
        <p className="kicker">Messi</p>
        <b>{row.messi.wins}–{row.messi.draws}–{row.messi.losses}</b>
        <span>{pluralise(row.messi.goals, "goal")} · {pluralise(row.messi.assists, "assist")}</span>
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
        {low != null && high != null ? ` Recent windows: ${low === high ? pluralise(low, "match") : `${low}–${high} ${noun(high, "match")}`}, not a date.` : " No recent scoring rate, so no match range."}
      </figcaption>
    </figure>
  );
}

export function CompareRadar() {
  const metrics = [
    ["Goals", summary.players.ronaldo.goals_top_level, summary.players.messi.goals_top_level],
    ["Assists", summary.players.ronaldo.assists_top_level, summary.players.messi.assists_top_level],
    ["Non-penalty", summary.players.ronaldo.goals_top_level - summary.players.ronaldo.goals_penalty, summary.players.messi.goals_top_level - summary.players.messi.goals_penalty],
    ["G+A / 90", summary.players.ronaldo.involvements_per_90_top_level, summary.players.messi.involvements_per_90_top_level],
    ["Winning goals", summary.players.ronaldo.goals_winning, summary.players.messi.goals_winning],
    ["Ballons d’Or", awards.events.filter((event) => event.player === "ronaldo" && event.family === "ballon").length, awards.events.filter((event) => event.player === "messi" && event.family === "ballon").length],
  ] as const;
  const point = (index: number, ratio: number) => {
    const angle = -Math.PI / 2 + (index / metrics.length) * Math.PI * 2;
    return [180 + Math.cos(angle) * 72 * ratio, 130 + Math.sin(angle) * 72 * ratio];
  };
  const polygon = (side: 1 | 2) => metrics.map((metric, index) => {
    const max = Math.max(metric[1], metric[2], 0.001);
    return point(index, metric[side] / max).join(",");
  }).join(" ");
  return (
    <article className="dash-card radar-card">
      <h3>Normalised radar</h3>
      <SideLegend />
      <svg viewBox="0 0 360 300" role="img" aria-label="Both players normalised to the higher figure on each axis">
        {[0.25, 0.5, 0.75, 1].map((ring) => (
          <polygon key={ring} points={metrics.map((_, index) => point(index, ring).join(",")).join(" ")} fill="none" stroke="rgb(255 255 255 / .12)" />
        ))}
        <polygon points={polygon(1)} fill="rgb(246 174 0 / .08)" stroke="#F6AE00" strokeWidth="2.4" />
        <polygon points={polygon(2)} fill="rgb(0 216 246 / .08)" stroke="#00D8F6" strokeWidth="2.4" />
        {metrics.map((metric, index) => {
          const max = Math.max(metric[1], metric[2], 0.001);
          const [goldX, goldY] = point(index, metric[1] / max);
          const [cyanX, cyanY] = point(index, metric[2] / max);
          const [labelX, labelY] = point(index, 1.22);
          return (
            <g key={metric[0]}>
              <circle cx={goldX} cy={goldY} r="3.6" fill="#F6AE00" />
              <circle cx={cyanX} cy={cyanY} r="3.6" fill="#00D8F6" />
              <text x={labelX} y={labelY} textAnchor="middle" fill="#D8DEE4" fontSize="10">{metric[0]}</text>
            </g>
          );
        })}
      </svg>
      <p className="stat-note">Each axis is that player’s figure divided by the higher of the two. A full point means he leads that measure. It is not a percentage of a career.</p>
    </article>
  );
}

export function RaceCards() {
  const ages = race.age.filter((point) => point.age >= 17 && point.age <= 42);
  const led = { ronaldo: 0, messi: 0, level: 0 };
  for (const point of ages) {
    if (point.ronaldo_goals > point.messi_goals) led.ronaldo += 1;
    else if (point.messi_goals > point.ronaldo_goals) led.messi += 1;
    else led.level += 1;
  }
  const at39 = ages.find((point) => point.age === 39);
  const ronaldoGoals = summary.players.ronaldo.goals_top_level;
  const messiGoals = summary.players.messi.goals_top_level;
  const gap = ronaldoGoals - messiGoals;
  const leader = gap === 0 ? "level" : gap > 0 ? "ronaldo" : "messi";
  const leaderName = leader === "ronaldo" ? "Ronaldo" : "Messi";
  const leaderClass = leader === "ronaldo" ? "name-ronaldo" : "name-messi";
  return (
    <div className="dash-grid three">
      <article className="dash-card">
        <h3>Who led at each age</h3>
        <div className="led-row">
          <p>
            <span className="label">Ronaldo</span>
            {" "}
            <b className="name-ronaldo">{led.ronaldo}</b>
          </p>
          <p>
            <span className="label">Level</span>
            {" "}
            <b>{led.level}</b>
          </p>
          <p>
            <span className="label">Messi</span>
            {" "}
            <b className="name-messi">{led.messi}</b>
          </p>
        </div>
        <p className="stat-note">Birthdays 17 to 42 in the birthday file. Each figure is how many of those birthdays that side was ahead.</p>
      </article>
      <article className="dash-card">
        <h3>On the 39th birthday</h3>
        <div className="birthday-pair">
          <p>
            <span className="label">Ronaldo</span>
            {" "}
            <b className="name-ronaldo">{at39 ? int(at39.ronaldo_goals) : "—"}</b>
          </p>
          <p>
            <span className="label">Messi</span>
            {" "}
            <b className="name-messi">{at39 ? int(at39.messi_goals) : "—"}</b>
          </p>
        </div>
        <p className="stat-note">Goals before that birthday, from the birthday file. Not the same-age day count above.</p>
      </article>
      <article className="dash-card gap-now">
        <h3>Gap now</h3>
        {leader === "level" ? <b>Level</b> : <b className={leaderClass}>{`${leaderName} +${int(Math.abs(gap))}`}</b>}
        <p className="gap-pair">
          <span className="name-ronaldo">{`Ronaldo ${int(ronaldoGoals)}`}</span>
          {" "}
          <span className="name-messi">{`Messi ${int(messiGoals)}`}</span>
        </p>
        <p className="stat-note">Top-level goals.</p>
      </article>
    </div>
  );
}

export function MultiBoard() {
  const top = multiGames.filter((game) => game.scope === "top_level");
  const tally = (player: string, kind: string) => top.filter((game) => game.player === player && game.kind === kind).length;
  const most = (player: string) => Math.max(...top.filter((game) => game.player === player).map((game) => game.goals));
  const years = [...new Set(top.map((game) => (game.season || game.date).slice(0, 4)))].sort();
  const heat = (player: string, year: string) => top.filter((game) => game.player === player && (game.season || game.date).startsWith(year)).length;
  const maxHeat = Math.max(1, ...years.flatMap((year) => [heat("ronaldo", year), heat("messi", year)]));
  const opponents = (player: string) => {
    const counts = new Map<string, number>();
    for (const game of top.filter((row) => row.player === player)) counts.set(game.opponent, (counts.get(game.opponent) || 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  };
  const comps = [...new Set(top.filter((game) => game.kind === "hat_trick").map((game) => game.competition))];
  const compCount = (player: string, competition: string) => top.filter((game) => game.player === player && game.kind === "hat_trick" && game.competition === competition).length;
  return (
    <div className="dash-grid">
      {(["ronaldo", "messi"] as PlayerId[]).map((player) => (
        <article key={player} className={`dash-card ${player}`}>
          <h3>{player === "ronaldo" ? "Ronaldo" : "Messi"}</h3>
          <div className="home-tiles">
            <div className="stat"><span className="label">Braces</span>{" "}<b className="stat-value">{tally(player, "brace")}</b></div>
            <div className="stat"><span className="label">Hat-tricks</span>{" "}<b className="stat-value">{tally(player, "hat_trick")}</b></div>
            <div className="stat"><span className="label">Four or more</span>{" "}<b className="stat-value">{tally(player, "four_plus")}</b></div>
            <div className="stat"><span className="label">Most in a game</span>{" "}<b className="stat-value">{most(player)}</b></div>
          </div>
        </article>
      ))}
      <article className="dash-card span-2">
        <h3>Multi-goal matches by season</h3>
        <SideLegend />
        <div className="season-butter">
          {years.map((year) => (
            <Butterfly key={year} label={year} left={heat("ronaldo", year)} right={heat("messi", year)} max={maxHeat} />
          ))}
        </div>
      </article>
      {(["ronaldo", "messi"] as PlayerId[]).map((player) => (
        <article key={`${player}-often`} className={`dash-card ${player}`}>
          <h3>Most often · {player === "ronaldo" ? "Ronaldo" : "Messi"}</h3>
          <ol className="rank-list">
            {opponents(player).map(([name, count], index) => (
              <li key={name}><span>{index + 1}</span><span>{name}</span><b className={player === "ronaldo" ? "name-ronaldo" : "name-messi"}>{count}</b></li>
            ))}
          </ol>
        </article>
      ))}
      <article className="dash-card span-2">
        <h3>Hat-tricks by competition</h3>
        <SideLegend />
        {comps.slice(0, 8).map((competition) => (
          <Butterfly
            key={competition}
            label={competition}
            left={compCount("ronaldo", competition)}
            right={compCount("messi", competition)}
            max={Math.max(1, ...comps.slice(0, 8).map((name) => Math.max(compCount("ronaldo", name), compCount("messi", name))))}
          />
        ))}
      </article>
    </div>
  );
}

export function VenueSplit() {
  const counts = { H: 0, A: 0, unmarked: 0 };
  for (const meeting of headToHead.meetings) {
    const goal = goalsRonaldo.find((row) => row.date === meeting.date && row.scope === "top_level");
    if (goal?.venue === "H") counts.H += 1;
    else if (goal?.venue === "A") counts.A += 1;
    else counts.unmarked += 1;
  }
  const max = Math.max(counts.H, counts.A, counts.unmarked, 1);
  return (
    <article className="dash-card">
      <h3>Ronaldo’s venue that day</h3>
      {([["Home", counts.H], ["Away", counts.A], ["No Ronaldo goal that day", counts.unmarked]] as const).map(([label, value]) => (
        <div className="paired" key={label}>
          <span>{label}</span>
          <i className="ron" style={{ width: `${(value / max) * 100}%` }} />
          <b>{value}</b>
        </div>
      ))}
      <p className="stat-note">Meetings do not store a ground. This uses the venue on Ronaldo’s top-level goal that date. A goalless meeting stays unmarked.</p>
    </article>
  );
}

export function minutesPerGoal(player: PlayerId): string {
  const row = summary.players[player];
  return (row.minutes_top_level / row.goals_top_level).toLocaleString("en-GB", { maximumFractionDigits: 0 });
}
