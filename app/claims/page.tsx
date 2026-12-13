import type { Metadata } from "next";
import Link from "next/link";
import { claims, summary } from "@/lib/data";
import { int } from "@/lib/format";
import { OG_DEFAULTS, path, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Claims vs Facts",
  description: "Common claims about both players, checked against this ledger and labelled true, false, partly true, or dependent on the definition.",
  alternates: { canonical: "/claims/" },
  openGraph: { ...OG_DEFAULTS, url: `${SITE_URL}/claims/` },
};

const VERDICT: Record<string, string> = {
  true: "True",
  false: "False",
  "partly true": "Partly true",
  "depends on definition": "Depends",
};

export default function Page() {
  const r = summary.players.ronaldo;
  const m = summary.players.messi;
  return (
    <div className="frame page">
      <p className="kicker">Claims vs facts</p>
      <div className="section-head"><h2>The claim, then the count.</h2></div>
      {claims.map((claim) => (
        <article className="panel dash-card claim-card" key={claim.id} id={claim.id}>
          <div className="label">Claims vs facts</div>
          <blockquote>“{claim.statement}”</blockquote>
          {claim.id === "penalties" ? <PenaltyBars /> : null}
          <div className="pair">
            <Verdict name="Ronaldo" tone="name-ronaldo" verdict={claim.verdict_ronaldo} />
            <Verdict name="Messi" tone="name-messi" verdict={claim.verdict_messi} />
          </div>
          <div className="prose" style={{ marginTop: 18 }}><p>{claim.body}</p></div>
          <p>
            {claim.links.map((link) => (
              <Link key={link.href} className="watch" href={path(link.href)} style={{ marginRight: 16 }}>{link.label} ▸</Link>
            ))}
          </p>
        </article>
      ))}
      <p className="stat-note">
        Penalty shares use the top-level log: Ronaldo {int(r.goals_penalty)} of {int(r.goals_top_level)}, Messi {int(m.goals_penalty)} of {int(m.goals_top_level)}.
      </p>
    </div>
  );
}

function Verdict({ name, tone, verdict }: { name: string; tone: string; verdict: string }) {
  return (
    <div>
      <div className={`label ${tone}`}>{name}</div>
      <div className="seal" style={{ marginTop: 8 }}>
        <span>Verdict</span>
        <strong className={`verdict verdict-${verdict.replace(/\s+/g, "-")}`}>{VERDICT[verdict] || verdict}</strong>
      </div>
    </div>
  );
}

function PenaltyBars() {
  const rows = [summary.players.ronaldo, summary.players.messi];
  const names = ["Ronaldo", "Messi"];
  return (
    <div className="pair" style={{ marginBottom: 18 }}>
      {rows.map((row, index) => {
        const other = row.goals_top_level - row.goals_penalty;
        const share = row.goals_penalty / row.goals_top_level;
        return (
          <div key={names[index]}>
            <div className="label">Non-penalty goals · {names[index]}</div>
            <div className="meter" aria-hidden="true"><i style={{ width: `${(1 - share) * 100}%` }} /></div>
            <div className="display" style={{ fontSize: "2.4rem" }}>{int(other)} <span className="label">({Math.round((1 - share) * 100)}%)</span></div>
            <div className="label" style={{ marginTop: 8 }}>Penalty goals {int(row.goals_penalty)} ({Math.round(share * 100)}%)</div>
            <div className="meter" aria-hidden="true"><i style={{ width: `${share * 100}%`, background: index === 0 ? "#F6AE00" : "#00D8F6" }} /></div>
          </div>
        );
      })}
    </div>
  );
}
