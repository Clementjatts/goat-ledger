import type { Metadata } from "next";
import { TrophyRoom } from "@/components/Dashboards";
import { ShareControl } from "@/components/ShareControl";
import { honours, PLAYER_META, PLAYER_ORDER } from "@/lib/data";
import { withCard } from "@/lib/share-meta";
import { OG_DEFAULTS, SITE_URL } from "@/lib/site";

export const metadata: Metadata = withCard({
  title: "Trophies",
  description: "Team titles and individual awards from the Wikipedia honours sections, with the wording left intact.",
  alternates: { canonical: "/trophies/" },
  openGraph: { ...OG_DEFAULTS, url: `${SITE_URL}/trophies/` },
}, "trophies", "Senior team trophies. Ronaldo and Messi. The GOAT Ledger.");

export default function Page() {
  return (
    <div className="frame page">
      <p className="kicker">Honours</p>
      <div className="section-head">
        <h2>Trophies</h2>
        <ShareControl cardId="trophies" pathname="/trophies" />
      </div>
      <p className="lede">{honours.note} The badge counts every year written on a senior team honour. Youth sides stay in the season list.</p>
      <TrophyRoom />
      <details className="full-honours">
        <summary>Every listed honour</summary>
      <div className="columns" style={{ marginTop: 28 }}>
        {PLAYER_ORDER.map((player) => (
          <section key={player}>
            <h2 className="ledger-title" style={{ fontSize: "2.4rem" }}>{PLAYER_META[player].name}</h2>
            {honours.players[player].groups.map((group) => (
              <div className="honour-group" key={`${group.kind}-${group.team}`}>
                <h3>{group.team}</h3>
                <ul>
                  {group.items.map((item) => (
                    <li key={`${group.team}-${item.competition}`}>
                      <strong style={{ color: "var(--ivory)", fontWeight: 500 }}>{item.competition}</strong>
                      {item.detail ? <span style={{ color: "var(--ivory-dim)" }}> · {item.detail}</span> : null}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            <p><a className="watch" href={honours.players[player].source_url}>Wikipedia honours ▸</a></p>
          </section>
        ))}
      </div>
      </details>
    </div>
  );
}
