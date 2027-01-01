/** Rows on each page of every paged list. */
export const PAGE_SIZE = 20;

export const pagesFor = (rows: number) => Math.max(1, Math.ceil(rows / PAGE_SIZE));

/** The page buttons to show, seven at most. null is a gap. */
export function pageWindow(page: number, pageCount: number): (number | null)[] {
  const span = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, index) => from + index);
  if (pageCount <= 7) return span(1, pageCount);
  if (page <= 4) return [...span(1, 5), null, pageCount];
  if (page >= pageCount - 3) return [1, null, ...span(pageCount - 4, pageCount)];
  return [1, null, page - 1, page, page + 1, null, pageCount];
}
