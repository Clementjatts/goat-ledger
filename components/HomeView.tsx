"use client";

import { useMemo, useState } from "react";
import { AgeChart } from "@/components/AgeChart";
import { CountUp } from "@/components/CountUp";
import { Engraving } from "@/components/Engraving";
import { RoadModule } from "@/components/RoadModule";
import { useStatView } from "@/components/StatView";
import { summary, viewStats, PLAYER_META, type PlayerId } from "@/lib/data";
import { int, num } from "@/lib/format";
import { careerNumber, coverageLine, rateLabel } from "@/lib/stats";

type GoalOption = {
  id: string;
  label: string;
  as_of: string;
  messi: number;
  ronaldo: number;
  note: string;
};

const players = summary.players;

export function HomeView() {
  const options = useMemo<GoalOption[]>(() => {
    const ledger: GoalOption = {
      id: "ledger",
      label: "Source: This ledger",
      as_of: summary.retrieved_on,
      messi: players.messi.goals_top_level,
      ronaldo: players.ronaldo.goals_top_level,
      note: "Top-level senior matches. Messi is still the Wikipedia list of 4 December 2026 (937). Ronaldo is 989, one above that list’s 988, after the 12 December 2026 league goal. The rows are the goal log.",
    };
    const published = summary.published.goals
      .filter((source) => source.messi != null && source.ronaldo != null)
      .map((source) => ({
        id: source.id,
        label: `Source: ${source.label}`,
        as_of: source.as_of,
        messi: source.messi as number,
        ronaldo: source.ronaldo as number,
        note: source.note,
      }));
    return [ledger, ...published];
  }, []);
  const [sourceId, setSourceId] = useState(options[0].id);
  const source = options.find((option) => option.id === sourceId) ?? options[0];
  const { basis, rate } = useStatView();
  const ledgerSource = source.id === "ledger";

  return (
    <div className="page-home">
      <section className="hero-stage" aria-label="Career goals">
        <div className="stadium" aria-hidden="true">
          <img src="/bg/stadium.webp" alt="" width={1920} height={1180} fetchPriority="high" decoding="async" />
        </div>
        <div className="guilloche left" aria-hidden="true"><Engraving /></div>
        <div className="guilloche right" aria-hidden="true"><Engraving /></div>
        <div className="hero-split">
          {(["ronaldo", "messi"] as PlayerId[]).map((player) => (
            <article key={player} className={`portrait portrait-${player}`}>
              <picture>
                <source
                  type="image/avif"
                  srcSet={`/photos/${player}-hero-v3-640.avif 640w, /photos/${player}-hero-v3-1100.avif 1100w`}
                  sizes="(max-width: 800px) 100vw, 50vw"
                />
                <source
                  type="image/webp"
                  srcSet={`/photos/${player}-hero-v3-640.webp 640w, /photos/${player}-hero-v3-1100.webp 1100w`}
                  sizes="(max-width: 800px) 100vw, 50vw"
                />
                <img
                  src={`/photos/${player}-hero-v3-1100.webp`}
                  alt={PLAYER_META[player].name}
                  width={1100}
                  height={player === "ronaldo" ? 1247 : 745}
                  fetchPriority={player === "ronaldo" ? "high" : "low"}
                  decoding="async"
                />
              </picture>
              <div className="portrait-copy">
                <div className="player-name">{PLAYER_META[player].name}</div>
                <h1 className="display"><CountUp value={source[player]} /></h1>
                <div className="goal-caption">
                  <span>Top-level career goals</span>
                  <span className="caption-rule" aria-hidden="true" />
                </div>
                {ledgerSource && basis === "np" ? (
                  <div className="goal-sub">{int(viewStats.players[player].non_penalty)} non-penalty</div>
                ) : null}
                {ledgerSource && rate !== "total" ? (
                  <div className="goal-sub">{num(careerNumber(player, basis, rate))} {rateLabel(rate)}</div>
                ) : null}
              </div>
            </article>
          ))}
          <div className="vs-seal" aria-hidden="true">
            <svg viewBox="0 0 88 88">
              <circle cx="44" cy="44" r="36" fill="none" stroke="#C9A96E" strokeWidth="0.6" />
              <circle cx="44" cy="44" r="30" fill="none" stroke="#C9A96E" strokeWidth="0.35" />
              {Array.from({ length: 7 }, (_, index) => (
                <ellipse key={index} cx="44" cy="44" rx={8 + index * 3.2} ry={5 + index * 2} fill="none" stroke="#C9A96E" strokeWidth="0.35" />
              ))}
              <text x="44" y="50" textAnchor="middle" fill="#C9A96E" fontSize="16" fontFamily="var(--font-display), Didot, serif" fontStyle="italic">vs</text>
            </svg>
          </div>
        </div>
        <div className="frame hero-foot">
          <div className="stat-band">
            <StatRow player="ronaldo" />
            <div />
            <StatRow player="messi" />
          </div>
          <div className="hero-tools">
            <label>
              <span className="label">Goal source</span>
              <select className="source-select" value={sourceId} onChange={(event) => setSourceId(event.target.value)} aria-label="Goal source">
                {options.map((option) => (
                  <option key={option.id} value={option.id}>{option.label}</option>
                ))}
              </select>
            </label>
            <a className="open-ledger" href="#age">Open the ledger →</a>
          </div>
        </div>
      </section>
      <div className="frame page">
        <AgeChart />
        <RoadModule compact />
        <p className="stat-note">
          {ledgerSource
            ? `${basis === "np" ? "Non-penalty is the secondary line. " : ""}${rate !== "total" ? `The rate is ${rateLabel(rate)} over the top-level career. ` : ""}${coverageLine("ronaldo")} ${coverageLine("messi")} Assists are not split by penalty.`
            : "The goal switch follows this ledger. The large figures are the published source selected below."}
        </p>
        <p className="stat-note">
          {source.note} As of {source.as_of}. Assists in the row above are Transfermarkt’s top-level match feed ({int(players.ronaldo.assists_top_level)} and {int(players.messi.assists_top_level)}). Wikipedia’s compiled assists, via goatnumbers on 10 December 2026, are 261 and 428. Trophies are senior winning seasons on the Wikipedia honours lists. Messi’s two youth golds are counted on the trophies page.
        </p>
      </div>
    </div>
  );
}

function StatRow({ player }: { player: PlayerId }) {
  const row = players[player];
  const { rate } = useStatView();
  const assists = careerNumber(player, "all", rate, "assists");
  const assistLabel = rate === "per90" ? "Assists / 90" : rate === "per-match" ? "Assists / match" : "Assists";
  const stats = [
    ["Appearances", row.appearances_top_level],
    ["Trophies", player === "ronaldo" ? 35 : 45],
    ["Ballon d’Or", player === "ronaldo" ? 5 : 8],
  ] as const;
  return (
    <div className={`stat-row stat-row-${player}`}>
      <div className="stat">
        <div className="label">{assistLabel}</div>
        <b>{rate === "total" ? <CountUp value={row.assists_top_level} /> : num(assists)}</b>
      </div>
      {stats.map(([label, value]) => (
        <div className="stat" key={label}>
          <div className="label">{label}</div>
          <b><CountUp value={value} /></b>
        </div>
      ))}
    </div>
  );
}
