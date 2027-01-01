"use client";

import { useEffect, useState } from "react";
import { replaceQuery } from "@/lib/url-state";

/**
 * A list's filters and page, kept in the address so that going back from a
 * detail page returns to the same place. Any change but a page turn goes to
 * page 1. `defaults` must be a constant. With `synced` off, the address is left alone.
 */
export function useListState<T extends Record<string, string>>(defaults: T, synced = true) {
  const [state, setState] = useState({ ...defaults, page: 1 });

  useEffect(() => {
    if (!synced) return;
    const params = new URLSearchParams(window.location.search);
    const filters = Object.fromEntries(Object.keys(defaults).map((key) => [key, params.get(key) ?? defaults[key]])) as T;
    setState({ ...filters, page: Math.max(1, Math.floor(Number(params.get("page"))) || 1) });
  }, [defaults, synced]);

  function update(patch: Partial<T> & { page?: number }) {
    const next = { ...state, page: 1, ...patch };
    setState(next);
    if (!synced) return;
    replaceQuery({
      ...Object.fromEntries(Object.keys(defaults).map((key) => [key, next[key] === defaults[key] ? null : String(next[key])])),
      page: next.page > 1 ? String(next.page) : null,
    });
  }

  return [state, update] as const;
}
