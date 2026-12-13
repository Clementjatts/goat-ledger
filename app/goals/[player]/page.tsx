import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { GoalLedger } from "@/components/GoalLedger";
import { ShareControl } from "@/components/ShareControl";
import { isPlayer, PLAYER_META, type PlayerId } from "@/lib/data";
import { withCard } from "@/lib/share-meta";
import { OG_DEFAULTS, SITE_URL } from "@/lib/site";

export function generateStaticParams() {
  return [{ player: "ronaldo" }, { player: "messi" }];
}

export async function generateMetadata({ params }: { params: Promise<{ player: string }> }): Promise<Metadata> {
  const { player } = await params;
  if (!isPlayer(player)) return {};
  const name = PLAYER_META[player].name;
  return withCard({
    title: `${name} goals`,
    description: `Every sourced goal for ${name}, with date, opponent, type and a link to the matched video where one is verified.`,
    alternates: { canonical: `/goals/${player}/` },
    openGraph: { ...OG_DEFAULTS, url: `${SITE_URL}/goals/${player}/` },
  }, "goals", "Top-level career goals. Ronaldo and Messi. The GOAT Ledger.");
}

export default async function Page({ params }: { params: Promise<{ player: string }> }) {
  const { player } = await params;
  if (!isPlayer(player)) notFound();
  return (
    <>
      <div className="frame share-anchor"><ShareControl cardId="goals" pathname={`/goals/${player}`} /></div>
      <Suspense fallback={<p className="frame loading">Opening the ledger…</p>}>
        <GoalLedger player={player as PlayerId} />
      </Suspense>
    </>
  );
}
