// One place that writes filter and view state into the address bar.
//
// Always pass window.history.state through. Passing null makes the Next app
// router restore the previous query on its next render, which brings back
// parameters a reset just removed (for example ?page= after clearing filters).

function currentPath(): string {
  return `${window.location.pathname}${window.location.search}${window.location.hash}`;
}

/** Replace the query string, keeping the path and hash. `search` may start with "?" or be empty. */
export function replaceSearch(search: string): void {
  const query = search && !search.startsWith("?") ? `?${search}` : search;
  const next = `${window.location.pathname}${query}${window.location.hash}`;
  if (next !== currentPath()) window.history.replaceState(window.history.state, "", next);
}

/** Set or remove query parameters. An empty, null or undefined value removes the key. */
export function replaceQuery(values: Record<string, string | null | undefined>): void {
  const url = new URL(window.location.href);
  for (const [key, value] of Object.entries(values)) {
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }
  replaceSearch(url.search);
}
