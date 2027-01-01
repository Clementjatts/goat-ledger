# Updating the ledger

`scripts/build_dataset.py` downloads Transfermarkt’s all-goals pages and match feeds, plus competition and club names, and writes `data/generated`. Cached responses sit in `data/cache` and are not committed. Feeds, all-goals pages and Wikipedia sections expire after 12 hours, so a rerun picks up new matches. Set `GOAT_CACHE_HOURS=0` to refetch everything. Match reports for finished games are kept.

`scripts/build_honours.py` reads the Honours sections of the English Wikipedia player articles and the Records sections of the career-achievements articles.

```bash
python3 scripts/build_dataset.py
python3 scripts/build_honours.py
```

Or `npm run data`.

## Weekly refresh

A scheduled Claude cloud session runs `scripts/refresh.sh` every Monday at 5:17 AM UK time. Each run rebuilds from the full source pages, so it picks up everything since the last one. Transfermarkt blocks GitHub's Actions runners, so a GitHub workflow can't do it. The script sets `GOAT_STRICT=1`, so a blocked Wikipedia or fixtures request fails the run instead of writing an empty cross-check. `scripts/data_changed.py` compares the output with the last commit, ignoring the `retrieved_on` date stamps. If something really changed, the script typechecks, builds and tests the site, and the session merges the result into main through a pull request, which Cloudflare Pages deploys. If nothing changed (exit 3), or any step fails, nothing is committed.

A goal or assist in a match that is not in `data/video-links.json` yet gets a "No verified video" record there, so new goals publish without waiting for a video. Adding a verified video is still a manual edit of that file.

Goalkeeper, ground, manager and shirt number sit in `data/generated/goal-details.json`, kept by `scripts/goal_details.py` from the same file as the shot positions. A goal without details is looked up on every refresh. That script also holds the goalkeeper names and match errors we correct in the source.

`match-details.json` holds the ground, manager, shirt and round of each match, from messivsronaldo.app. `matches-*.json` holds one row per senior appearance with penalties and cards, written by `scripts/match_log.py`. Run that script on its own to rebuild it without the match reports. How a penalty was missed and what he did in a shoot-out sit in `data/generated/penalty-details.json`.

Shot distances and positions sit in `data/generated/goal-distances.json`, one record per top-level goal, and `scripts/goal_distance.py` copies them onto the goal logs. A goal with no record yet is looked up on messivsronaldo.app during the refresh, and penalties are set at 11 m. If the site is down or has not listed the goal, the goal shows no distance and the next refresh tries again.

`retrieved_on` is the day the scrapers ran. Set `GOAT_RETRIEVED_ON=YYYY-MM-DD` to pin it.

The site build does not call Transfermarkt. `npm run build` copies the goal and assist logs and the search index, the only files the browser fetches, into `public/data` (everything else is bundled at build time) and exports a static site to `out/`.

Top-level scope, applied the same way to both players: senior club and senior national-team matches. Youth competitions, Olympic and youth selections (including friendlies Transfermarkt files under International Friendlies), and Messi’s Barcelona C games are excluded. MLS Cup Playoffs stay with league goals. The Arab Club Champions Cup stays in the top-level total and is flagged.

Assist rows use Transfermarkt’s match-feed count. The scorer is read from the match report when that report names him. Who assisted a goal comes from the all-goals page, filled from the match report only when the goal page is blank and the report names someone. Penalties and direct free kicks are not given an invented assister. Watch links are copied from the committed file `data/video-links.json`. A row with no verified video has no URL. The script refuses a search URL and any video URL that is not in that file.
