import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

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
  "/race/",
  "/milestones/",
  "/honours/",
  "/anatomy/",
  "/hat-tricks/",
  "/cards/",
];

export default function sitemap(): MetadataRoute.Sitemap {
  return PATHS.map((pathname) => ({
    url: `${SITE_URL}${pathname}`,
    lastModified: "2026-12-12",
  }));
}
