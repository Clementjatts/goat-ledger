"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";

type Hit = { label: string; hint: string; href: string };

export function SearchDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);

  useEffect(() => {
    if (!open || hits.length) return;
    fetch("/data/search-index.json")
      .then((response) => response.json())
      .then((data: Hit[]) => setHits(data))
      .catch(() => setHits([]));
  }, [open, hits.length]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const shown = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (needle.length < 2) return hits.slice(0, 8);
    return hits.filter((hit) => `${hit.label} ${hit.hint}`.toLowerCase().includes(needle)).slice(0, 12);
  }, [hits, query]);

  if (!open || typeof document === "undefined") return null;
  return createPortal(
    <div className="search-dialog" role="dialog" aria-modal="true" aria-label="Search the ledger" onClick={onClose}>
      <div className="search-panel" onClick={(event) => event.stopPropagation()}>
        <input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search goals, assists, records, pages" aria-label="Search the ledger" />
        {shown.map((hit) => (
          <Link key={`${hit.href}-${hit.label}`} className="search-hit" href={hit.href} onClick={onClose}>
            {hit.label}
            <small>{hit.hint}</small>
          </Link>
        ))}
        {query.trim().length >= 2 && shown.length === 0 ? <p className="stat-note">Nothing in the ledger matches that.</p> : null}
      </div>
    </div>,
    document.body,
  );
}
