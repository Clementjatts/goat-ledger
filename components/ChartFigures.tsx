"use client";

import { summary, viewStats, PLAYER_META, PLAYER_ORDER, type PlayerId } from "@/lib/data";
import { int, noun, num } from "@/lib/format";
import { useStatView } from "@/components/StatView";
import { careerNumber, coverageLine, rateLabel } from "@/lib/stats";

function show(value: number | null, rate: string) {
  if (value == null || Number.isNaN(value)) return "—";
  return rate === "total" ? int(Math.round(value)) : num(value);
}

export function ChartFigures() {
  const { basis, rate } = useStatView();
  const ids = [...new Set([...viewStats.international.ronaldo, ...viewStats.international.messi].map((row) => row.key))];
  return (
    <>
      <div className="columns" id="type">
        {PLAYER_ORDER.map((player) => {
          const bar = player === "ronaldo" ? "var(--oxblood)" : "var(--slate)";
          const types = summary.charts[player].by_type.map((item) => ({
            ...item,
            value: basis === "np" && item.key === "penalty" ? 0 : item.value,
          }));
          const max = Math.max(1, ...types.map((item) => item.value));
          return (
            <section key={player}>
              <h3 className={player === "ronaldo" ? "name-ronaldo" : "name-messi"}>{PLAYER_META[player].name} · goal type</h3>
              {types.map((item) => (
                <div className="bar-row" key={item.key}>
                  <span>{item.key.replaceAll("_", " ")}</span>
                  <div className="bar-track"><i style={{ width: `${(item.value / max) * 100}%`, background: bar }} /></div>
                  <span>{item.value}</span>
                </div>
              ))}
            </section>
          );
        })}
      </div>
      <p className="stat-note">Goal type is a count of goals. Per 90 does not split one match by body part, so this chart stays in totals. Non-penalty sets the penalty row to zero and leaves the other rows as recorded.</p>
      <h2 className="ledger-title" style={{ fontSize: "2rem", marginTop: 40 }} id="international">International tournaments</h2>
      <p className="stat-note">
        {PLAYER_ORDER.map((player) => `${PLAYER_META[player].short}: ${coverageLine(player)}`).join(" ")}
        {" "}Figures below are {basis === "np" ? "non-penalty goals" : "all goals"}, {rateLabel(rate)}.
      </p>
      <div className="table-wrap has-stack">
        <table className="ledger-table loose">
          <thead>
            <tr><th>Tournament</th><th>Ronaldo G</th><th>Ronaldo A</th><th>Messi G</th><th>Messi A</th></tr>
          </thead>
          <tbody>
            {ids.map((id) => {
              const ronaldo = viewStats.international.ronaldo.find((row) => row.key === id);
              const messi = viewStats.international.messi.find((row) => row.key === id);
              return (
                <tr key={id}>
                  <td>{ronaldo?.label || messi?.label}</td>
                  <td>{show(figure(ronaldo, basis, rate, "goals"), rate)}</td>
                  <td>{show(figure(ronaldo, basis, rate, "assists"), rate)}</td>
                  <td>{show(figure(messi, basis, rate, "goals"), rate)}</td>
                  <td>{show(figure(messi, basis, rate, "assists"), rate)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <ol className="ledger-stack">
          {ids.map((id) => {
            const ronaldo = viewStats.international.ronaldo.find((row) => row.key === id);
            const messi = viewStats.international.messi.find((row) => row.key === id);
            return (
              <li key={id}>
                <div className="stack-top"><span>{ronaldo?.label || messi?.label}</span></div>
                <div className="stack-mid"><span className="name-ronaldo">Ronaldo</span><span>{show(figure(ronaldo, basis, rate, "goals"), rate)} {noun(rate === "total" ? figure(ronaldo, basis, rate, "goals") : 2, "goal")} · {show(figure(ronaldo, basis, rate, "assists"), rate)} {noun(rate === "total" ? figure(ronaldo, basis, rate, "assists") : 2, "assist")}</span></div>
                <div className="stack-bot"><span className="name-messi">Messi</span><span>{show(figure(messi, basis, rate, "goals"), rate)} {noun(rate === "total" ? figure(messi, basis, rate, "goals") : 2, "goal")} · {show(figure(messi, basis, rate, "assists"), rate)} {noun(rate === "total" ? figure(messi, basis, rate, "assists") : 2, "assist")}</span></div>
              </li>
            );
          })}
        </ol>
      </div>
      <p className="stat-note">
        Career {rateLabel(rate)}: Ronaldo {show(careerNumber("ronaldo", basis, rate), rate)} {noun(rate === "total" ? careerNumber("ronaldo", basis, rate) : 2, "goal")} and {show(careerNumber("ronaldo", basis, rate, "assists"), rate)} {noun(rate === "total" ? careerNumber("ronaldo", basis, rate, "assists") : 2, "assist")}.
        Messi {show(careerNumber("messi", basis, rate), rate)} {noun(rate === "total" ? careerNumber("messi", basis, rate) : 2, "goal")} and {show(careerNumber("messi", basis, rate, "assists"), rate)} {noun(rate === "total" ? careerNumber("messi", basis, rate, "assists") : 2, "assist")}.
      </p>
    </>
  );
}

type Bucket = { goals: number; non_penalty: number; assists: number; matches: number; minutes: number } | undefined;

function figure(row: Bucket, basis: "all" | "np", rate: "total" | "per90" | "per-match", kind: "goals" | "assists") {
  if (!row) return null;
  const goals = kind === "assists" ? row.assists : basis === "np" ? row.non_penalty : row.goals;
  if (rate === "per90") return row.minutes ? (goals * 90) / row.minutes : null;
  if (rate === "per-match") return row.matches ? goals / row.matches : null;
  return goals;
}

export function RecordStrip() {
  const { basis, rate } = useStatView();
  return (
    <div className="h2h-summary">
      {PLAYER_ORDER.map((player) => (
        <article key={player} className={player === "ronaldo" ? "name-ronaldo" : "name-messi"}>
          <p className="kicker">{PLAYER_META[player as PlayerId].short}</p>
          <b>{show(careerNumber(player, basis, rate), rate)}</b>
          <span>{basis === "np" ? "Non-penalty goals" : "Top-level goals"} · {rateLabel(rate)}</span>
        </article>
      ))}
    </div>
  );
}
