// Share images for every goal page, plus the small runtime JSON the browser
// reads for "On this day" and the scoring calendar.
//
// Speed: the background (navy field, glow, painted art, crest, frame) is drawn
// once per player and variant, four renders in all. Each goal then renders
// only a transparent text layer and is composited over it, spread over worker
// threads. Images are cached by a hash of their inputs under
// node_modules/.cache, so a rebuild with unchanged data copies files instead
// of drawing them.
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { join } from "node:path";
import { Worker } from "node:worker_threads";
import { Resvg } from "@resvg/resvg-js";
import sharp from "sharp";
import { GOAL_CARD_EXT, GOAL_CARD_HEIGHT, GOAL_CARD_WIDTH, renderGoalBackground, renderGoalTextBody, type GoalVariant } from "../lib/goal-card-svg.ts";
import { loadGoalPages, PLAYERS } from "../lib/goal-pages.ts";
import { buildCalendar, buildOnThisDay, type GoalRow, type MatchRow } from "../lib/goal-stats.ts";

const QUALITY = 80;
// Text layers drawn per Resvg render. 12 layers is a 1200x7560 canvas, ~36 MB.
const STACK = 12;
// Bump when the template changes so cached images are redrawn.
const TEMPLATE_VERSION = "goal-card-v3";

function readJson<T>(root: string, rel: string): T {
  return JSON.parse(readFileSync(join(root, rel), "utf8")) as T;
}

async function artUri(file: string, height: number): Promise<string> {
  const png = await sharp(file).resize({ height }).png().toBuffer();
  return `data:image/png;base64,${png.toString("base64")}`;
}

export function writeRuntimeStats(root: string) {
  const out = join(root, "public", "stats");
  rmSync(out, { recursive: true, force: true });
  mkdirSync(join(out, "on-this-day"), { recursive: true });
  const goals = { ronaldo: readJson<GoalRow[]>(root, "data/generated/goals-ronaldo.json"), messi: readJson<GoalRow[]>(root, "data/generated/goals-messi.json") };
  const assists = { ronaldo: readJson<GoalRow[]>(root, "data/generated/assists-ronaldo.json"), messi: readJson<GoalRow[]>(root, "data/generated/assists-messi.json") };
  const compare = readJson<{ players: Record<string, MatchRow[]> }>(root, "data/generated/compare-index.json");
  // One small file per calendar day, so the home page fetches only today's goals.
  const index = buildOnThisDay(goals);
  const leap = new Date(Date.UTC(2024, 0, 1));
  for (let day = 0; day < 366; day += 1) {
    const date = new Date(leap.getTime() + day * 86400000);
    const key = date.toISOString().slice(5, 10);
    writeFileSync(join(out, "on-this-day", `${key}.json`), JSON.stringify(index[key] ?? []));
  }
  for (const player of PLAYERS) {
    const calendar = buildCalendar(player, compare.players[player], goals[player], assists[player], player === "ronaldo" ? "Portugal" : "Argentina");
    writeFileSync(join(out, `calendar-${player}.json`), JSON.stringify(calendar));
  }
}

export async function generateGoalCards(root: string, fontFiles: string[], crestUri: string) {
  const started = Date.now();
  const outDir = join(root, "public", "og", "goal");
  const cacheDir = join(root, "node_modules", ".cache", "goat-goal-cards");
  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });
  mkdirSync(cacheDir, { recursive: true });

  const pages = loadGoalPages(root);
  const backgrounds: Record<string, Uint8Array> = {};
  const art: Record<string, Record<GoalVariant, string>> = {};
  for (const player of PLAYERS) {
    art[player] = {
      standard: await artUri(join(root, "public", "players", `${player}-cutout.webp`), 600),
      milestone: await artUri(join(root, "public", "players", `${player}-cutout-glow.webp`), 640),
    };
    for (const variant of ["standard", "milestone"] as GoalVariant[]) {
      const svg = renderGoalBackground(player, variant, { crest: crestUri, art: art[player][variant] });
      const rendered = new Resvg(svg, { font: { fontFiles, loadSystemFonts: false, defaultFontFamily: "Inter" } }).render();
      backgrounds[`${player}-${variant}`] = rendered.pixels;
    }
  }
  const bgHash = createHash("sha1").update(TEMPLATE_VERSION).update(String(QUALITY));
  for (const key of Object.keys(backgrounds).sort()) bgHash.update(key).update(backgrounds[key]);
  const bgKey = bgHash.digest("hex");

  type Job = { body: string; background: string; out: string; cache: string };
  const jobs: Job[] = [];
  let cached = 0;
  let milestones = 0;
  for (const player of PLAYERS) {
    for (const page of pages[player]) {
      const variant: GoalVariant = page.milestones.length ? "milestone" : "standard";
      if (variant === "milestone") milestones += 1;
      const body = renderGoalTextBody(page);
      const hash = createHash("sha1").update(bgKey).update(variant).update(player).update(body).digest("hex");
      const out = join(outDir, `${page.slug}.${GOAL_CARD_EXT}`);
      const cache = join(cacheDir, `${hash}.${GOAL_CARD_EXT}`);
      if (existsSync(cache)) {
        copyFileSync(cache, out);
        cached += 1;
      } else {
        jobs.push({ body, background: `${player}-${variant}`, out, cache });
      }
    }
  }

  if (jobs.length) {
    const threads = Math.max(1, Math.min(availableParallelism(), 8, Math.ceil(jobs.length / (STACK * 4))));
    const chunks: Job[][] = Array.from({ length: threads }, () => []);
    jobs.forEach((job, index) => chunks[index % threads].push(job));
    await Promise.all(chunks.map((chunk) => new Promise<void>((resolve, reject) => {
      const worker = new Worker(new URL("./goal-cards-worker.ts", import.meta.url), {
        workerData: { fontFiles, backgrounds, width: GOAL_CARD_WIDTH, height: GOAL_CARD_HEIGHT, quality: QUALITY, stack: STACK },
      });
      worker.once("message", () => {
        void worker.terminate();
        resolve();
      });
      worker.once("error", reject);
      worker.postMessage(chunk);
    })));
  }

  const files = readdirSync(outDir);
  const bytes = files.reduce((sum, name) => sum + statSync(join(outDir, name)).size, 0);
  const seconds = ((Date.now() - started) / 1000).toFixed(1);
  console.log(`Goal cards: ${files.length} images (${milestones} milestone), ${(bytes / 1048576).toFixed(1)} MB, ${jobs.length} drawn, ${cached} from cache, ${seconds}s`);
}
