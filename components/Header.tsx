"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { path } from "@/lib/site";
import { useStatView } from "@/components/StatView";
import type { GoalBasis, RateMode } from "@/lib/stats";

const PRIMARY: [string, string][] = [
  ["/", "Ledger"],
  ["/goals/ronaldo", "Goals"],
  ["/assists/ronaldo", "Assists"],
  ["/compare", "Compare"],
  ["/race", "Race"],
];

const MORE: [string, string][] = [
  ["/road-to-1000", "Road to 1,000"],
  ["/head-to-head", "Head to head"],
  ["/anatomy", "Anatomy"],
  ["/honours", "Honours"],
  ["/multi-goal-games", "Multi-goal"],
  ["/records", "Records"],
  ["/claims", "Claims vs facts"],
  ["/trophies", "Trophies"],
  ["/big-games", "Big games"],
  ["/charts", "Charts"],
  ["/sources", "Methodology"],
  ["/cards", "Share cards"],
];

const BASIS: [GoalBasis, string][] = [["all", "All goals"], ["np", "Non-penalty"]];
const RATES: [RateMode, string][] = [["total", "Totals"], ["per90", "Per 90"], ["per-match", "Per match"]];

function active(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  const stem = href.split("/").slice(0, 2).join("/") || href;
  return pathname.startsWith(stem);
}

export function Header() {
  const pathname = usePathname() || "/";
  const [menu, setMenu] = useState(false);
  const [more, setMore] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const { basis, rate, setBasis, setRate } = useStatView();
  const moreCurrent = MORE.some(([href]) => active(pathname, href));

  useEffect(() => {
    setMenu(false);
    setMore(false);
  }, [pathname]);

  useEffect(() => {
    if (!more) return undefined;
    const onPointer = (event: MouseEvent) => {
      if (!navRef.current?.contains(event.target as Node)) setMore(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMore(false);
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [more]);

  return (
    <header className="frame site-header">
      <div className="brand">
        <Link href={path("/")} className="brand-mark-link" aria-label="The GOAT Ledger, home">
          <img
            className="brand-mark"
            src="/brand/gl-mark-112.png"
            srcSet="/brand/gl-mark-56.png 1x, /brand/gl-mark-112.png 2x"
            alt=""
            width={56}
            height={56}
          />
        </Link>
        <Link href={path("/")} className="wordmark">The GOAT Ledger</Link>
      </div>
      <button
        className="nav-toggle"
        type="button"
        aria-expanded={menu}
        aria-controls="site-nav"
        aria-label={menu ? "Close menu" : "Open menu"}
        onClick={() => setMenu((value) => !value)}
      >
        <span />
        <span />
      </button>
      <nav id="site-nav" ref={navRef} className={menu ? "nav open" : "nav"} aria-label="Primary">
        {PRIMARY.map(([href, label]) => (
          <Link key={href} href={path(href)} aria-current={active(pathname, href) ? "page" : undefined}>
            {label}
          </Link>
        ))}
        <button
          type="button"
          className="nav-more"
          aria-expanded={more}
          aria-controls="more-panel"
          aria-current={moreCurrent ? "page" : undefined}
          onClick={() => setMore((value) => !value)}
        >
          More
        </button>
        <div id="more-panel" className={more ? "more-panel open" : "more-panel"} hidden={!more}>
          {MORE.map(([href, label]) => (
            <Link key={href} href={path(href)} aria-current={active(pathname, href) ? "page" : undefined} onClick={() => { setMore(false); setMenu(false); }}>
              {label}
            </Link>
          ))}
        </div>
      </nav>
      <div className="view-toggle" role="group" aria-label="How goals are shown">
        <span className="label">Show</span>
        {BASIS.map(([id, label]) => (
          <button key={id} type="button" aria-pressed={basis === id} onClick={() => setBasis(id)}>{label}</button>
        ))}
        <span className="toggle-gap" aria-hidden="true" />
        {RATES.map(([id, label]) => (
          <button key={id} type="button" aria-pressed={rate === id} onClick={() => setRate(id)}>{label}</button>
        ))}
      </div>
    </header>
  );
}
