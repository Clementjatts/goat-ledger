"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AgeChart } from "@/components/AgeChart";
import { CountUp } from "@/components/CountUp";
import { RoadModule } from "@/components/RoadModule";
import { BodyDonut, minutesPerGoal } from "@/components/Dashboards";
import { ShareControl } from "@/components/ShareControl";
import { ThisWeek } from "@/components/ThisWeek";
import { OnThisDay } from "@/components/OnThisDay";
import { useStatView } from "@/components/StatView";
import { ViewControls } from "@/components/ViewControls";
import { summary, viewStats, PLAYER_META, type PlayerId } from "@/lib/data";
import { int, num, pluralise } from "@/lib/format";
import { compiledAssistsLine, ledgerGoalNote } from "@/lib/narrative";
import { path } from "@/lib/site";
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
      note: ledgerGoalNote(),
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
  const gap = source.ronaldo - source.messi;
  const goalMax = Math.max(source.ronaldo, source.messi, 1);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return undefined;
    const onScroll = () => {
      const shift = Math.max(-10, Math.min(10, window.scrollY * 0.04));
      document.querySelectorAll<HTMLElement>(".hero-portrait").forEach((node, index) => {
        node.style.transform = `translateY(${index ? shift : -shift}px)`;
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className="page-home">
      <ViewControls />
      <section className="hero-stage" aria-label="Career goals">
        <div className="hero-board">
          <HeroCard player="ronaldo" source={source} ledgerSource={ledgerSource} basis={basis} rate={rate} />
          <div className="vs-ring" aria-label={`Goal gap ${gap}`}>
            <span>Gap <strong>{gap > 0 ? `+${int(gap)}` : int(gap)}</strong></span>
          </div>
          <HeroCard player="messi" source={source} ledgerSource={ledgerSource} basis={basis} rate={rate} />
        </div>
        <div className="pair-bars" aria-hidden="true">
          <div className="pair-bar">
            <i className="ron" style={{ width: `${(source.ronaldo / goalMax) * 100}%` }} />
            <em>Goals</em>
            <i className="mes" style={{ width: `${(source.messi / goalMax) * 100}%` }} />
          </div>
        </div>
        <div className="dash-grid home-extra">
          {(["ronaldo", "messi"] as PlayerId[]).map((player) => (
            <article key={player} className={`dash-card ${player}`}>
              <h3>{PLAYER_META[player].short}</h3>
              <div className="home-tiles">
                <div className="stat"><span className="label">Winning goals</span>{" "}<b className="stat-value">{int(players[player].goals_winning)}</b></div>
                <div className="stat"><span className="label">Minutes / goal</span>{" "}<b className="stat-value">{minutesPerGoal(player)}</b></div>
                <div className="stat"><span className="label">Goals + assists</span>{" "}<b className="stat-value">{int(players[player].goals_top_level + players[player].assists_top_level)}</b></div>
                <div className="stat"><span className="label">3+ in a match</span>{" "}<b className="stat-value">{int(players[player].hat_tricks)}</b></div>
              </div>
              <BodyDonut player={player} />
            </article>
          ))}
        </div>
        <div className="frame hero-foot">
          <div className="hero-tools">
            <label>
              <span className="label">Goal source</span>
              <select className="source-select" value={sourceId} onChange={(event) => setSourceId(event.target.value)} aria-label="Goal source">
                {options.map((option) => (
                  <option key={option.id} value={option.id}>{option.label}</option>
                ))}
              </select>
            </label>
            <ShareControl cardId="goals" pathname="/" />
          </div>
        </div>
      </section>
      <ThisWeek />
      <OnThisDay />
      <div className="frame page">
        <AgeChart />
        <RoadModule compact />
        <p className="stat-note">
          {ledgerSource
            ? `${basis === "np" ? "Non-penalty is the secondary line. " : ""}${rate !== "total" ? `The rate is ${rateLabel(rate)} over the top-level career. ` : ""}${coverageLine("ronaldo")} ${coverageLine("messi")} Assists are not split by penalty.`
            : "The goal switch follows this ledger. The large figures are the published source selected below."}
        </p>
        <p className="stat-note">
          {source.note} As of {source.as_of}. Assists in the row above are Transfermarkt’s top-level match feed ({int(players.ronaldo.assists_top_level)} and {int(players.messi.assists_top_level)}). {compiledAssistsLine()} Trophies are senior winning seasons on the Wikipedia honours lists. Messi’s two youth golds are counted on the trophies page.
        </p>
      </div>
    </div>
  );
}

function HeroCard({ player, source, ledgerSource, basis, rate }: {
  player: PlayerId;
  source: GoalOption;
  ledgerSource: boolean;
  basis: "all" | "np";
  rate: "total" | "per90" | "per-match";
}) {
  const row = players[player];
  return (
    <article className={`hero-card ${player}`} onPointerMove={(event) => {
      const rect = event.currentTarget.getBoundingClientRect();
      event.currentTarget.style.setProperty("--mx", `${event.clientX - rect.left}px`);
      event.currentTarget.style.setProperty("--my", `${event.clientY - rect.top}px`);
    }}>
      <div className="hero-top">
        <div className="hero-copy">
          <p className="kicker">{player === "ronaldo" ? "Portugal" : "Argentina"}</p>
          <h2>{PLAYER_META[player].short}</h2>
          <p className="lede">{PLAYER_META[player].name}</p>
        </div>
        <Link href={path(`/profile/${player}`)} className="hero-portrait profile-link" aria-label={`${PLAYER_META[player].name} profile`}>
          <img src={`/players/${player}-cutout-glow.webp`} alt="" width={480} height={640} />
        </Link>
      </div>
      <div className="hero-stats">
        <div className="hero-stat stat">
          <b className="stat-value"><CountUp value={ledgerSource && basis === "np" ? viewStats.players[player].non_penalty : source[player]} /></b>
          {" "}
          <span className="label">{ledgerSource && basis === "np" ? "Non-penalty goals" : "Top-level goals"}</span>
          {ledgerSource && rate !== "total" ? <>{" "}<span className="stat-caption">{num(careerNumber(player, basis, rate))} {rateLabel(rate)}</span></> : null}
        </div>
        <div className="hero-stat stat">
          <b className="stat-value"><CountUp value={row.assists_top_level} /></b>
          {" "}
          <span className="label">Assists</span>
          {" "}
          <span className="stat-caption">{pluralise(row.appearances_top_level, "app")}</span>
        </div>
      </div>
      <div className="hero-mini">
        <div className="stat"><span className="label">Appearances</span>{" "}<b className="stat-value">{int(row.appearances_top_level)}</b></div>
        <div className="stat"><span className="label">Penalties</span>{" "}<b className="stat-value">{int(row.goals_penalty)}</b></div>
        <div className="stat"><span className="label">Minutes</span>{" "}<b className="stat-value">{int(row.minutes_top_level)}</b></div>
      </div>
    </article>
  );
}

