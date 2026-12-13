import type { Metadata } from "next";
import { HatTrickRedirect } from "@/components/HatTrickRedirect";
import { OG_DEFAULTS, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Hat-tricks",
  description: "Hat-tricks, exactly three goals in a match, on the multi-goal games page.",
  alternates: { canonical: `${SITE_URL}/multi-goal-games/#hat-tricks` },
  openGraph: { ...OG_DEFAULTS, url: `${SITE_URL}/multi-goal-games/#hat-tricks` },
};

export default function Page() {
  return <HatTrickRedirect />;
}
