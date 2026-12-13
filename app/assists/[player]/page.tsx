import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AssistLedger } from "@/components/AssistLedger";
import { isPlayer, PLAYER_META, type PlayerId } from "@/lib/data";
import { OG_DEFAULTS, SITE_URL } from "@/lib/site";

export function generateStaticParams() {
  return [{ player: "ronaldo" }, { player: "messi" }];
}

export async function generateMetadata({ params }: { params: Promise<{ player: string }> }): Promise<Metadata> {
  const { player } = await params;
  if (!isPlayer(player)) return {};
  const name = PLAYER_META[player].name;
  return {
    title: `${name} assists`,
    description: `Assist log for ${name}. The scorer is shown when the Transfermarkt match report names him.`,
    alternates: { canonical: `/assists/${player}/` },
    openGraph: { ...OG_DEFAULTS, url: `${SITE_URL}/assists/${player}/` },
  };
}

export default async function Page({ params }: { params: Promise<{ player: string }> }) {
  const { player } = await params;
  if (!isPlayer(player)) notFound();
  return (
    <Suspense fallback={<p className="frame loading">Opening the ledger…</p>}>
      <AssistLedger player={player as PlayerId} />
    </Suspense>
  );
}
