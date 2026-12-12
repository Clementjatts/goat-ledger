"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { path } from "@/lib/site";
import { useStatView } from "@/components/StatView";
import type { GoalBasis, RateMode } from "@/lib/stats";

const PRIMARY = [
  ["/", "Ledger"],
  ["/goals/ronaldo", "Goals"],
  ["/assists/ronaldo", "Assists"],
];

const COMPARE = [
  ["/compare", "Comparison"],
  ["/race", "Race"],
  ["/road-to-1000", "Road to 1,000"],
  ["/head-to-head", "Head to head"],
];

const MORE = [
  ["/anatomy", "Anatomy"],
  ["/honours", "Honours"],
  ["/multi-goal-games", "Multi-goal"],
  ["/records", "Records"],
  ["/claims", "Claims vs facts"],
  ["/sources", "Methodology"],
];

function active(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname.startsWith(href.split("/").slice(0, 2).join("/") || href);
}

function Group({ label, links, pathname, onNavigate }: { label: string; links: string[][]; pathname: string; onNavigate: () => void }) {
  const current = links.some(([href]) => active(pathname, href));
  const [opened, setOpened] = useState(current);
  useEffect(() => {
    if (current) setOpened(true);
  }, [current]);
  return (
    <details className="nav-group" open={opened} onToggle={(event) => setOpened(event.currentTarget.open)}>
      <summary>{label}</summary>
      <div>
        {links.map(([href, text]) => (
          <Link key={href} href={path(href)} aria-current={active(pathname, href) ? "page" : undefined} onClick={onNavigate}>
            {text}
          </Link>
        ))}
      </div>
    </details>
  );
}

const BASIS: [GoalBasis, string][] = [["all", "All goals"], ["np", "Non-penalty"]];
const RATES: [RateMode, string][] = [["total", "Totals"], ["per90", "Per 90"], ["per-match", "Per match"]];

export function Header() {
  const pathname = usePathname() || "/";
  const [open, setOpen] = useState(false);
  const { basis, rate, setBasis, setRate } = useStatView();
  const close = () => setOpen(false);
  return (
    <header className="frame site-header">
      <div className="brand">
        <Link href={path("/")} className="brand-mark-link" aria-label="The GOAT Ledger, home">
          <img className="brand-mark" src="/brand/mark.svg?v=4" alt="" width={56} height={56} />
        </Link>
        <Link href={path("/")} className="wordmark">The GOAT Ledger</Link>
      </div>
      <button
        className="nav-toggle"
        type="button"
        aria-expanded={open}
        aria-label={open ? "Close menu" : "Open menu"}
        onClick={() => setOpen((value) => !value)}
      >
        <span />
        <span />
      </button>
      <nav className={open ? "nav open" : "nav"} aria-label="Primary">
        {PRIMARY.map(([href, label]) => (
          <Link key={href} href={path(href)} aria-current={active(pathname, href) ? "page" : undefined} onClick={close}>
            {label}
          </Link>
        ))}
        <Group label="Compare" links={COMPARE} pathname={pathname} onNavigate={close} />
        <Group label="More" links={MORE} pathname={pathname} onNavigate={close} />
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
