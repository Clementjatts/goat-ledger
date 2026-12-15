import summary from "@/data/generated/summary.json";
import { longDate } from "@/lib/format";

export const SITE_URL = "https://goat.clementadegbenro.com";
export const SITE_NAME = "The GOAT Ledger";
export const RETRIEVED_ON = longDate(summary.retrieved_on);

export const OG_DEFAULTS = {
  type: "website" as const,
  siteName: SITE_NAME,
  images: [{ url: `${SITE_URL}/og.png`, width: 1200, height: 630, alt: "The GOAT Ledger crest" }],
};

export function path(href: string): string {
  const [pathname, query] = href.split("?");
  const base = pathname === "/" ? "/" : pathname.endsWith("/") ? pathname : `${pathname}/`;
  return query ? `${base}?${query}` : base;
}
