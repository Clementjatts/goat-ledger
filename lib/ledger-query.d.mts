export type LedgerScope = "top_level" | "all";
export type LedgerVenue = "" | "home" | "away";
export type LedgerSide = "" | "country" | "club";

export type LedgerQuery = {
  competition: string;
  season: string;
  team: string;
  opponent: string;
  venue: LedgerVenue;
  type: string;
  minuteFrom: number | null;
  minuteTo: number | null;
  q: string;
  scope: LedgerScope;
  assistedBy: string;
  scorer: string;
  side: LedgerSide;
};

export function emptyLedgerQuery(): LedgerQuery;
export function fold(value: string | null | undefined): string;
export function minuteValue(text: string | null | undefined): number | null;
export function parseMinuteParam(value: string | null | undefined): { from: number | null; to: number | null };
export function parseLedgerQuery(search: string): LedgerQuery;
export function serializeLedgerQuery(query: LedgerQuery): string;
export function applyLedgerQuery(currentSearch: string, query: LedgerQuery): string;
export function hasLedgerFilters(query: LedgerQuery): boolean;
export function ledgerQueryActive(query: LedgerQuery): boolean;
export function filterLedgerRows<T>(
  rows: readonly T[],
  query: LedgerQuery,
  options?: { country?: string; basis?: string; kind?: "goal" | "assist" },
): T[];
