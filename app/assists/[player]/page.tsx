import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AssistLedger } from "@/components/AssistLedger";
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
    title: `${name} assists`,
    description: `Assist log for ${name}. The scorer is shown when the Transfermarkt match report names him.`,
    alternates: { canonical: `/assists/${player}/` },
    openGraph: { ...OG_DEFAULTS, url: `${SITE_URL}/assists/${player}/` },
  }, "assists", "Top-level assists. Ronaldo and Messi. The GOAT Ledger.");
}

export default async function Page({ params }: { params: Promise<{ player: string }> }) {
  const { player } = await params;
  if (!isPlayer(player)) notFound();
  return (
    <>
      <div className="frame share-anchor"><ShareControl cardId="assists" pathname={`/assists/${player}`} /></div>
      <Suspense fallback={<p className="frame loading">Opening the ledger…</p>}>
        <AssistLedger player={player as PlayerId} />
      </Suspense>
    </>
  );
}
