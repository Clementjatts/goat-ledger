# The GOAT Ledger

Sourced career records for Cristiano Ronaldo and Lionel Messi. The static site is meant to be served at [https://goat.clementadegbenro.com](https://goat.clementadegbenro.com).

Goal and assist rows come from Transfermarkt. The retrieval date is `retrieved_on` in `data/generated/summary.json`, and the site reads it from there. Published totals that use another definition are kept beside them. See `scripts/README.md` to refresh the data.

## Refresh and build

```bash
npm install
npm run data
npm run build
```

`npm run data` rebuilds the generated JSON from Transfermarkt and Wikipedia. `npm run build` copies that JSON into the site and writes the static export to `out/`. The export is a plain static site: no Node server and no Cloudflare Next.js runtime.

## Photographs

The portraits are “Cristiano Ronaldo Croatia v Portugal 2 July 2026-075” and “Leo Messi, Argentina v Egypt, 7 July 2026”, both by Bryan Berlin, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0), via Wikimedia Commons. They are cropped and tinted. Derivatives of those photographs are shared under CC BY-SA.

## Cloudflare Pages

1. In the Cloudflare dashboard, open **Workers & Pages** and create a **Pages** project. Connect this Git repository, or upload the `out/` folder with **Direct Upload**.
2. If the project builds from Git, set:
   - Build command: `npm run build`
   - Build output directory: `out`
   - Root directory: `/`
   - Environment variable: `NODE_VERSION` = `22`
3. Do not enable the Next.js runtime or `@cloudflare/next-on-pages`. The site is already a static export.
4. Deploy, and copy the `*.pages.dev` hostname Cloudflare assigns (for example `the-goat-ledger.pages.dev`).
5. In the Pages project, open **Custom domains** and add `goat.clementadegbenro.com`.
6. The zone for `clementadegbenro.com` is already on Cloudflare. If Pages does not add the DNS record itself, add this record on that zone and remove any other record for the name `goat`:

   | Type | Name | Target | Proxy | TTL |
   | --- | --- | --- | --- | --- |
   | CNAME | `goat` | the project’s `*.pages.dev` hostname | Proxied (orange cloud) | Auto |

7. Wait until the custom-domain status is Active. Cloudflare issues the certificate. SSL/TLS for the zone can stay on **Full**.

No A or AAAA record is required for this subdomain.
