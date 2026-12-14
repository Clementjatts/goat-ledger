import type { Metadata } from "next";
import { AgeChart } from "@/components/AgeChart";
import { ChartFigures } from "@/components/ChartFigures";
import { Portrait } from "@/components/Portrait";
import anatomy from "@/data/generated/anatomy.json";
import { BodyDonut, CategoryBars, InternationalBars, YearChart } from "@/components/Dashboards";
import { PartnerStars } from "@/components/V6Features";
import { summary, PLAYER_META, PLAYER_ORDER } from "@/lib/data";
import { ShareControl } from "@/components/ShareControl";
import { ViewControls } from "@/components/ViewControls";
import { withCard } from "@/lib/share-meta";
import { OG_DEFAULTS, SITE_URL } from "@/lib/site";

export const metadata: Metadata = withCard({
  title: "Charts",
  description: "Goals by year, team, type and competition, plus the international tournament split.",
  alternates: { canonical: "/charts/" },
  openGraph: { ...OG_DEFAULTS, url: `${SITE_URL}/charts/` },
}, "charts", "Goals in 2026. Ronaldo and Messi. The GOAT Ledger.");

export default function Page() {
  return (
    <div className="frame page">
      <ViewControls />
      <p className="kicker">Charts</p>
      <div className="section-head">
        <h2>The same cuts, both players.</h2>
        <div className="section-tools">
          <ShareControl cardId="charts" pathname="/charts" />
          <div className="medal-pair">
            <Portrait player="ronaldo" size={72} />
            <Portrait player="messi" size={72} />
          </div>
        </div>
      </div>
      <div className="dash-grid">
        <YearChart />
        <CategoryBars />
        <article className="dash-card donut-pair">
          <h3>Body part</h3>
          <div className="vs-donuts">
            <BodyDonut player="ronaldo" />
            <span>VS</span>
            <BodyDonut player="messi" />
          </div>
          <table className="ledger-table loose">
            <thead><tr><th>Part</th><th>Ronaldo</th><th>Messi</th></tr></thead>
            <tbody>
              {(["left", "right", "header", "other", "not_named"] as const).map((key) => (
                <tr key={key}><td>{key.replace("_", " ")}</td><td>{anatomy.players.ronaldo.body[key]}</td><td>{anatomy.players.messi.body[key]}</td></tr>
              ))}
            </tbody>
          </table>
        </article>
        <InternationalBars />
      </div>
      <AgeChart />
      <ChartFigures />
      <h2 className="ledger-title" style={{ fontSize: "2rem", marginTop: 40 }} id="partners">Partners</h2>
      <p className="lede">Top-level only. Providers are the teammates named on the goal. Scorers are the teammates named in the match report for an assist.</p>
      <div className="columns">
        {PLAYER_ORDER.map((player) => {
          const tone = player === "ronaldo" ? "name-ronaldo" : "name-messi";
          const pack = summary.partners[player];
          return (
            <section key={player}>
              <h3 className={tone}>{PLAYER_META[player].name}</h3>
              <PartnerStars player={player} />
              <h4 className="label">Set up his goals</h4>
              <table className="ledger-table loose">
                <thead><tr><th>Player</th><th>Goals</th></tr></thead>
                <tbody>
                  {pack.top_providers.slice(0, 5).map((row) => (
                    <tr key={row.name}><td>{row.name}</td><td>{row.count}</td></tr>
                  ))}
                </tbody>
              </table>
              <h4 className="label" style={{ marginTop: 18 }}>Scored his assists</h4>
              <table className="ledger-table loose">
                <thead><tr><th>Player</th><th>Goals</th></tr></thead>
                <tbody>
                  {pack.top_scorers.slice(0, 5).map((row) => (
                    <tr key={row.name}><td>{row.name}</td><td>{row.count}</td></tr>
                  ))}
                </tbody>
              </table>
            </section>
          );
        })}
      </div>
    </div>
  );
}
