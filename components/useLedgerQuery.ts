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
    const url = `${window.location.pathname}${applied}${window.location.hash}`;
    const current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (url !== current) history.replaceState(window.history.state, "", url);
  }, []);

  const update = useCallback((partial: Partial<LedgerQuery>) => {
    publish({ ...queryRef.current, ...partial });
  }, [publish]);

  const clear = useCallback(() => {
    publish({ ...emptyLedgerQuery(), scope: queryRef.current.scope });
  }, [publish]);

  return { query, update, clear };
}
