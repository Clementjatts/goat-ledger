"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { GROUPS, STATS, type Cell, type StatDef, type StatKey } from "@/lib/legends";
import { path } from "@/lib/site";
import { replaceQuery } from "@/lib/url-state";

export type LegendCard = {
  id: string;
  name: string;
  short: string;
  country: string;
  era: string;
  portrait: string | null;
  portraitWidth: number;
  portraitHeight: number;
  stats: Record<StatKey, Cell>;
  notes: string[];
};

const MAX = 3;
const DEFAULT = ["ronaldo", "messi", "pele"];

// Site-wide side rule: Ronaldo is always first, Messi always second when both
// are shown. With only one of them, Ronaldo stays left and Messi stays right.
function sideOrder(ids: string[]) {
  const hasRonaldo = ids.includes("ronaldo");
  const hasMessi = ids.includes("messi");
  const rest = ids.filter((id) => id !== "ronaldo" && id !== "messi");
  if (hasRonaldo && hasMessi) return ["ronaldo", "messi", ...rest];
  if (hasRonaldo) return ["ronaldo", ...rest];
  if (hasMessi) return [...rest, "messi"];
  return rest;
}

function chipOrder(legends: LegendCard[]) {
  const ronaldo = legends.find((legend) => legend.id === "ronaldo");
  const messi = legends.find((legend) => legend.id === "messi");
  const rest = legends.filter((legend) => legend.id !== "ronaldo" && legend.id !== "messi");
  return [ronaldo, messi, ...rest].filter((legend): legend is LegendCard => Boolean(legend));
}

function sideClass(id: string) {
  if (id === "ronaldo") return "legend-side-ronaldo";
  if (id === "messi") return "legend-side-messi";
  return undefined;
}

function initials(name: string) {
  return name.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase();
}

function cellFor(legend: LegendCard, stat: StatDef): Cell {
  if (!stat.rate) return legend.stats[stat.key as StatKey];
  const [top, bottom] = stat.rate.map((key) => legend.stats[key]);
  if (top.value == null || bottom.value == null || bottom.value === 0) {
    return { value: null, status: top.status === "not_applicable" ? "not_applicable" : "not_recorded" };
  }
  const partial = top.status === "partial" || bottom.status === "partial";
  return { value: top.value / bottom.value, status: partial ? "partial" : "verified" };
}

function show(stat: StatDef, value: number) {
  return stat.rate ? value.toFixed(2) : value.toLocaleString("en-US");
}

// Share of figures that are known. Awards that did not exist yet are left out
// of the count, so a 1950s player is not marked down for them.
function coverage(legend: LegendCard) {
  const cells = Object.values(legend.stats).filter((cell) => cell.status !== "not_applicable");
  const known = cells.filter((cell) => cell.value != null).length;
  return { known, total: cells.length };
}

function Portrait({ legend }: { legend: LegendCard }) {
  return (
    <Link
      href={path(`/profile/${legend.id}`)}
      className={`legend-portrait profile-link${legend.portraitWidth === legend.portraitHeight ? " legend-portrait-square" : ""}`}
      aria-label={`${legend.name} profile`}
    >
      {legend.portrait
        ? <img src={legend.portrait} alt={`Illustration of ${legend.name}`} width={legend.portraitWidth} height={legend.portraitHeight} loading="lazy" />
        : <span className="legend-initials" aria-hidden="true">{initials(legend.name)}</span>}
    </Link>
  );
}

