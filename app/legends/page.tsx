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

function portrait(id: string): string | null {
  const file = `/players/${id}-cutout-glow.webp`;
  return existsSync(join(process.cwd(), "public", file)) ? file : null;
}

function card(legend: Legend): LegendCard {
  const { id, name, short, country, era, stats, notes } = legend;
  return { id, name, short, country, era, stats, notes, portrait: portrait(id) };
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
