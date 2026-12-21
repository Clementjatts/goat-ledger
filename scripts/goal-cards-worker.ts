// Worker for scripts/goal-cards.ts. Renders text layers in stacks (one
// Resvg instance per stack, because each instance pays a fixed ~110 ms set-up
// cost), slices each layer out and composites it over its pre-rendered
// background, then writes a JPEG.
import { writeFileSync } from "node:fs";
import { parentPort, workerData } from "node:worker_threads";
import { Resvg } from "@resvg/resvg-js";
import sharp from "sharp";
import { renderGoalTextStack } from "../lib/goal-card-svg.ts";

type Job = { body: string; background: string; out: string; cache: string };
type Init = { fontFiles: string[]; backgrounds: Record<string, Uint8Array>; width: number; height: number; quality: number; stack: number };

const init = workerData as Init;
const backgrounds = Object.fromEntries(Object.entries(init.backgrounds).map(([key, value]) => [key, Buffer.from(value)]));
const layerBytes = init.width * init.height * 4;
sharp.concurrency(1);

async function runStack(jobs: Job[]): Promise<number> {
  const rendered = new Resvg(renderGoalTextStack(jobs.map((job) => job.body)), {
    font: { fontFiles: init.fontFiles, loadSystemFonts: false, defaultFontFamily: "Inter" },
  }).render();
  const pixels = Buffer.from(rendered.pixels.buffer, rendered.pixels.byteOffset, rendered.pixels.byteLength);
  let bytes = 0;
  for (let index = 0; index < jobs.length; index += 1) {
    const job = jobs[index];
    const layer = pixels.subarray(index * layerBytes, (index + 1) * layerBytes);
    const jpeg = await sharp(backgrounds[job.background], { raw: { width: init.width, height: init.height, channels: 4 } })
      .composite([{ input: layer, raw: { width: init.width, height: init.height, channels: 4 } }])
      .flatten({ background: "#05080D" })
      .jpeg({ quality: init.quality, chromaSubsampling: "4:2:0", optimiseCoding: true })
      .toBuffer();
    writeFileSync(job.out, jpeg);
    if (job.cache) writeFileSync(job.cache, jpeg);
    bytes += jpeg.length;
  }
  return bytes;
}

parentPort?.on("message", async (jobs: Job[]) => {
  let bytes = 0;
  for (let start = 0; start < jobs.length; start += init.stack) bytes += await runStack(jobs.slice(start, start + init.stack));
  parentPort?.postMessage({ done: jobs.length, bytes });
});
