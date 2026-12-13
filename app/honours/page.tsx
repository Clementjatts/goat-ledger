import type { Metadata } from "next";
import { HonoursGrid } from "@/components/Dashboards";
import { HonoursTimeline } from "@/components/HonoursTimeline";
import { OG_DEFAULTS, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Individual honours",
  description: "Ballons d’Or, Golden Boots, FIFA Best and the other individual awards Wikipedia lists for both players.",
  alternates: { canonical: "/honours/" },
  openGraph: { ...OG_DEFAULTS, url: `${SITE_URL}/honours/` },
};

export default function Page() {
  return (
    <div className="frame page">
      <p className="kicker">Honours</p>
      <div className="section-head"><h2>Individual awards, season by season.</h2></div>
      <HonoursGrid />
      <details className="how-counted"><summary>Full timeline</summary><HonoursTimeline /></details>
    </div>
  );
}
