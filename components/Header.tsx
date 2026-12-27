"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { groupFor, linkIsCurrent, NAV_GROUPS } from "@/lib/nav";
import { path, RETRIEVED_ON } from "@/lib/site";
import { SearchDialog } from "@/components/SearchDialog";
import { useStatView } from "@/components/StatView";
import type { GoalBasis, RateMode } from "@/lib/stats";

const BASIS: [GoalBasis, string][] = [["all", "All goals"], ["np", "Non-penalty"]];
const RATES: [RateMode, string][] = [["total", "Totals"], ["per90", "Per 90"], ["per-match", "Per match"]];

export function Header() {
  const pathname = usePathname() || "/";
  const [menu, setMenu] = useState(false);
  const [group, setGroup] = useState<string | null>(null);
  const [search, setSearch] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const { basis, rate, setBasis, setRate } = useStatView();
  const current = groupFor(pathname);
  // Season and year pages always show totals, so the switch would do nothing there.
  const showsView = !/^\/(seasons?|year|goals-by|points-won|bingo|penalties|discipline|match|matches|quiz)(\/|$)/.test(pathname);

  useEffect(() => {
    setMenu(false);
    setGroup(null);
  }, [pathname]);

  useEffect(() => {
    if (!menu) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenu(false);
        setGroup(null);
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
    if (!group) return undefined;
    const onPointer = (event: MouseEvent) => {
      if (!navRef.current?.contains(event.target as Node)) setGroup(null);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setGroup(null);
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [group]);

  const close = () => {
    setMenu(false);
    setGroup(null);
  };

  // On a phone the open menu lists every group at once, so the group buttons
  // are plain headings there and nothing is hidden behind a second tap.
  const nav = (
    <nav id="site-nav" ref={navRef} className={menu ? "nav open" : "nav"} aria-label="Primary">
      {menu ? (
        <div className="nav-sheet-top">
          <Link href={path("/")} aria-current={pathname === "/" ? "page" : undefined} onClick={close}>Home</Link>
          <button type="button" className="nav-close" aria-label="Close menu" onClick={close}>
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              <path d="M6 6 L18 18 M18 6 L6 18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      ) : null}
      {NAV_GROUPS.map((item) => {
        const expanded = menu || group === item.id;
        return (
          <div key={item.id} className="nav-group">
            {menu ? (
              <p id={`nav-${item.id}`} className="nav-heading">{item.label}</p>
            ) : (
              <button
                type="button"
                id={`nav-${item.id}`}
                className="nav-item"
                aria-expanded={expanded}
                aria-controls={`panel-${item.id}`}
                data-current={current === item.id || undefined}
                onClick={() => setGroup((value) => (value === item.id ? null : item.id))}
              >
                {item.label}
              </button>
            )}
            <ul id={`panel-${item.id}`} className={item.links.length > 6 ? "nav-panel wide" : "nav-panel"} aria-labelledby={`nav-${item.id}`} hidden={!expanded}>
              {item.links.map((link) => (
                <li key={link.href}>
                  <Link href={path(link.href)} aria-current={linkIsCurrent(pathname, link.href) ? "page" : undefined} onClick={close}>
                    <span>{link.label}</span>
                    <small>{link.hint}</small>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </nav>
  );

  return (
    <>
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
            <button type="button" className="nav-backdrop" aria-label="Close menu" onClick={close} />
            {nav}
          </>,
          document.body,
        )
        : nav}
      <button className="search-btn" type="button" onClick={() => setSearch(true)}>Search the ledger</button>
      <span className="data-pill"><i aria-hidden="true" /><span>Data · {RETRIEVED_ON}</span></span>
      <SearchDialog open={search} onClose={() => setSearch(false)} />
    </header>
      {showsView ? <div className="frame view-toggle" role="group" aria-label="How goals are shown">
        <span className="label">Show</span>
        {BASIS.map(([id, label]) => (
          <button key={id} type="button" aria-pressed={basis === id} onClick={() => setBasis(id)}>{label}</button>
        ))}
        <span className="toggle-gap" aria-hidden="true" />
        {RATES.map(([id, label]) => (
          <button key={id} type="button" aria-pressed={rate === id} onClick={() => setRate(id)}>{label}</button>
        ))}
      </div> : null}
    </>
  );
}
