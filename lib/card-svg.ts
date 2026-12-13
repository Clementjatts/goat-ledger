import type { ShareCard } from "./share-cards.ts";

export const CARD_WIDTH = 1200;
export const CARD_HEIGHT = 675;

export type CardImages = {
  crest: string;
  ronaldo: string;
  messi: string;
};

export type CardNode = {
  player: "ronaldo" | "messi" | "shared";
  role: string;
  x: number;
  y: number;
  text: string;
};

const GOLD = "#F6AE00";
const CYAN = "#00D8F6";
const IVORY = "#F4EFE6";
const MUTED = "#9AA6B2";

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function wrap(text: string, max: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (trial.length > max && line) {
      lines.push(line);
      line = word;
    } else {
      line = trial;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function valueSize(value: string): number {
  if (value.length >= 9) return 68;
  if (value.length >= 7) return 80;
  if (value.length >= 5) return 96;
  return 112;
}

function textNode(node: CardNode, attrs: string): string {
  return `<text data-player="${node.player}" data-role="${node.role}" x="${node.x}" y="${node.y}" ${attrs}>${escapeXml(node.text)}</text>`;
}

export function renderCard(card: ShareCard, images: CardImages): { svg: string; nodes: CardNode[] } {
  const nodes: CardNode[] = [];
  const left = 300;
  const right = 900;
  const valueFont = Math.min(valueSize(card.ronaldo), valueSize(card.messi));
  const push = (node: CardNode) => {
    nodes.push(node);
    return node;
  };

  push({ player: "shared", role: "wordmark", x: 108, y: 64, text: "THE GOAT LEDGER" });
  push({ player: "shared", role: "url", x: 1136, y: 648, text: "goat.clementadegbenro.com" });
  push({ player: "shared", role: "title", x: 600, y: 118, text: card.title.toUpperCase() });

  const columns = [
    { player: "ronaldo" as const, x: left, value: card.ronaldo, detail: card.ronaldoDetail, color: GOLD },
    { player: "messi" as const, x: right, value: card.messi, detail: card.messiDetail, color: CYAN },
  ];
  for (const column of columns) {
    push({ player: column.player, role: "name", x: column.x, y: 392, text: column.player === "ronaldo" ? "Ronaldo" : "Messi" });
    push({ player: column.player, role: "label", x: column.x, y: 428, text: card.label });
    push({ player: column.player, role: "value", x: column.x, y: 548, text: column.value });
    if (column.detail) push({ player: column.player, role: "detail", x: column.x, y: 582, text: column.detail });
  }

  const footer = [card.note, card.source].filter(Boolean).join(" ");
  const lines = wrap(footer, 78).slice(0, 2);
  lines.forEach((line, index) => {
    push({ player: "shared", role: "footer", x: 64, y: 628 + index * 18, text: line });
  });

  const portrait = (player: "ronaldo" | "messi", cx: number, href: string) => {
    const size = 210;
    const x = cx - size / 2;
    const y = 142;
    if (!href) return "";
    return `<clipPath id="portrait-${player}"><rect x="${x}" y="${y}" width="${size}" height="${size}" rx="18"/></clipPath>
      <image href="${href}" x="${x}" y="${y}" width="${size}" height="${size}" clip-path="url(#portrait-${player})" preserveAspectRatio="xMidYMid slice"/>`;
  };

  const body = nodes.map((node) => {
    if (node.role === "wordmark") {
      return textNode(node, `fill="${GOLD}" font-family="Oxanium" font-weight="700" font-size="22" letter-spacing="2.4"`);
    }
    if (node.role === "url") {
      return textNode(node, `fill="${MUTED}" font-family="Inter" font-weight="400" font-size="15" text-anchor="end"`);
    }
    if (node.role === "title") {
      return textNode(node, `fill="${IVORY}" font-family="Inter" font-weight="500" font-size="22" text-anchor="middle" letter-spacing="3.2"`);
    }
    if (node.role === "name") {
      const color = node.player === "ronaldo" ? GOLD : CYAN;
      return textNode(node, `fill="${color}" font-family="Barlow Condensed" font-weight="700" font-size="28" text-anchor="middle" letter-spacing="1.6"`);
    }
    if (node.role === "label") {
      return textNode(node, `fill="${MUTED}" font-family="Inter" font-weight="500" font-size="14" text-anchor="middle" letter-spacing="1.8"`);
    }
    if (node.role === "value") {
      const color = node.player === "ronaldo" ? GOLD : CYAN;
      return textNode(node, `fill="${color}" font-family="Barlow Condensed" font-weight="700" font-size="${valueFont}" text-anchor="middle"`);
    }
    if (node.role === "detail") {
      return textNode(node, `fill="${IVORY}" font-family="Inter" font-weight="400" font-size="16" text-anchor="middle"`);
    }
    return textNode(node, `fill="${MUTED}" font-family="Inter" font-weight="400" font-size="14" text-anchor="start"`);
  }).join("");

  const crest = images.crest
    ? `<image href="${images.crest}" x="48" y="28" width="48" height="48"/>`
    : "";

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${CARD_WIDTH}" height="${CARD_HEIGHT}" viewBox="0 0 ${CARD_WIDTH} ${CARD_HEIGHT}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#05080D"/>
      <stop offset="1" stop-color="#08121B"/>
    </linearGradient>
    <radialGradient id="glow-ronaldo" cx="300" cy="250" r="280" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="${GOLD}" stop-opacity="0.22"/>
      <stop offset="1" stop-color="${GOLD}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="glow-messi" cx="900" cy="250" r="280" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="${CYAN}" stop-opacity="0.2"/>
      <stop offset="1" stop-color="${CYAN}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="${CARD_WIDTH}" height="${CARD_HEIGHT}" fill="url(#bg)"/>
  <rect width="600" height="${CARD_HEIGHT}" fill="url(#glow-ronaldo)"/>
  <rect x="600" width="600" height="${CARD_HEIGHT}" fill="url(#glow-messi)"/>
  <rect x="28" y="18" width="1144" height="639" rx="22" fill="none" stroke="#F4EFE6" stroke-opacity="0.12"/>
  ${crest}
  <line x1="48" y1="92" x2="1152" y2="92" stroke="#F4EFE6" stroke-opacity="0.14"/>
  ${portrait("ronaldo", left, images.ronaldo)}
  ${portrait("messi", right, images.messi)}
  ${body}
  <rect x="28" y="652" width="572" height="4" fill="${GOLD}"/>
  <rect x="600" y="652" width="572" height="4" fill="${CYAN}"/>
</svg>`;

  return { svg, nodes };
}
