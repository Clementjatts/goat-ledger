"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import { Pager } from "@/components/Pager";
import { PAGE_SIZE } from "@/lib/paging";
import { replaceQuery } from "@/lib/url-state";

export const LEDGER_PAGE_SIZE = PAGE_SIZE;

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

type Dated = { date?: string | null; season?: string | null };

export function useLedgerPage(resetKey: string, pageCount: number, loaded: boolean, queryKey = "page") {
  const [page, setPage] = useState(1);
  const pagerRef = useRef<HTMLDivElement>(null);
  const boot = useRef(true);

  useIsoLayoutEffect(() => {
    const raw = Number(new URLSearchParams(window.location.search).get(queryKey));
    if (Number.isFinite(raw) && raw > 1) setPage(Math.floor(raw));
  }, [queryKey]);

  useEffect(() => {
    if (boot.current) {
      boot.current = false;
      return;
    }
    setPage(1);
    writePage(1, queryKey);
    scrollBelowHeader(pagerRef.current);
  }, [resetKey, queryKey]);

  useEffect(() => {
    if (!loaded || page <= pageCount) return;
    setPage(pageCount);
    writePage(pageCount, queryKey);
  }, [loaded, page, pageCount, queryKey]);

  function go(next: number) {
    const clamped = Math.min(Math.max(1, pageCount), Math.max(1, Math.floor(next)));
    if (clamped === page) return;
    setPage(clamped);
    writePage(clamped, queryKey);
    scrollBelowHeader(pagerRef.current);
  }

  useEffect(() => {
    if (!loaded) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      if (event.altKey || event.metaKey || event.ctrlKey) return;
      const target = event.target;
      if (target instanceof Element && target.closest("input, textarea, select, [contenteditable='true'], .filter-popover")) return;
      const mine = pagerRef.current;
      if (!mine) return;
      const pagers = [...document.querySelectorAll<HTMLElement>("[data-ledger-pager='top']")];
      if (mine && pagers.length > 1) {
        const mid = window.innerHeight / 2;
        const nearest = pagers.reduce((best, el) => {
          const rect = el.getBoundingClientRect();
          const dist = Math.abs(rect.top + rect.height / 2 - mid);
          return dist < best.dist ? { el, dist } : best;
        }, { el: pagers[0], dist: Infinity });
        if (nearest.el !== mine) return;
      }
      event.preventDefault();
      go(page + (event.key === "ArrowRight" ? 1 : -1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [loaded, page, pageCount]);

  const visible = loaded && page > pageCount ? pageCount : page;
  const start = (Math.max(1, visible) - 1) * LEDGER_PAGE_SIZE;
  return { page: visible, pageCount, go, pagerRef, start };
}

export function LedgerPager({
  noun,
  page,
  pageCount,
  total,
  onPage,
  pagerRef,
  compact = false,
}: {
  noun: string;
  page: number;
  pageCount: number;
  total: number;
  onPage: (page: number) => void;
  pagerRef?: RefObject<HTMLDivElement | null>;
  compact?: boolean;
}) {
  if (compact) return <Pager label={`${noun} pages`} page={page} pageCount={pageCount} onPage={onPage} />;
  const start = total === 0 ? 0 : (page - 1) * LEDGER_PAGE_SIZE + 1;
  const end = total === 0 ? 0 : Math.min(page * LEDGER_PAGE_SIZE, total);
  const count = total === 0 ? `${noun} 0 of 0` : `${noun} ${start} – ${end} of ${formatInt(total)}`;
  const spoken = total === 0 ? `${noun} 0 of 0` : `${noun} ${start} to ${end} of ${formatInt(total)}`;
  return (
    <div
      className="ledger-pager"
      ref={pagerRef}
      data-ledger-pager="top"
    >
      <p className="ledger-pager-count">{count}</p>
      <div className="ledger-pager-controls">
        <p className="ledger-pager-numeral">
          <span className="page-now">{String(page).padStart(2, "0")}</span>
          <span className="page-of">/ {pageCount}</span>
        </p>
        <button type="button" className="page-arrow" aria-label="Previous page" disabled={page <= 1} onClick={() => onPage(page - 1)}>
          <span aria-hidden="true">←</span>
        </button>
        <button type="button" className="page-arrow" aria-label="Next page" disabled={page >= pageCount} onClick={() => onPage(page + 1)}>
          <span aria-hidden="true">→</span>
        </button>
      </div>
      <p className="ledger-live" aria-live="polite">{spoken}</p>
    </div>
  );
}

export function PageRail<T extends Dated>({
  rows,
  page,
  pageCount,
  onPage,
}: {
  rows: T[];
  page: number;
  pageCount: number;
  onPage: (page: number) => void;
}) {
  const labelsRef = useRef<HTMLDivElement>(null);
  const [tip, setTip] = useState<{ left: number; text: string } | null>(null);
  const candidates = pageCount < 2 || rows.length === 0 ? [] : yearMarks(rows, pageCount);
  const signature = candidates.map((mark) => `${mark.year}@${mark.page}`).join(",");
  const [marks, setMarks] = useState(candidates);
  useIsoLayoutEffect(() => {
    const host = labelsRef.current;
    const next = host ? fitYearMarks(candidates, pageCount, host.clientWidth) : candidates;
    const nextSignature = next.map((mark) => `${mark.year}@${mark.page}`).join(",");
    setMarks((current) => current.map((mark) => `${mark.year}@${mark.page}`).join(",") === nextSignature ? current : next);
  }, [signature, pageCount]);
  if (pageCount < 2 || rows.length === 0) return null;
  const currentYear = yearOf(rows[(page - 1) * LEDGER_PAGE_SIZE]?.date);
  let activeYear = marks[0]?.year;
  for (const mark of marks) {
    if (mark.year <= currentYear) activeYear = mark.year;
  }

  function pageAt(clientX: number, width: number, left: number) {
    const ratio = Math.min(0.9999, Math.max(0, (clientX - left) / width));
    return Math.min(pageCount, Math.floor(ratio * pageCount) + 1);
  }

  return (
    <div className="page-rail">
      <div
        className="page-rail-track"
        role="slider"
        tabIndex={0}
        aria-label="Pages"
        aria-valuemin={1}
        aria-valuemax={pageCount}
        aria-valuenow={page}
        aria-valuetext={`Page ${page} of ${pageCount}, ${seasonOf(rows, page)}`}
        onClick={(event) => {
          const rect = event.currentTarget.getBoundingClientRect();
          onPage(pageAt(event.clientX, rect.width, rect.left));
        }}
        onMouseMove={(event) => {
          const rect = event.currentTarget.getBoundingClientRect();
          const next = pageAt(event.clientX, rect.width, rect.left);
          setTip({ left: event.clientX - rect.left, text: `Page ${next} · ${seasonOf(rows, next)}` });
        }}
        onMouseLeave={() => setTip(null)}
      >
        <span className="page-rail-line" />
        {Array.from({ length: pageCount }, (_, index) => (
          <span key={index} className="page-rail-tick" style={{ left: `${(index / pageCount) * 100}%` }} />
        ))}
        <span
          className="page-rail-segment"
          style={{ left: `${((page - 1) / pageCount) * 100}%`, width: `${100 / pageCount}%` }}
        />
        {tip ? <span className="page-rail-tip" style={{ left: tip.left }}>{tip.text}</span> : null}
      </div>
      <div className="page-rail-labels" ref={labelsRef}>
        {marks.map((mark) => {
          const align = mark.page <= 1 ? "start" : mark.page >= pageCount ? "end" : "center";
          return (
            <button
              key={mark.year}
              type="button"
              className={mark.year === activeYear ? "page-rail-label is-current" : "page-rail-label"}
              data-align={align}
              style={{ left: `${((mark.page - (align === "start" ? 1 : align === "end" ? 0 : 0.5)) / pageCount) * 100}%` }}
              onClick={() => onPage(mark.page)}
            >
              {mark.year}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function rowMotionStyle(index: number): CSSProperties {
  return { animationDelay: `${Math.min(index, 4) * 12}ms` };
}

export function LedgerStage<T>({
  page,
  rows,
  rowKey,
  children,
}: {
  page: number;
  rows: T[];
  rowKey: (row: T) => string;
  children: (view: { rows: T[]; phase: "idle" | "out" | "in"; dir: "next" | "prev" }) => ReactNode;
}) {
  const token = `${page}:${rows.map(rowKey).join("|")}`;
  const rowsRef = useRef(rows);
  rowsRef.current = rows;
  const tokenRef = useRef(token);
  const pageRef = useRef(page);
  const visibleRef = useRef(rows);
  const stageRef = useRef<HTMLDivElement>(null);
  const motionGeneration = useRef(0);
  const [view, setView] = useState<{
    rows: T[];
    phase: "idle" | "out" | "in";
    dir: "next" | "prev";
    height: number | null;
  }>({ rows, phase: "idle", dir: "next", height: null });

  useIsoLayoutEffect(() => {
    if (tokenRef.current === token) return;
    const previousPage = pageRef.current;
    const nextRows = rowsRef.current;
    tokenRef.current = token;
    pageRef.current = page;
    if (previousPage === page) {
      visibleRef.current = nextRows;
      setView({ rows: nextRows, phase: "idle", dir: "next", height: null });
      return;
    }
    const dir = page > previousPage ? "next" : "prev";
    const height = stageRef.current?.offsetHeight ?? null;
    const leaving = visibleRef.current;
    setView({ rows: leaving, phase: "out", dir, height });
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const outMs = reduced ? 100 : 140;
    const inMs = reduced ? 140 : 200;
    const stagger = reduced ? 0 : 4 * 12;
    const generation = ++motionGeneration.current;
    const swap = window.setTimeout(() => {
      if (motionGeneration.current !== generation) return;
      visibleRef.current = nextRows;
      setView({ rows: nextRows, phase: "in", dir, height });
    }, outMs);
    const done = window.setTimeout(() => {
      if (motionGeneration.current !== generation) return;
      setView((current) => ({ ...current, phase: "idle", height: null }));
    }, outMs + inMs + stagger + 24);
    return () => {
      window.clearTimeout(swap);
      window.clearTimeout(done);
    };
  }, [page, token]);

  useEffect(() => {
    const node = stageRef.current;
    if (!node) return;
    let startX = 0;
    let startY = 0;
    let tracking = false;
    const start = (event: TouchEvent) => {
      if (event.touches.length !== 1) return;
      tracking = true;
      startX = event.touches[0].clientX;
      startY = event.touches[0].clientY;
    };
    const end = (event: TouchEvent) => {
      if (!tracking) return;
      tracking = false;
      const touch = event.changedTouches[0];
      if (!touch) return;
      const dx = touch.clientX - startX;
      const dy = touch.clientY - startY;
      if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy)) return;
      const host = node.closest("[data-ledger-root]");
      const next = host?.querySelector<HTMLButtonElement>(dx < 0 ? "[data-ledger-pager='top'] [aria-label='Next page']" : "[data-ledger-pager='top'] [aria-label='Previous page']");
      next?.click();
    };
    node.addEventListener("touchstart", start, { passive: true });
    node.addEventListener("touchend", end, { passive: true });
    return () => {
      node.removeEventListener("touchstart", start);
      node.removeEventListener("touchend", end);
    };
  }, []);

  return (
    <div
      className="ledger-stage"
      ref={stageRef}
      style={view.height ? { height: view.height, overflow: "hidden" } : undefined}
    >
      {children({ rows: view.rows, phase: view.phase, dir: view.dir })}
    </div>
  );
}

function writePage(page: number, queryKey = "page") {
  replaceQuery({ [queryKey]: page <= 1 ? null : String(page) });
}

/** Bring the top of a list back into view after a page turn. `down` also scrolls to one further down the page. */
export function scrollBelowHeader(pager: HTMLElement | null, down = false) {
  if (!pager) return;
  const header = document.querySelector(".site-header");
  let offset = 12;
  if (header) {
    const position = getComputedStyle(header).position;
    if (position === "sticky" || position === "fixed") offset = header.getBoundingClientRect().bottom + 10;
  }
  const top = pager.getBoundingClientRect().top;
  if (top >= offset && !(down && top > window.innerHeight / 2)) return;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({ top: window.scrollY + top - offset, behavior: reduced ? "auto" : "smooth" });
}

function formatInt(value: number): string {
  return new Intl.NumberFormat("en-GB").format(value);
}

function yearOf(date: string | null | undefined): number {
  const year = Number((date || "").slice(0, 4));
  return Number.isFinite(year) ? year : 0;
}

function seasonOf<T extends Dated>(rows: T[], page: number): string {
  const row = rows[(page - 1) * LEDGER_PAGE_SIZE];
  if (!row) return "";
  const season = row.season || "";
  if (season.includes("/")) {
    const [start, end] = season.split("/");
    return `${start}–${end.length > 2 ? end.slice(-2) : end}`;
  }
  return (row.date || "").slice(0, 4);
}

function yearMarks<T extends Dated>(rows: T[], pageCount: number): { year: number; page: number }[] {
  const openings: { year: number; page: number }[] = [];
  for (let markPage = 1; markPage <= pageCount; markPage += 1) {
    const row = rows[(markPage - 1) * LEDGER_PAGE_SIZE];
    if (!row) break;
    const year = yearOf(row.date);
    if (year) openings.push({ year, page: markPage });
  }
  if (openings.length === 0) return [];
  const origin = openings[0].year;
  const firstPage = new Map<number, number>();
  for (const mark of openings) {
    if (!firstPage.has(mark.year)) firstPage.set(mark.year, mark.page);
  }
  const picked: { year: number; page: number }[] = [];
  const used = new Set<number>();
  for (const [year, markPage] of [...firstPage.entries()].sort((a, b) => a[0] - b[0])) {
    if ((year - origin) % 4 !== 0) continue;
    if (used.has(markPage)) continue;
    used.add(markPage);
    picked.push({ year, page: markPage });
  }
  const last = openings[openings.length - 1];
  if (!used.has(last.page)) picked.push(last);
  return picked;
}

function fitYearMarks(candidates: { year: number; page: number }[], pageCount: number, width: number) {
  if (width <= 0) return candidates;
  const labelWidth = 36;
  const gap = 8;
  const box = (mark: { year: number; page: number }) => {
    const align = mark.page <= 1 ? "start" : mark.page >= pageCount ? "end" : "center";
    const anchor = align === "start"
      ? ((mark.page - 1) / pageCount) * width
      : align === "end"
        ? (mark.page / pageCount) * width
        : ((mark.page - 0.5) / pageCount) * width;
    const left = align === "center" ? anchor - labelWidth / 2 : align === "end" ? anchor - labelWidth : anchor;
    return { mark, right: left + labelWidth };
  };
  const picked: { year: number; page: number }[] = [];
  let right = -Infinity;
  for (const mark of candidates) {
    const item = box(mark);
    if (picked.length && item.right - labelWidth < right + gap) continue;
    picked.push(mark);
    right = item.right;
  }
  const last = candidates[candidates.length - 1];
  if (last && picked[picked.length - 1]?.page !== last.page) {
    const item = box(last);
    while (picked.length > 1) {
      const previous = box(picked[picked.length - 1]);
      if (item.right - labelWidth >= previous.right + gap) break;
      picked.pop();
    }
    const previous = picked.length ? box(picked[picked.length - 1]) : null;
    if (!previous || item.right - labelWidth >= previous.right + gap) picked.push(last);
  }
  return picked;
}
