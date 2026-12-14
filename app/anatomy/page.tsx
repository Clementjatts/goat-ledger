import type { Metadata } from "next";
import { AnatomyView } from "@/components/AnatomyView";
import { BodyDonut, CategoryBars, FinishDonut } from "@/components/Dashboards";
import { ShareControl } from "@/components/ShareControl";
import { ViewControls } from "@/components/ViewControls";
import { MinuteClock } from "@/components/V6Features";
import { withCard } from "@/lib/share-meta";
import { OG_DEFAULTS, SITE_URL } from "@/lib/site";

export const metadata: Metadata = withCard({
  title: "Goal anatomy",
  description: "How the top-level goals were scored, and which parts of that record are missing.",
  alternates: { canonical: "/anatomy/" },
  openGraph: { ...OG_DEFAULTS, url: `${SITE_URL}/anatomy/` },
}, "anatomy", "Non-penalty goals. Ronaldo and Messi. The GOAT Ledger.");

export default function Page() {
  return (
    <div className="frame page">
      <ViewControls />
      <p className="kicker">The ledger</p>
      <div className="section-head">
        <h2>How the goals were scored.</h2>
        <ShareControl cardId="anatomy" pathname="/anatomy" />
      </div>
      <div className="dash-grid">
        <article className="dash-card"><h3>Ronaldo finish</h3><FinishDonut player="ronaldo" /><BodyDonut player="ronaldo" /></article>
        <article className="dash-card"><h3>Messi finish</h3><FinishDonut player="messi" /><BodyDonut player="messi" /></article>
        <div className="span-2"><CategoryBars /></div>
        <article className="dash-card"><h3>Ronaldo · minute of the match</h3><MinuteClock player="ronaldo" /></article>
        <article className="dash-card"><h3>Messi · minute of the match</h3><MinuteClock player="messi" /></article>
      </div>
      <AnatomyView />
    </div>
  );
}
