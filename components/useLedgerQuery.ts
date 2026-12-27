"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  applyLedgerQuery,
  emptyLedgerQuery,
  parseLedgerQuery,
  serializeLedgerQuery,
  type LedgerQuery,
} from "@/lib/ledger-query.mjs";
import { replaceSearch } from "@/lib/url-state";

export function useLedgerQuery() {
  const params = useSearchParams();
  const [query, setQuery] = useState<LedgerQuery>(() => parseLedgerQuery(params.toString()));
  const queryRef = useRef(query);
  const written = useRef(serializeLedgerQuery(query));
  queryRef.current = query;

  useEffect(() => {
    const next = parseLedgerQuery(params.toString());
    const serialized = serializeLedgerQuery(next);
    if (serialized === written.current) return;
    written.current = serialized;
    setQuery(next);
  }, [params]);

  const publish = useCallback((next: LedgerQuery) => {
    const applied = applyLedgerQuery(window.location.search, next);
    written.current = serializeLedgerQuery(next);
    setQuery(next);
    replaceSearch(applied);
  }, []);

  const update = useCallback((partial: Partial<LedgerQuery>) => {
    publish({ ...queryRef.current, ...partial });
  }, [publish]);

  const clear = useCallback(() => {
    publish({ ...emptyLedgerQuery(), scope: queryRef.current.scope, sort: queryRef.current.sort });
  }, [publish]);

  return { query, update, clear };
}
