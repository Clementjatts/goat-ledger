"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { prepareSearch, searchHits, type SearchHit } from "@/lib/search.mjs";

export function SearchDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [failed, setFailed] = useState(false);
  const [picked, setPicked] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open || hits.length) return;
    setFailed(false);
    fetch("/data/search-index.json")
      .then((response) => {
        if (!response.ok) throw new Error("The search index did not load.");
        return response.json();
      })
      .then((data: SearchHit[]) => setHits(data))
      .catch(() => setFailed(true));
  }, [open, hits.length]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  const prepared = useMemo(() => prepareSearch(hits), [hits]);
  const typed = query.trim().length >= 2;
  const shown = useMemo(
    () => (typed ? searchHits(prepared, query, 20) : hits.slice(0, 8)),
    [hits, prepared, query, typed],
  );

  if (!open || typeof document === "undefined") return null;

  const move = (step: number) => {
    if (!shown.length) return;
    const next = (picked + step + shown.length) % shown.length;
    setPicked(next);
    listRef.current?.children[next]?.scrollIntoView({ block: "nearest" });
  };

  return createPortal(
    <div className="search-dialog" role="dialog" aria-modal="true" aria-label="Search the ledger" onClick={onClose}>
      <div className="search-panel" onClick={(event) => event.stopPropagation()}>
        <div className="search-top">
          <input
            autoFocus
            type="search"
            enterKeyHint="go"
            autoComplete="off"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setPicked(0);
            }}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                event.preventDefault();
                move(event.key === "ArrowDown" ? 1 : -1);
              } else if (event.key === "Enter" && shown[picked]) {
                event.preventDefault();
                router.push(shown[picked].href);
                onClose();
              }
            }}
            placeholder="Try “Messi Sevilla” or “2011/12”"
            aria-label="Search the ledger"
          />
          <button type="button" className="search-close" onClick={onClose}>Close</button>
        </div>
        <div className="search-results" ref={listRef}>
          {shown.map((hit, index) => (
            <Link key={`${hit.href}-${hit.label}-${hit.hint}`} className={index === picked ? "search-hit is-picked" : "search-hit"} href={hit.href} onClick={onClose}>
              {hit.label}
              <small>{hit.hint}</small>
            </Link>
          ))}
        </div>
        <p className="stat-note" role="status">
          {failed ? "Search did not load. Close this and try again." : typed && hits.length > 0 && shown.length === 0 ? "Nothing in the ledger matches that." : ""}
        </p>
      </div>
    </div>,
    document.body,
  );
}
