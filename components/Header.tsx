"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { path, RETRIEVED_ON } from "@/lib/site";
import { SearchDialog } from "@/components/SearchDialog";
import { useStatView } from "@/components/StatView";
import type { GoalBasis, RateMode } from "@/lib/stats";

const PRIMARY: [string, string][] = [
  ["/", "Ledger"],
  ["/goals/ronaldo", "Goals"],
  ["/assists/ronaldo", "Assists"],
  ["/compare", "Compare"],
  ["/legends", "Legends"],
  ["/race", "Race"],
];

const MORE: [string, string][] = [
  ["/road-to-1000", "Road to 1,000"],
  ["/head-to-head", "Head to head"],
  ["/opponents", "Opponents"],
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
  ["/milestones", "Milestones"],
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
  const [search, setSearch] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const { basis, rate, setBasis, setRate } = useStatView();
  const moreCurrent = MORE.some(([href]) => active(pathname, href));

  useEffect(() => {
    setMenu(false);
    setMore(false);
  }, [pathname]);

  useEffect(() => {
    if (!menu) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenu(false);
        setMore(false);
      }
    };
    const onResize = () => {
      if (window.matchMedia("(min-width: 901px)").matches) setMenu(false);
    };
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
    };
  }, [menu]);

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

  const nav = (
    <nav id="site-nav" ref={navRef} className={menu ? "nav open" : "nav"} aria-label="Primary">
      {PRIMARY.map(([href, label]) => (
        <Link key={href} href={path(href)} aria-current={active(pathname, href) ? "page" : undefined} onClick={() => { setMenu(false); setMore(false); }}>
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
  );

  return (
    <header className="frame site-header">
      <div className="brand">
        <Link href={path("/")} className="brand-mark-link" aria-label="The GOAT Ledger, home">
          <img className="brand-mark" src="/brand/crest-simple.svg" alt="" width={32} height={32} />
        </Link>
        <Link href={path("/")} className="brand-name">
          <span className="wordmark">The GOAT Ledger</span>
          <span className="brand-tag">Ronaldo vs Messi · the career ledger</span>
        </Link>
      </div>
      <button className="search-icon" type="button" aria-label="Search the ledger" onClick={() => setSearch(true)}>
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
          <circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
          <path d="M15.5 15.5 L20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      </button>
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
      {menu && typeof document !== "undefined"
        ? createPortal(
          <>
            <button type="button" className="nav-backdrop" aria-label="Close menu" onClick={() => { setMenu(false); setMore(false); }} />
            {nav}
          </>,
          document.body,
        )
        : nav}
      <button className="search-btn" type="button" onClick={() => setSearch(true)}>Search the ledger</button>
      <span className="data-pill"><i aria-hidden="true" /><span>Data · {RETRIEVED_ON}</span></span>
      <SearchDialog open={search} onClose={() => setSearch(false)} />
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
