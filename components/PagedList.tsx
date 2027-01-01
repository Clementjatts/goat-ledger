"use client";

import { useRef, useState, type ReactNode } from "react";
import { scrollBelowHeader } from "@/components/LedgerPager";
import { Pager } from "@/components/Pager";
import { PAGE_SIZE, pagesFor } from "@/lib/paging";

/** An ordered list, 20 items at a time. Items are <li> elements, so a server component can build them. */
export function PagedList({ items, className, label }: { items: ReactNode[]; className: string; label: string }) {
  const [page, setPage] = useState(1);
  const top = useRef<HTMLDivElement>(null);
  const start = (page - 1) * PAGE_SIZE;
  return (
    <div ref={top}>
      <ol className={className} start={start + 1}>{items.slice(start, start + PAGE_SIZE)}</ol>
      <Pager label={label} page={page} pageCount={pagesFor(items.length)} onPage={(next) => { setPage(next); scrollBelowHeader(top.current); }} />
    </div>
  );
}
