import { LEGENDS } from "@/lib/legends";
import type { MetadataRoute } from "next";
import { getOpponentCatalog } from "@/lib/opponent-catalog";
import { loadGoalPages, PLAYERS } from "@/lib/goal-pages";
import { SITE_URL } from "@/lib/site";
import summary from "@/data/generated/summary.json";

export const dynamic = "force-static";

const PATHS = [
  "/",
  "/goals/ronaldo/",
  "/goals/messi/",
  "/assists/ronaldo/",
  "/assists/messi/",
  "/trophies/",
  "/records/",
  "/claims/",
  "/sources/",
  "/big-games/",
  "/charts/",
  "/multi-goal-games/",
  "/road-to-1000/",
  "/head-to-head/",
  "/compare/",
  "/legends/",
  "/race/",
  "/milestones/",
  "/honours/",
  "/anatomy/",
  "/hat-tricks/",
  "/cards/",
  "/opponents/",
  "/profile/ronaldo/",
  "/profile/messi/",
];

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    ...PATHS,
    ...getOpponentCatalog().opponents.map((row) => `/opponents/${row.slug}/`),
    ...LEGENDS.map((legend) => `/profile/${legend.id}/`),
    ...PLAYERS.flatMap((player) => loadGoalPages()[player].map((page) => `/goal/${page.slug}/`)),
  ];
  return paths.map((pathname) => ({
    url: `${SITE_URL}${pathname}`,
    lastModified: summary.retrieved_on,
  }));
}
