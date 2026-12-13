"use client";

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { hasLedgerFilters, type LedgerQuery } from "@/lib/ledger-query.mjs";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

type Choice = { value: string; label: string };

export function LedgerFilters({
  query,
  onChange,
  onClear,
  competitions,
  seasons,
  teams,
  opponents,
  types,
  people,
  peopleLabel,
  peopleKey,
  showMinute,
  showType,
  result,
  tone,
}: {
  query: LedgerQuery;
  onChange: (partial: Partial<LedgerQuery>) => void;
  onClear: () => void;
  competitions: string[];
  seasons: string[];
  teams: string[];
  opponents: string[];
  types?: Choice[];
  people?: Choice[];
  peopleLabel?: string;
  peopleKey?: "assistedBy" | "scorer";
  showMinute?: boolean;
  showType?: boolean;
  result: string;
  tone: "ronaldo" | "messi";
}) {
  const [open, setOpen] = useState<string | null>(null);
  const active = hasLedgerFilters(query);
  return (
    <div className={`filters ledger-filters tone-${tone}`}>
      <FilterMenu
        id="competition"
        label="Competition"
        value={query.competition}
        display={query.competition || "Competition"}
        options={competitions.map((name) => ({ value: name, label: name }))}
        open={open === "competition"}
        onOpen={() => setOpen("competition")}
        onClose={() => setOpen(null)}
        onPick={(value) => onChange({ competition: value })}
      />
      <FilterMenu
        id="season"
        label="Season"
        value={query.season}
        display={query.season || "Season"}
        options={seasons.map((name) => ({ value: name, label: name }))}
        open={open === "season"}
        onOpen={() => setOpen("season")}
        onClose={() => setOpen(null)}
        onPick={(value) => onChange({ season: value })}
      />
      <FilterMenu
        id="team"
        label="Team"
        value={query.team}
        display={query.team || "Team"}
        options={teams.map((name) => ({ value: name, label: name }))}
        open={open === "team"}
        onOpen={() => setOpen("team")}
        onClose={() => setOpen(null)}
        onPick={(value) => onChange({ team: value, side: "" })}
      />
      <FilterMenu
        id="opponent"
        label="Opponent"
        value={query.opponent}
        display={query.opponent || "Opponent"}
        options={opponents.map((name) => ({ value: name, label: name }))}
        open={open === "opponent"}
        onOpen={() => setOpen("opponent")}
        onClose={() => setOpen(null)}
        onPick={(value) => onChange({ opponent: value })}
      />
      <FilterMenu
        id="venue"
        label="Home or away"
        value={query.venue}
        display={query.venue === "home" ? "Home" : query.venue === "away" ? "Away" : "Home or away"}
        options={[{ value: "home", label: "Home" }, { value: "away", label: "Away" }]}
        open={open === "venue"}
        onOpen={() => setOpen("venue")}
        onClose={() => setOpen(null)}
        onPick={(value) => onChange({ venue: value === "home" || value === "away" ? value : "" })}
        searchable={false}
      />
      {showType && types ? (
        <FilterMenu
          id="type"
          label="Goal type"
          value={query.type}
          display={types.find((item) => item.value === query.type)?.label || "Goal type"}
          options={types}
          open={open === "type"}
          onOpen={() => setOpen("type")}
          onClose={() => setOpen(null)}
          onPick={(value) => onChange({ type: value })}
          searchable={false}
        />
      ) : null}
      {showMinute ? (
        <MinuteMenu
          from={query.minuteFrom}
          to={query.minuteTo}
          open={open === "minute"}
          onOpen={() => setOpen("minute")}
          onClose={() => setOpen(null)}
          onChange={(minuteFrom, minuteTo) => onChange({ minuteFrom, minuteTo })}
        />
      ) : null}
      {people && peopleKey && peopleLabel ? (
        <FilterMenu
          id={peopleKey}
          label={peopleLabel}
          value={query[peopleKey]}
          display={query[peopleKey] || peopleLabel}
          options={people}
          open={open === peopleKey}
          onOpen={() => setOpen(peopleKey)}
          onClose={() => setOpen(null)}
          onPick={(value) => onChange({ [peopleKey]: value })}
        />
      ) : null}
      <input
        className="search"
        placeholder="Search opponent or competition"
        aria-label="Search opponent or competition"
        value={query.q}
        onChange={(event) => onChange({ q: event.target.value })}
      />
      <p className="filter-result" aria-live="polite">{result}</p>
      <button type="button" className="filter-clear" onClick={onClear} disabled={!active}>
        Clear
      </button>
    </div>
  );
}

