import type { Metadata } from "next";
import { BingoBoard } from "@/components/BingoBoard";
import { DuelTable } from "@/components/DuelTable";
import { MethodNote } from "@/components/MethodNote";
import { bingoSide, MONTH_DAYS, REGULAR_MINUTES } from "@/lib/bingo";
import { loadGoalRows } from "@/lib/goal-rows";
import { OG_DEFAULTS, SITE_URL } from "@/lib/site";

const description = "Every minute from 1 to 90 and every date of the year, marked off when Messi or Ronaldo scored on it. See which are still missing.";

export const metadata: Metadata = {
  title: "Goal bingo: every minute and every date",
  description,
  alternates: { canonical: "/bingo/" },
  openGraph: { ...OG_DEFAULTS, url: `${SITE_URL}/bingo/`, description },
};

export default function Page() {
  const rows = loadGoalRows();
  const sides = { ronaldo: bingoSide("ronaldo", rows.ronaldo), messi: bingoSide("messi", rows.messi) };
  const hit = (keys: string[], map: Record<string, unknown>) => keys.filter((key) => map[key]).length;
  const dates = MONTH_DAYS.flat();
  const line = (label: string, pick: (side: typeof sides.messi) => number) => ({ label, ronaldo: pick(sides.ronaldo), messi: pick(sides.messi) });
  return (
    <div className="frame page period-page">
      <p className="kicker">Goals</p>
      <div className="section-head"><h1>Goal bingo.</h1></div>
      <p className="lede">Has he scored in every minute of a match, and on every day of the year? Brighter squares hold more goals.</p>
      <DuelTable
        caption="Minutes and dates covered"
        lines={[
          line("Minutes covered, of 90", (side) => hit(REGULAR_MINUTES, side.minutes)),
          line("Dates covered, of 366", (side) => hit(dates, side.days)),
        ]}
      />
      <BingoBoard sides={sides} />
      <MethodNote>Senior goals only. The 90 squares are the minutes of normal time. A goal in added time goes in the 45+ or 90+ square, never in 45 or 90, and extra time has its own squares. Sources can differ by a minute on when a goal went in. Minutes and dates here are Transfermarkt’s. The dates include 29 February.</MethodNote>
    </div>
  );
}
