export const SITE_URL = "https://goat.clementadegbenro.com";
export const SITE_NAME = "The GOAT Ledger";
export const RETRIEVED_ON = "12 December 2026";

export function path(href: string): string {
  const [pathname, query] = href.split("?");
  const base = pathname === "/" ? "/" : pathname.endsWith("/") ? pathname : `${pathname}/`;
  return query ? `${base}?${query}` : base;
}