export function LegendsCompare({ legends }: { legends: LegendCard[] }) {
  const orderedLegends = useMemo(() => chipOrder(legends), [legends]);
  const byId = useMemo(() => new Map(legends.map((legend) => [legend.id, legend])), [legends]);
  const [picked, setPicked] = useState<string[]>(DEFAULT);

  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get("p");
    if (!fromUrl) return;
    const ids = sideOrder(fromUrl.split(",").filter((id) => byId.has(id)).slice(0, MAX));
    if (ids.length) setPicked(ids);
  }, [byId]);

  function toggle(id: string) {
    setPicked((current) => {
      const next = sideOrder(current.includes(id) ? current.filter((item) => item !== id) : current.length < MAX ? [...current, id] : current);
      replaceQuery({ p: next.join(",") });
      return next;
    });
  }

  const columns = sideOrder(picked).map((id) => byId.get(id)).filter((legend): legend is LegendCard => Boolean(legend));

  return (
    <div className="legends">
      <fieldset className="legend-picker">
        <legend className="label">Pick up to three ({columns.length} of {MAX})</legend>
        <div className="legend-picker-list">
          {orderedLegends.map((legend) => {
            const on = picked.includes(legend.id);
            const full = !on && picked.length >= MAX;
            return (
              <button
                key={legend.id}
                type="button"
                className={`chip legend-chip${sideClass(legend.id) ? ` ${sideClass(legend.id)}` : ""}`}
                aria-pressed={on}
                disabled={full}
                title={full ? "Remove a player to add another" : undefined}
                onClick={() => toggle(legend.id)}
              >
                {legend.short}
              </button>
            );
          })}
        </div>
      </fieldset>

      {columns.length === 0 ? <p className="lede">Pick a player to start.</p> : (
        <>
          <div className="legend-heads" style={{ gridTemplateColumns: `repeat(${columns.length}, minmax(0, 1fr))` }}>
            {columns.map((legend) => {
              const cover = coverage(legend);
              return (
                <article key={legend.id} className={`legend-head${sideClass(legend.id) ? ` ${sideClass(legend.id)}` : ""}`}>
                  <Portrait legend={legend} />
                  <h3 className={legend.id === "ronaldo" ? "name-ronaldo" : legend.id === "messi" ? "name-messi" : undefined}>{legend.name}</h3>
                  <p className="legend-meta">{legend.country} · {legend.era}</p>
                  <div className="legend-cover" title={`${cover.known} of ${cover.total} figures on record`}>
                    <span className="label">Record</span>
                    <i><b style={{ width: `${(100 * cover.known) / cover.total}%` }} /></i>
                    <span className="legend-cover-n">{cover.known}/{cover.total}</span>
                  </div>
                </article>
              );
            })}
          </div>

          {GROUPS.map((group) => (
            <section key={group.id} className="legend-group" aria-labelledby={`lg-${group.id}`}>
              <h2 id={`lg-${group.id}`}>{group.label}</h2>
              <p className="stat-note">{group.lede}</p>
              <table className="legend-table">
                <thead className="sr-only">
                  <tr><th scope="col">Stat</th>{columns.map((legend) => <th key={legend.id} scope="col">{legend.name}</th>)}</tr>
                </thead>
                <tbody>
                  {STATS.filter((stat) => stat.group === group.id).map((stat) => {
                    const cells = columns.map((legend) => cellFor(legend, stat));
                    const known = cells.map((cell) => cell.value).filter((value): value is number => value != null);
                    const top = known.length > 1 ? Math.max(...known) : null;
                    const lead = top != null && known.filter((value) => value === top).length < known.length ? top : null;
                    return (
                      <tr key={stat.key}>
                        <th scope="row">
                          <span>{stat.label}</span>
                          <small>{stat.hint}</small>
                        </th>
                        {cells.map((cell, index) => (
                          <td key={columns[index].id} className={cell.value != null && cell.value === lead ? "is-lead" : undefined}>
                            {cell.value != null ? (
                              <b className={cell.status === "partial" ? "is-partial" : undefined}>
                                {show(stat, cell.value)}{cell.status === "partial" ? <sup title="Incomplete or disputed record">*</sup> : null}
                              </b>
                            ) : (
                              <span className={`legend-gap ${cell.status}`}>{cell.gap ?? (cell.status === "not_applicable" ? "Did not exist" : "Not recorded")}</span>
                            )}
                            {cell.label ? <small>{cell.label}</small> : null}
                            {cell.note ? <small className="legend-cell-note">{cell.note}</small> : null}
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </section>
          ))}

          {columns.some((legend) => legend.notes.length) ? (
            <section className="legend-group">
              <h2>Context</h2>
              <ul className="legend-notes">
                {columns.flatMap((legend) => legend.notes.map((note) => <li key={`${legend.id}-${note}`}><b>{legend.short}.</b> {note}</li>))}
              </ul>
            </section>
          ) : null}
        </>
      )}
    </div>
  );
}
