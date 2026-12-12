import type { Metadata } from "next";
import { CompareBuilder } from "@/components/CompareBuilder";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Comparison",
  description: "Filter both careers the same way and read the result side by side.",
  alternates: { canonical: "/compare/" },
  openGraph: { url: `${SITE_URL}/compare/` },
};

export default function Page() {
  return (
    <div className="frame page">
      <p className="kicker">Compare</p>
      <div className="section-head"><h2>The same cut, both players.</h2></div>
      <CompareBuilder />
    </div>
  );
}
