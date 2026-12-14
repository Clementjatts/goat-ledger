"use client";

import { useState } from "react";
import { useStatView } from "@/components/StatView";
import type { GoalBasis, RateMode } from "@/lib/stats";

const BASIS: [GoalBasis, string][] = [["all", "All goals"], ["np", "Non-penalty"]];
const RATES: [RateMode, string][] = [["total", "Totals"], ["per90", "Per 90"], ["per-match", "Per match"]];

export function ViewControls() {
  const { basis, rate, setBasis, setRate } = useStatView();
  const [open, setOpen] = useState(false);
  const basisLabel = BASIS.find(([id]) => id === basis)?.[1] ?? "All goals";
  const rateLabel = RATES.find(([id]) => id === rate)?.[1] ?? "Totals";

  return (
    <div className="view-bar">
      <button type="button" className="view-bar-toggle" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        <span>View</span>
        <span>{basisLabel} · {rateLabel}</span>
      </button>
      {open ? (
        <div className="view-bar-panel">
          <div className="segment" role="group" aria-label="Which goals">
            {BASIS.map(([id, label]) => (
              <button key={id} type="button" aria-pressed={basis === id} onClick={() => setBasis(id)}>{label}</button>
            ))}
          </div>
          <div className="segment" role="group" aria-label="How the figures are counted">
            {RATES.map(([id, label]) => (
              <button key={id} type="button" aria-pressed={rate === id} onClick={() => setRate(id)}>{label}</button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
