// Share images for /goal/<player>-<n>/. Each image is two layers: a
// background drawn once per player and variant (navy field, glow, painted
// art, crest, frame), and a transparent text layer drawn per goal. The build
// composites the two, so ~1,900 images cost one small text render each.
//
// The text never says "of <total>", so an image only changes when that
// goal's own data changes or it gains or loses the "latest" tag. Unchanged
// images keep the same bytes and are not re-uploaded on deploy.
import type { GoalPage } from "./goal-pages.ts";

export const GOAL_CARD_WIDTH = 1200;
export const GOAL_CARD_HEIGHT = 630;
export const GOAL_CARD_EXT = "jpg";

export function goalImagePath(slug: string): string {
  return `/og/goal/${slug}.${GOAL_CARD_EXT}`;
}

const GOLD = "#F6AE00";
const CYAN = "#00D8F6";
const IVORY = "#F2F5F8";
const MUTED = "#8A9BAD";
const W = GOAL_CARD_WIDTH;
const H = GOAL_CARD_HEIGHT;

export type GoalVariant = "standard" | "milestone";

export function escapeXml(value: string): string {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&apos;");
}

function fit(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
function longDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

export type BackgroundImages = { crest: string; art: string };

/** Static layer for one player and variant. `art` is a PNG data URI of the painted cutout. */
export function renderGoalBackground(player: "ronaldo" | "messi", variant: GoalVariant, images: BackgroundImages): string {
  const tone = player === "ronaldo" ? GOLD : CYAN;
  const milestone = variant === "milestone";
  const artH = milestone ? 640 : 620;
  const artW = (artH * 3) / 4;
  const artX = milestone ? W - artW + 30 : W - artW + 40;
  const artY = milestone ? H - artH + 6 : H - artH + 60;
  const rings = milestone
    ? `<circle cx="${artX + artW / 2}" cy="300" r="250" fill="none" stroke="${tone}" stroke-opacity="0.32" stroke-width="1.5"/>
       <circle cx="${artX + artW / 2}" cy="300" r="282" fill="none" stroke="${tone}" stroke-opacity="0.14" stroke-width="1"/>
       <circle cx="${artX + artW / 2}" cy="300" r="214" fill="none" stroke="${tone}" stroke-opacity="0.12" stroke-width="10"/>`
    : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#05080D"/>
      <stop offset="1" stop-color="#08121B"/>
    </linearGradient>
    <radialGradient id="glow" cx="${artX + artW / 2}" cy="290" r="${milestone ? 520 : 420}" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="${tone}" stop-opacity="${milestone ? 0.34 : 0.18}"/>
      <stop offset="1" stop-color="${tone}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="fade" gradientUnits="userSpaceOnUse" x1="${artX}" y1="0" x2="${artX + artW * 0.45}" y2="0">
      <stop offset="0" stop-color="#fff" stop-opacity="0"/>
      <stop offset="1" stop-color="#fff" stop-opacity="1"/>
    </linearGradient>
    <linearGradient id="fade-y" gradientUnits="userSpaceOnUse" x1="0" y1="${H - 150}" x2="0" y2="${H - 20}">
      <stop offset="0" stop-color="#fff" stop-opacity="1"/>
      <stop offset="1" stop-color="#fff" stop-opacity="${milestone ? 0.55 : 0}"/>
    </linearGradient>
    <mask id="art-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}">
      <rect x="${artX}" y="0" width="${artW}" height="${H}" fill="url(#fade)"/>
    </mask>
    <mask id="art-mask-y" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}">
      <rect x="0" y="0" width="${W}" height="${H}" fill="url(#fade-y)"/>
    </mask>
    <linearGradient id="rule" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${tone}"/>
      <stop offset="1" stop-color="${tone}" stop-opacity="0"/>
    </linearGradient>
    <clipPath id="frame"><rect x="28" y="18" width="1144" height="594" rx="22"/></clipPath>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#bg)"/>
  <g clip-path="url(#frame)">
    <rect width="${W}" height="${H}" fill="url(#glow)"/>
    ${rings}
    <g mask="url(#art-mask-y)"><g mask="url(#art-mask)">
      <image href="${images.art}" x="${artX}" y="${artY}" width="${artW}" height="${artH}" opacity="${milestone ? 1 : 0.92}" preserveAspectRatio="xMidYMid meet"/>
    </g></g>
  </g>
  <rect x="28" y="18" width="1144" height="594" rx="22" fill="none" stroke="${milestone ? tone : IVORY}" stroke-opacity="${milestone ? 0.55 : 0.12}" stroke-width="${milestone ? 1.5 : 1}"/>
  <image href="${images.crest}" x="58" y="40" width="46" height="46"/>
  <text x="116" y="72" fill="${GOLD}" font-family="Oxanium" font-weight="700" font-size="22" letter-spacing="2.4">THE GOAT LEDGER</text>
  <rect x="64" y="104" width="440" height="1.5" fill="url(#rule)"/>
  <text x="64" y="586" fill="${MUTED}" font-family="Inter" font-weight="400" font-size="16">goat.clementadegbenro.com</text>
  <rect x="28" y="606" width="1144" height="6" fill="${tone}"/>
</svg>`;
}

/** Per-goal text layer. Transparent outside the glyphs. */
export function renderGoalText(page: GoalPage): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${renderGoalTextBody(page)}</svg>`;
}

