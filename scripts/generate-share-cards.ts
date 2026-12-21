import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Resvg } from "@resvg/resvg-js";
import sharp from "sharp";
import { renderCard } from "../lib/card-svg.ts";
import { loadShareCards, loadThisWeek } from "../lib/load-ledger.ts";
import { generateGoalCards, writeRuntimeStats } from "./goal-cards.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = join(root, "public", "og");
const fonts = [
  "BarlowCondensed-SemiBold.ttf",
  "BarlowCondensed-Medium.ttf",
  "Oxanium-SemiBold.ttf",
  "Inter-Medium.ttf",
  "Inter-Regular.ttf",
].map((name) => join(root, "assets", "fonts", name));

async function pngUri(file: string): Promise<string> {
  const png = await sharp(file).png().toBuffer();
  return `data:image/png;base64,${png.toString("base64")}`;
}

function crestUri(): string {
  const svg = readFileSync(join(root, "public", "brand", "crest-simple.svg"));
  const png = new Resvg(svg, {
    fitTo: { mode: "width", value: 256 },
    font: { fontFiles: fonts, loadSystemFonts: false },
  }).render().asPng();
  return `data:image/png;base64,${Buffer.from(png).toString("base64")}`;
}

const cards = loadShareCards(root);
const week = loadThisWeek(root);
mkdirSync(outDir, { recursive: true });

const images = {
  crest: crestUri(),
  ronaldo: await pngUri(join(root, "public", "players", "ronaldo-card-800.webp")),
  messi: await pngUri(join(root, "public", "players", "messi-card-800.webp")),
};

for (const card of cards) {
  const { svg } = renderCard(card, images);
  const png = new Resvg(svg, {
    font: { fontFiles: fonts, loadSystemFonts: false, defaultFontFamily: "Inter" },
  }).render().asPng();
  writeFileSync(join(outDir, `${card.id}.png`), png);
}

writeFileSync(join(root, "data", "generated", "share-cards.json"), `${JSON.stringify(cards, null, 2)}\n`);
writeFileSync(join(root, "data", "generated", "this-week.json"), `${JSON.stringify(week, null, 2)}\n`);
console.log(`Wrote ${cards.length} cards to ${outDir}`);

writeRuntimeStats(root);
await generateGoalCards(root, fonts, images.crest);
