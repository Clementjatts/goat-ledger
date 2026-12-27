import type { Metadata } from "next";
import Link from "next/link";
import { DetailCredit } from "@/components/DetailCredit";
import { PLAYER_META, PLAYER_ORDER } from "@/lib/data";
import { int, pluralise } from "@/lib/format";
import { BUCKET_KINDS, BUCKET_NAME, loadBuckets } from "@/lib/goal-details";
import { OG_DEFAULTS, path, SITE_URL } from "@/lib/site";

const description = "Messi and Ronaldo goals by goalkeeper, stadium, city, country, manager and shirt number, with every goal listed.";

export const metadata: Metadata = {
  title: "Goals by goalkeeper, stadium and manager",
  description,
  alternates: { canonical: "/goals-by/" },
  openGraph: { ...OG_DEFAULTS, url: `${SITE_URL}/goals-by/`, description },
};

export default function Page() {
  const buckets = loadBuckets();
  return (
    <div className="frame page period-page">
      <p className="kicker">Goals</p>
      <div className="section-head"><h1>Goals by.</h1></div>
      <p className="lede">Who was in goal, where it happened, who was in charge and which shirt he wore.</p>
      <div className="bucket-cards">
        {BUCKET_KINDS.map((kind) => (
          <Link key={kind} href={path(`/goals-by/${kind}`)} className="bucket-card">
            <h2>{BUCKET_NAME[kind]}</h2>
            <small>{pluralise(buckets[kind].length, kind === "shirt" ? "number" : kind)}</small>
            <ul>
              {PLAYER_ORDER.map((player) => {
                const top = buckets[kind].reduce((best, row) => (row.goals[player].length > best.goals[player].length ? row : best));
                return (
                  <li key={player}>
                    <span><small className={`name-${player}`}>{PLAYER_META[player].short}’s most</small>{kind === "shirt" ? `Number ${top.name}` : top.name}</span>
                    <b className={`name-${player}`}>{int(top.goals[player].length)}</b>
                  </li>
                );
              })}
            </ul>
          </Link>
        ))}
      </div>
      <DetailCredit />
    </div>
  );
}
