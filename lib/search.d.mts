export type SearchHit = { label: string; hint: string; href: string; keys?: string; rank?: number };
export type PreparedHit = { hit: SearchHit; label: string; all: string };
export function searchTokens(query: string): string[];
export function prepareSearch(hits: readonly SearchHit[]): PreparedHit[];
export function searchHits(prepared: readonly PreparedHit[], query: string, limit?: number): SearchHit[];