function FilterMenu({
  id,
  label,
  value,
  display,
  options,
  open,
  onOpen,
  onClose,
  onPick,
  searchable = true,
}: {
  id: string;
  label: string;
  value: string;
  display: string;
  options: Choice[];
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
  onPick: (value: string) => void;
  searchable?: boolean;
}) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const [needle, setNeedle] = useState("");
  const [active, setActive] = useState(0);
  const shown = useMemo(() => {
    const all = [{ value: "", label: `Any ${label.toLowerCase()}` }, ...options];
    const text = needle.trim().toLowerCase();
    if (!text) return all;
    return all.filter((item) => item.label.toLowerCase().includes(text) || item.value.toLowerCase().includes(text));
  }, [options, needle, label]);

  useEffect(() => {
    if (!open) {
      setNeedle("");
      setActive(0);
    }
  }, [open]);

  function choose(next: string) {
    onPick(next);
    onClose();
    buttonRef.current?.focus();
  }

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className="filter-btn"
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={open ? listId : undefined}
        aria-pressed={Boolean(value)}
        title={display}
        onClick={() => (open ? onClose() : onOpen())}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" && !open) {
            event.preventDefault();
            onOpen();
          }
        }}
      >
        <span>{display}</span>
      </button>
      {open ? (
        <Popover anchor={buttonRef} popRef={popRef} label={label} onClose={onClose}>
          {searchable ? (
            <input
              className="filter-find"
              autoFocus
              value={needle}
              placeholder={`Find a ${label.toLowerCase()}`}
              aria-label={`Find a ${label.toLowerCase()}`}
              onChange={(event) => {
                setNeedle(event.target.value);
                setActive(0);
              }}
              onKeyDown={(event) => {
                if (event.key === "ArrowDown") {
                  event.preventDefault();
                  setActive((index) => Math.min(shown.length - 1, index + 1));
                } else if (event.key === "ArrowUp") {
                  event.preventDefault();
                  setActive((index) => Math.max(0, index - 1));
                } else if (event.key === "Enter" && shown[active]) {
                  event.preventDefault();
                  choose(shown[active].value);
                }
              }}
            />
          ) : null}
          <div
            id={listId}
            role="listbox"
            aria-label={label}
            className="filter-options"
            tabIndex={searchable ? -1 : 0}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown") {
                event.preventDefault();
                setActive((index) => Math.min(shown.length - 1, index + 1));
              } else if (event.key === "ArrowUp") {
                event.preventDefault();
                setActive((index) => Math.max(0, index - 1));
              } else if (event.key === "Enter" && shown[active]) {
                event.preventDefault();
                choose(shown[active].value);
              } else if (event.key === "Home") {
                event.preventDefault();
                setActive(0);
              } else if (event.key === "End") {
                event.preventDefault();
                setActive(Math.max(0, shown.length - 1));
              }
            }}
          >
            {shown.length === 0 ? <p className="filter-empty">Nothing matches.</p> : null}
            {shown.map((item, index) => (
              <button
                key={item.value || "any"}
                type="button"
                role="option"
                aria-selected={item.value === value}
                className={index === active ? "is-active" : undefined}
                onMouseEnter={() => setActive(index)}
                onClick={() => choose(item.value)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </Popover>
      ) : null}
    </>
  );
}

function MinuteMenu({
  from,
  to,
  open,
  onOpen,
  onClose,
  onChange,
}: {
  from: number | null;
  to: number | null;
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
  onChange: (from: number | null, to: number | null) => void;
}) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const set = Boolean(from != null || to != null);
  const display = !set ? "Minute" : from != null && to != null ? `${from}–${to}` : from != null ? `${from}+` : `1–${to}`;
  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className="filter-btn"
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-pressed={set}
        onClick={() => (open ? onClose() : onOpen())}
      >
        <span>Minute</span>
        {set ? <span className="filter-btn-value">{display === "Minute" ? "" : display}</span> : null}
      </button>
      {open ? (
        <Popover anchor={buttonRef} popRef={popRef} label="Minute range" onClose={onClose}>
          <div className="minute-range" role="dialog" aria-label="Minute range">
            <label>
              <span>From</span>
              <input
                type="number"
                inputMode="numeric"
                min={1}
                max={130}
                value={from ?? ""}
                autoFocus
                onChange={(event) => onChange(readMinute(event.target.value), to)}
              />
            </label>
            <label>
              <span>To</span>
              <input
                type="number"
                inputMode="numeric"
                min={1}
                max={130}
                value={to ?? ""}
                onChange={(event) => onChange(from, readMinute(event.target.value))}
              />
            </label>
            <p className="filter-empty">Stoppage is added on, so 90'+5 is minute 95.</p>
            <button type="button" className="filter-clear" onClick={() => onChange(null, null)}>Any minute</button>
          </div>
        </Popover>
      ) : null}
    </>
  );
}

function readMinute(value: string): number | null {
  if (value.trim() === "") return null;
  const number = Number(value);
  if (!Number.isFinite(number)) return null;
  return Math.max(0, Math.min(130, Math.round(number)));
}

function Popover({
  anchor,
  popRef,
  label,
  onClose,
  children,
}: {
  anchor: RefObject<HTMLButtonElement | null>;
  popRef: RefObject<HTMLDivElement | null>;
  label: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const [box, setBox] = useState<{ top: number; left: number; width: number; maxHeight: number } | null>(null);

  useIsoLayoutEffect(() => {
    function place() {
      const node = anchor.current;
      if (!node) return;
      const rect = node.getBoundingClientRect();
      const width = Math.min(320, window.innerWidth - 16);
      const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8));
      const below = window.innerHeight - rect.bottom - 12;
      const above = rect.top - 12;
      const openUp = below < 220 && above > below;
      const maxHeight = Math.max(160, Math.min(360, (openUp ? above : below) - 8));
      const top = openUp ? Math.max(8, rect.top - maxHeight - 8) : rect.bottom + 8;
      setBox({ top, left, width, maxHeight });
    }
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place);
    };
  }, [anchor]);

  useEffect(() => {
    function onPointer(event: MouseEvent) {
      const target = event.target as Node;
      if (popRef.current?.contains(target) || anchor.current?.contains(target)) return;
      onClose();
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        anchor.current?.focus();
      }
    }
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [anchor, onClose, popRef]);

  if (!box || typeof document === "undefined") return null;
  return createPortal(
    <div
      ref={popRef}
      className="filter-popover"
      role="presentation"
      style={{ top: box.top, left: box.left, width: box.width, maxHeight: box.maxHeight }}
      aria-label={label}
    >
      {children}
    </div>,
    document.body,
  );
}
