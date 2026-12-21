import { existsSync } from "node:fs";
import { join } from "node:path";
import type { Metadata } from "next";
import { LegendsCompare, type LegendCard } from "@/components/LegendsCompare";
import { longDate } from "@/lib/format";
import { LEGENDS, LEGENDS_CHECKED_ON, type Legend } from "@/lib/legends";
import { ledgerLegends } from "@/lib/legends-ledger";
import { OG_DEFAULTS, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Legends",
  description: "Put up to three all-time greats side by side: Messi, Ronaldo, Pelé, Maradona, Cruyff and more, on stats built to compare eras.",
  alternates: { canonical: "/legends/" },
  openGraph: { ...OG_DEFAULTS, url: `${SITE_URL}/legends/` },
};

function portrait(id: string): { src: string; width: number; height: number } | null {
  // Messi and Ronaldo keep the 3:4 glowing cut-outs. The other legends use the
  // square card portraits, the same size as ronaldo-card-800.webp.
  if (id === "ronaldo" || id === "messi") {
    const file = `/players/${id}-cutout-glow.webp`;
    return existsSync(join(process.cwd(), "public", file)) ? { src: file, width: 1200, height: 1600 } : null;
  }
  const cardFile = `/players/${id}-card-800.webp`;
  if (existsSync(join(process.cwd(), "public", cardFile))) return { src: cardFile, width: 800, height: 800 };
  const cutout = `/players/${id}-cutout-glow.webp`;
  if (existsSync(join(process.cwd(), "public", cutout))) return { src: cutout, width: 1024, height: 1024 };
  return null;
}

function card(legend: Legend): LegendCard {
  const { id, name, short, country, era, stats, notes } = legend;
  const art = portrait(id);
  return {
    id, name, short, country, era, stats, notes,
    portrait: art?.src ?? null,
    portraitWidth: art?.width ?? 240,
    portraitHeight: art?.height ?? 320,
  };
}

export default function Page() {
  const legends = [...ledgerLegends(), ...LEGENDS].map(card);
  return (
    <div className="frame page">
      <p className="kicker">Legends</p>
      <div className="section-head">
        <h2>The greats, side by side.</h2>
      </div>
      <p className="lede">
        Messi and Ronaldo against the players who held the title before them. Every figure counts official matches only.
        Where an era kept no record, the cell says so instead of showing a zero. Tap a portrait for the player&apos;s profile.
      </p>
      <LegendsCompare legends={legends} />
      <p className="stat-note legend-sources">
        Messi and Ronaldo come from this ledger&apos;s match logs. The other legends come from the career statistics on each
        player&apos;s Wikipedia page, which cite RSSSF and national federation records, and from FIFA&apos;s World Cup records.
        A starred figure is incomplete or disputed. Checked {longDate(LEGENDS_CHECKED_ON)}.
      </p>
    </div>
  );
}
