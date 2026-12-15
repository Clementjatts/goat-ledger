"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import type { GoalBasis, RateMode } from "@/lib/stats";
import { replaceQuery } from "@/lib/url-state";

type StatState = { basis: GoalBasis; rate: RateMode };

const DEFAULTS: StatState = { basis: "all", rate: "total" };
const StatContext = createContext<{
  basis: GoalBasis;
  rate: RateMode;
  setBasis: (basis: GoalBasis) => void;
  setRate: (rate: RateMode) => void;
} | null>(null);

function readRate(value: string | null): RateMode | undefined {
  if (value === "per90" || value === "per-match" || value === "total") return value;
  return undefined;
}

function readStored(): StatState {
  if (typeof window === "undefined") return DEFAULTS;
  const params = new URLSearchParams(window.location.search);
  const basis: GoalBasis = params.get("goals") === "np"
    ? "np"
    : params.has("goals")
      ? "all"
      : window.localStorage.getItem("goat-goals") === "np"
        ? "np"
        : "all";
  const rate = readRate(params.get("rate"))
    ?? readRate(window.localStorage.getItem("goat-rate"))
    ?? "total";
  return { basis, rate };
}

function writeUrl(state: StatState) {
  replaceQuery({ goals: state.basis === "np" ? "np" : null, rate: state.rate === "total" ? null : state.rate });
  window.localStorage.setItem("goat-goals", state.basis);
  window.localStorage.setItem("goat-rate", state.rate);
}

export function StatViewProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [state, setState] = useState<StatState>(DEFAULTS);

  useEffect(() => {
    const next = readStored();
    setState(next);
    writeUrl(next);
  }, [pathname]);

  const value = useMemo(() => ({
    basis: state.basis,
    rate: state.rate,
    setBasis: (basis: GoalBasis) => {
      const next = { ...state, basis };
      setState(next);
      writeUrl(next);
    },
    setRate: (rate: RateMode) => {
      const next = { ...state, rate };
      setState(next);
      writeUrl(next);
    },
  }), [state]);

  return <StatContext.Provider value={value}>{children}</StatContext.Provider>;
}

export function useStatView() {
  const value = useContext(StatContext);
  if (!value) return { ...DEFAULTS, setBasis: () => undefined, setRate: () => undefined };
  return value;
}
