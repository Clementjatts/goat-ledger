import type { Metadata } from "next";
import { AnatomyView } from "@/components/AnatomyView";
import { BodyDonut, CategoryBars, FinishDonut } from "@/components/Dashboards";
import { MinuteClock } from "@/components/V6Features";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Goal anatomy",
  description: "How the top-level goals were scored, and which parts of that record are missing.",
  alternates: { canonical: "/anatomy/" },
  openGraph: { url: `${SITE_URL}/anatomy/` },
};

export default function Page() {
  return (
    <div className="frame page">
      <p className="kicker">The ledger</p>
      <div className="section-head"><h2>How the goals were scored.</h2></div>
      <div className="dash-grid">
        <article className="dash-card"><h3>Ronaldo finish</h3><FinishDonut player="ronaldo" /><BodyDonut player="ronaldo" /></article>
        <article className="dash-card"><h3>Messi finish</h3><FinishDonut player="messi" /><BodyDonut player="messi" /></article>
        <CategoryBars />
        <article className="dash-card"><h3>Minute of the match</h3><MinuteClock player="ronaldo" /><MinuteClock player="messi" /></article>
      </div>
      <AnatomyView />
    </div>
  );
}
