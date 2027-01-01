"use client";

import { pageWindow } from "@/lib/paging";

/** Previous, page numbers, Next. Nothing when everything fits on one page. */
export function Pager({ page, pageCount, onPage, label = "Pages" }: { page: number; pageCount: number; onPage: (page: number) => void; label?: string }) {
  if (pageCount < 2) return null;
  return (
    <nav className="pager" aria-label={label}>
      <button type="button" className="pager-step" aria-label="Previous page" disabled={page <= 1} onClick={() => onPage(page - 1)}>
        <span aria-hidden="true">←</span><span className="pager-word">Previous</span>
      </button>
      {pageWindow(page, pageCount).map((item, index) => (item === null
        ? <span key={`gap-${index}`} className="pager-gap" aria-hidden="true">…</span>
        : (
          <button key={item} type="button" aria-label={`Page ${item} of ${pageCount}`} aria-current={item === page ? "page" : undefined} onClick={() => onPage(item)}>{item}</button>
        )))}
      <button type="button" className="pager-step" aria-label="Next page" disabled={page >= pageCount} onClick={() => onPage(page + 1)}>
        <span className="pager-word">Next</span><span aria-hidden="true">→</span>
      </button>
    </nav>
  );
}
