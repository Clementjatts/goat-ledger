# Updating the ledger

`scripts/build_dataset.py` downloads Transfermarkt’s all-goals pages and match feeds, plus competition and club names, and writes `data/generated`. Cached responses sit in `data/cache` and are not committed. Feeds, all-goals pages and Wikipedia sections expire after 12 hours, so a rerun picks up new matches. Set `GOAT_CACHE_HOURS=0` to refetch everything. Match reports for finished games are kept.

`scripts/build_honours.py` reads the Honours sections of the English Wikipedia player articles and the Records sections of the career-achievements articles.

```bash
python3 scripts/build_dataset.py
python3 scripts/build_honours.py
```

Or `npm run data`.

The site build does not call Transfermarkt. `npm run build` copies the goal and assist logs and the search index, the only files the browser fetches, into `public/data` (everything else is bundled at build time) and exports a static site to `out/`.

Top-level scope, applied the same way to both players: senior club and senior national-team matches. Youth competitions, Olympic and youth selections (including friendlies Transfermarkt files under International Friendlies), and Messi’s Barcelona C games are excluded. MLS Cup Playoffs stay with league goals. The Arab Club Champions Cup stays in the top-level total and is flagged.

Assist rows use Transfermarkt’s match-feed count. The scorer is read from the match report when that report names him. Who assisted a goal comes from the all-goals page, filled from the match report only when the goal page is blank and the report names someone. Penalties and direct free kicks are not given an invented assister. Watch links are copied from the committed file `data/video-links.json`. A row with no verified video has no URL. The script refuses a search URL and any video URL that is not in that file.