/** Several text layers stacked vertically, so one render (one font load) serves a batch. */
export function renderGoalTextStack(bodies: string[]): string {
  const height = H * bodies.length;
  const layers = bodies.map((body, index) => `<g transform="translate(0 ${index * H})">${body}</g>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${height}" viewBox="0 0 ${W} ${height}">${layers}</svg>`;
}

export function renderGoalTextBody(page: GoalPage): string {
  const tone = page.player === "ronaldo" ? GOLD : CYAN;
  const name = page.player === "ronaldo" ? "CRISTIANO RONALDO" : "LIONEL MESSI";
  const milestone = page.milestones.length > 0;
  const lines: string[] = [];
  let y = 150;
  if (milestone) {
    // Highest-ranked tag leads: century, first, team first, then latest.
    const rank = { century: 0, first: 1, "team-first": 2, latest: 3 } as const;
    const tags = [...page.milestones].sort((a, b) => rank[a.kind] - rank[b.kind]);
    const label = fit(tags.map((tag) => tag.label).join(" · ").toUpperCase(), 52);
    const width = Math.round(label.length * 10.6 + 64);
    lines.push(`<rect x="64" y="${y - 22}" width="${width}" height="36" rx="18" fill="${tone}" fill-opacity="0.14" stroke="${tone}" stroke-opacity="0.8"/>`);
    lines.push(`<path d="M 86 ${y - 4} l 7 -7 l 7 7 l -7 7 z" fill="${tone}"/>`);
    lines.push(`<text x="110" y="${y + 2}" fill="${tone}" font-family="Inter" font-weight="500" font-size="15" letter-spacing="2">${escapeXml(label)}</text>`);
    y += 46;
  }
  lines.push(`<text x="64" y="${y}" fill="${IVORY}" font-family="Inter" font-weight="500" font-size="17" letter-spacing="3">${escapeXml(`${name} · ${fit(page.team.toUpperCase(), 26)}`)}</text>`);
  const numberSize = milestone ? 196 : 176;
  const numberY = y + numberSize * 0.86 + 8;
  lines.push(`<text x="58" y="${numberY}" font-family="Barlow Condensed" font-weight="600" font-size="${numberSize}" letter-spacing="-2"><tspan fill="${IVORY}" font-size="${Math.round(numberSize * 0.42)}" letter-spacing="2">GOAL </tspan><tspan fill="${tone}">${page.career.toLocaleString("en-GB")}</tspan></text>`);
  y = numberY + 58;
  lines.push(`<text x="64" y="${y}" fill="${IVORY}" font-family="Barlow Condensed" font-weight="600" font-size="44">${escapeXml(fit(`v ${page.opponent ?? "opponent not recorded"}`, 30))}</text>`);
  y += 40;
  lines.push(`<text x="64" y="${y}" fill="${MUTED}" font-family="Inter" font-weight="400" font-size="20">${escapeXml(fit(`${longDate(page.date)} · ${page.competition}`, 58))}</text>`);
  y += 40;
  // Score from his team's side, worded so the perspective is plain.
  const after = page.state.state !== "unknown" ? page.state.after : null;
  const score = after
    ? `${after.own > after.opp ? "LEADS" : after.own === after.opp ? "LEVEL" : "TRAILS"} ${after.own}–${after.opp}`
    : null;
  const facts = [page.minute ? `${page.minute.replace("'", "′")}` : null, page.state.state !== "unknown" ? page.stateLabel.toUpperCase() : null, score]
    .filter(Boolean)
    .join("  ·  ");
  if (facts) lines.push(`<text x="64" y="${y}" fill="${IVORY}" font-family="Barlow Condensed" font-weight="500" font-size="26" letter-spacing="1.5">${escapeXml(facts)}</text>`);
  return lines.join("");
}
