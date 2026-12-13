import type { Metadata } from "next";
import { HatTrickRedirect } from "@/components/HatTrickRedirect";
import { withCard } from "@/lib/share-meta";
import { OG_DEFAULTS, SITE_URL } from "@/lib/site";

export const metadata: Metadata = withCard({
  title: "Hat-tricks",
  description: "Hat-tricks, exactly three goals in a match, on the multi-goal games page.",
  alternates: { canonical: `${SITE_URL}/multi-goal-games/#hat-tricks` },
  openGraph: { ...OG_DEFAULTS, url: `${SITE_URL}/multi-goal-games/#hat-tricks` },
}, "hat-tricks", "Hat-tricks, exactly three in a match. Ronaldo and Messi. The GOAT Ledger.");

export default function Page() {
  return <HatTrickRedirect />;
}
