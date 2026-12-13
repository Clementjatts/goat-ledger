import type { Metadata } from "next";
import { AnatomyView } from "@/components/AnatomyView";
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
      <div className="columns">
        <MinuteClock player="ronaldo" />
        <MinuteClock player="messi" />
      </div>
      <AnatomyView />
    </div>
  );
}
