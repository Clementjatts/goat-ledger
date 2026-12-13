import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";

const require = createRequire("/tmp/pw/package.json");
const { chromium } = require("/tmp/pw/node_modules/playwright-core");

const base = process.argv[2] || "http://127.0.0.1:4173";
const pages = [
  ["home", "/"],
  ["goals-ronaldo", "/goals/ronaldo/"],
  ["goals-messi", "/goals/messi/"],
  ["assists-ronaldo", "/assists/ronaldo/"],
  ["assists-messi", "/assists/messi/"],
  ["compare", "/compare/"],
  ["race", "/race/"],
  ["milestones", "/milestones/"],
  ["road-to-1000", "/road-to-1000/"],
  ["head-to-head", "/head-to-head/"],
  ["anatomy", "/anatomy/"],
  ["big-games", "/big-games/"],
  ["multi-goal-games", "/multi-goal-games/"],
  ["charts", "/charts/"],
  ["trophies", "/trophies/"],
  ["records", "/records/"],
  ["honours", "/honours/"],
  ["claims", "/claims/"],
  ["cards", "/cards/"],
  ["sources", "/sources/"],
  ["opponents", "/opponents/"],
  ["opponent-sevilla", "/opponents/sevilla-fc/"],
  ["not-found", "/404.html"],
];

const SELECTOR = [
  ".stat",
  ".hero-stat",
  ".home-tiles > div",
  ".hero-mini > div",
  ".multi-counts button",
  ".big-tile",
  ".ledger-count",
  ".trophy-panel header",
  ".honour-heroes .dash-card",
  ".record-tile",
  ".meeting-tile",
  ".meeting-line",
  ".filter-result",
  ".opp-stat",
  ".opp-record",
  ".opp-row",
  ".opp-hero",
  ".same-age-readout",
  ".same-age-lead",
  ".mirror-card",
].join(",");

function audit(selector) {
  const issues = [];
  for (const el of document.querySelectorAll(selector)) {
    const text = (el.textContent || "").replace(/\s+/g, " ").trim();
    let lastElement = null;
    let sawSpace = false;
    for (const node of el.childNodes) {
      if (node.nodeType === 3) {
        if (/\s/.test(node.textContent || "")) sawSpace = true;
        continue;
      }
      if (node.nodeType !== 1) continue;
      if (lastElement && !sawSpace) {
        const left = (lastElement.textContent || "").trim().slice(-1);
        const right = (node.textContent || "").trim().slice(0, 1);
        const seam = `${left}${right}`;
        if (/[A-Za-z]\d|\d[A-Za-z]/.test(seam)) issues.push({ kind: "text", text: text.slice(0, 90), seam });
      }
      lastElement = node;
      sawSpace = false;
    }
    const kids = [...el.children].filter((child) => {
      const rect = child.getBoundingClientRect();
      return rect.width > 2 && rect.height > 2;
    });
    for (let index = 0; index < kids.length - 1; index += 1) {
      const a = kids[index].getBoundingClientRect();
      const b = kids[index + 1].getBoundingClientRect();
      const overlap = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      const beside = overlap > 4;
      const gap = beside ? b.left - a.right : b.top - a.bottom;
      if (gap < 3) {
        issues.push({
          kind: "gap",
          gap: Math.round(gap),
          text: text.slice(0, 90),
        });
      }
    }
  }
  return issues.slice(0, 12);
}

const browser = await chromium.launch({
  executablePath: "/usr/bin/google-chrome",
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});

const report = {};
for (const width of [1440, 390]) {
  for (const [name, url] of pages) {
    const page = await browser.newPage({ viewport: { width, height: width === 1440 ? 900 : 844 } });
    await page.goto(base + url, { waitUntil: "networkidle", timeout: 60000 });
    await page.waitForTimeout(400);
    if (url.includes("/opponents")) {
      await page.waitForSelector(".opp-stat", { timeout: 15000 });
    }
    if (url.includes("/goals/") || url.includes("/assists/")) {
      await page.waitForFunction(() => {
        const shown = (node) => {
          if (!node) return false;
          const style = getComputedStyle(node);
          const box = node.getBoundingClientRect();
          return style.display !== "none" && style.visibility !== "hidden" && box.height > 0;
        };
        return shown(document.querySelector(".ledger-table")) || shown(document.querySelector(".ledger-stack"));
      }, { timeout: 15000 });
    }
    const issues = await page.evaluate(audit, SELECTOR);
    report[`${name}-${width}`] = issues;
    if (issues.length) console.log("FLAG", name, width, JSON.stringify(issues));
    else console.log("OK", name, width);
    await page.close();
  }
}
await browser.close();
writeFileSync("/tmp/stat-gap-report.json", JSON.stringify(report, null, 2));
const flagged = Object.entries(report).filter(([, issues]) => issues.length);
console.log("FLAGGED", flagged.length, "of", Object.keys(report).length);
if (flagged.length) process.exit(1);
