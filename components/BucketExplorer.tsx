"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { int, pluralise } from "@/lib/format";

export type BucketRow = { name: string; place: string; ronaldo: number; messi: number; href: string };
type Order = "total" | "ronaldo" | "messi" | "both";

const ORDERS: [Order, string][] = [
  ["total", "Most goals"],
  ["ronaldo", "Ronaldo"],
  ["messi", "Messi"],
  ["both", "Both scored"],
];
const STEP = 50;
const fold = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export function BucketExplorer({ noun, rows }: { noun: string; rows: BucketRow[] }) {
  const [order, setOrder] = useState<Order>("total");
  const [text, setText] = useState("");
  const [limit, setLimit] = useState(STEP);

  const found = useMemo(() => {
    const words = fold(text).split(/\s+/).filter(Boolean);
    const score = (row: BucketRow) => (order === "ronaldo" ? row.ronaldo : order === "messi" ? row.messi : row.ronaldo + row.messi);
    return rows
      .filter((row) => (order === "both" ? row.ronaldo > 0 && row.messi > 0 : score(row) > 0))
      .filter((row) => words.every((word) => fold(`${row.name} ${row.place}`).includes(word)))
      .sort((a, b) => score(b) - score(a) || b.ronaldo + b.messi - (a.ronaldo + a.messi) || a.name.localeCompare(b.name));
  }, [rows, order, text]);

  return (
    <section aria-label="Results">
      {rows.length > 20 ? (
        <label className="bucket-find">
          <span className="label">Find a {noun}</span>
          <input type="search" value={text} autoComplete="off" onChange={(event) => { setText(event.target.value); setLimit(STEP); }} />
        </label>
      ) : null}
      <div className="bucket-tabs" role="group" aria-label="Order">
        {ORDERS.map(([id, label]) => (
          <button key={id} type="button" aria-pressed={order === id} onClick={() => { setOrder(id); setLimit(STEP); }}>{label}</button>
        ))}
      </div>
      <p className="bucket-count" role="status">{found.length ? pluralise(found.length, noun) : `No ${noun} matches.`}</p>
      {found.length ? (
        <>
          <div className="bucket-row-head" aria-hidden="true"><span>Goals</span><span className="name-ronaldo">Ronaldo</span><span className="name-messi">Messi</span></div>
          <ol className="bucket-list">
            {found.slice(0, limit).map((row) => (
              <li key={`${row.name}|${row.place}`}>
                <Link
                  href={row.href}
                  className="bucket-row"
                  prefetch={false}
                  aria-label={`${row.name}${row.place ? `, ${row.place}` : ""}: Ronaldo ${pluralise(row.ronaldo, "goal")}, Messi ${pluralise(row.messi, "goal")}`}
                >
                  <span className="bucket-row-name">{row.name}{row.place ? <small>{row.place}</small> : null}</span>
                  <b className={row.ronaldo ? "name-ronaldo" : undefined}>{int(row.ronaldo)}</b>
                  <b className={row.messi ? "name-messi" : undefined}>{int(row.messi)}</b>
                </Link>
              </li>
            ))}
          </ol>
        </>
      ) : null}
      {found.length > limit ? (
        <button type="button" className="bucket-more" onClick={() => setLimit(limit + 100)}>Show more ({int(found.length - limit)} left)</button>
      ) : null}
    </section>
  );
}
