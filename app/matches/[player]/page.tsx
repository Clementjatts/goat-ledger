import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MatchExplorer, type MatchRow } from "@/components/MatchExplorer";
import { isPlayer, PLAYER_META, PLAYER_ORDER } from "@/lib/data";
import { int } from "@/lib/format";
import { loadMatchPages } from "@/lib/match-pages";
import { seasonLabel, seasonStart } from "@/lib/periods";
import { OG_DEFAULTS, path, SITE_URL } from "@/lib/site";

type Props = { params: Promise<{ player: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return [{ player: "ronaldo" }, { player: "messi" }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { player } = await params;
  if (!isPlayer(player)) return {};
  const title = `${PLAYER_META[player].name} matches`;
  const description = `Every senior match ${PLAYER_META[player].name} has played, with or without a goal: score, minutes, goals and assists.`;
  return {
    title,
    description,
    alternates: { canonical: `/matches/${player}/` },
    openGraph: { ...OG_DEFAULTS, url: `${SITE_URL}/matches/${player}/`, title, description },
  };
}

export default async function Page({ params }: Props) {
  const { player } = await params;
  if (!isPlayer(player)) notFound();
  const pages = loadMatchPages()[player];
  const rows: MatchRow[] = pages.map(({ slug, log }) => [
    slug, log.date, log.opponent ?? "Opponent not recorded", log.competition, seasonLabel(seasonStart(log)), log.team,
    log.goals_for == null || log.goals_against == null ? "" : `${log.goals_for}–${log.goals_against}`, log.goals, log.assists,
  ]);
  return (
    <div className="frame page period-page">
      <p className="kicker">Matches</p>
      <div className="section-head"><h1>{PLAYER_META[player].possessive} matches.</h1></div>
      <p className="lede">All {int(pages.length)} senior matches, with or without a goal. His team’s score comes first.</p>
      <nav className="bucket-tabs" aria-label="Player">
        {PLAYER_ORDER.map((other) => (
          <Link key={other} href={path(`/matches/${other}`)} aria-current={other === player ? "page" : undefined}>{PLAYER_META[other].short}</Link>
        ))}
      </nav>
      <MatchExplorer key={player} rows={rows} player={player} />
    </div>
  );
}
