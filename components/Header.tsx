"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { path } from "@/lib/site";

const LINKS = [
  ["/", "Ledger"],
  ["/goals/ronaldo", "Goals"],
  ["/assists/ronaldo", "Assists"],
  ["/trophies", "Trophies"],
  ["/records", "Records"],
  ["/claims", "Claims vs Facts"],
  ["/sources", "Methodology"],
];

export function Header() {
  const pathname = usePathname() || "/";
  const [open, setOpen] = useState(false);
  return (
    <header className="frame site-header">
      <Link href={path("/")} className="wordmark">The GOAT Ledger</Link>
      <button className="nav-toggle" type="button" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        {open ? "Close" : "Menu"}
      </button>
      <nav className={open ? "nav open" : "nav"} aria-label="Primary">
        {LINKS.map(([href, label]) => {
          const active = href === "/" ? pathname === "/" : pathname.startsWith(href.split("/").slice(0, 2).join("/") || href);
          return (
            <Link key={href} href={path(href)} aria-current={active ? "page" : undefined} onClick={() => setOpen(false)}>
              {label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
