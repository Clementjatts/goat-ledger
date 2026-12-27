import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { MethodNote } from "@/components/MethodNote";
import { PLAYER_META } from "@/lib/data";
import { int, longDate, pluralise } from "@/lib/format";
import { bucketNamed, bucketPath, type BucketKind } from "@/lib/goal-details";
import { findMatchPage, loadMatchPages, matchResult, matchStage, scoreSides, scoreText, type MatchPage } from "@/lib/match-pages";
import { getOpponentCatalog } from "@/lib/opponent-catalog";
import { normaliseOpponent, opponentSlug } from "@/lib/opponents.mjs";
import { periodPath, seasonLabel, seasonStart } from "@/lib/periods";
import { OG_DEFAULTS, path, SITE_URL } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  const pages = loadMatchPages();
  return [...pages.ronaldo, ...pages.messi].map(({ slug }) => ({ slug }));
}

/** "2 goals and 1 assist", "1 goal" or "no goal or assist". */
function output(page: MatchPage): string {
  const parts = [page.log.goals ? pluralise(page.log.goals, "goal") : "", page.log.assists ? pluralise(page.log.assists, "assist") : ""].filter(Boolean);
  return parts.join(" and ") || "no goal or assist";
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = findMatchPage((await params).slug);
  if (!page) return {};
  const { short, name } = PLAYER_META[page.player];
  const title = `${short} v ${page.log.opponent}, ${longDate(page.log.date)}`;
  const minutes = page.log.minutes == null ? "" : ` in ${pluralise(page.log.minutes, "minute")}`;
  const description = `${name}: ${output(page)}${minutes}. ${scoreText(page.log)}, ${page.log.competition}.`;
  const url = `/match/${page.slug}/`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { ...OG_DEFAULTS, url: `${SITE_URL}${url}`, title, description },
    twitter: { card: "summary_large_image", title, description, images: OG_DEFAULTS.images },
  };
}

const VENUE = { H: "Home", A: "Away", N: "Neutral ground" };
const OUTCOME = { saved: "saved", "off-target": "off target", woodwork: "hit the woodwork", passed: "rolled to a teammate" };
const KICK = { scored: "scored", missed: "missed", scheduled: "did not take a kick", subbed: "had been taken off" };
const at = (minute: string | null) => (minute ? `, ${minute}` : "");

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return <div><dt className="label">{label}</dt><dd>{children}</dd></div>;
}

function Bucketed({ kind, name, city = null, text }: { kind: BucketKind; name: string | null; city?: string | null; text?: string }) {
  if (!name) return <>Not recorded</>;
  const bucket = bucketNamed(kind, name, city);
  return bucket ? <Link href={path(bucketPath(bucket))}>{text ?? name}</Link> : <>{text ?? name}</>;
}

export default async function Page({ params }: Props) {
  const page = findMatchPage((await params).slug);
  if (!page) notFound();
  const { log, place, player } = page;
  const meta = PLAYER_META[player];
  const [first, second] = scoreSides(log);
  const result = matchResult(log);
  const stage = matchStage(log, place);
  const season = seasonStart(log);
  const oppSlug = opponentSlug(normaliseOpponent(log.opponent ?? ""));
  const hasOpponent = getOpponentCatalog().opponents.some((row) => row.slug === oppSlug);
  const cards = [
    log.yellow !== null ? `Yellow${at(log.yellow)}` : "",
    log.second_yellow !== null ? `Second yellow${at(log.second_yellow)}` : "",
    log.red !== null ? `Red${at(log.red)}` : "",
  ].filter(Boolean);
  const step = (to: MatchPage["prev"], word: string, className: string) =>
    (to ? <Link href={path(`/match/${to.slug}`)} className={`goal-step ${className}`}><span className="label">{word}</span><b>{to.opponent}</b></Link>
      : <span className="goal-step is-empty"><span className="label">{className === "is-prev" ? "First match" : "Latest match"}</span></span>);

  return (
    <div className={`frame page goal-page match-page tone-${player}`}>
      <nav className="goal-crumbs" aria-label="Breadcrumb">
        <Link href={path(`/matches/${player}`)}>{meta.possessive} matches</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">Match {int(page.n)}</span>
      </nav>

      <header className="match-head">
        <p className="kicker">{longDate(log.date)} · {log.competition}{stage ? ` · ${stage}` : ""}</p>
        <h1><span className={`name-${player}`}>{meta.short}</span> v {log.opponent ?? "opponent not recorded"}</h1>
        <div className="match-board panel">
          {[first, second].map((side, index) => (
            <div key={side.name} className={`match-board-side${side.his ? " is-own" : ""}${index ? " is-second" : ""}`}>
              <span>{side.name}</span>
              <b>{side.goals ?? "–"}{side.kicks != null ? <small> ({side.kicks})</small> : null}</b>
            </div>
          ))}
          <p>
            {result ?? "Result not recorded"}
            {log.shootout ? (log.kicks_for == null || log.kicks_against == null ? ", decided by a shoot-out. The score includes the kicks" : `, then ${log.kicks_for > log.kicks_against ? "won" : "lost"} the shoot-out ${log.kicks_for}–${log.kicks_against}`)
              : log.extra_time ? " after extra time" : ""}
          </p>
        </div>
      </header>

      <div className="match-figures">
        <p><b>{int(log.goals)}</b>{log.goals === 1 ? "goal" : "goals"}</p>
        <p><b>{int(log.assists)}</b>{log.assists === 1 ? "assist" : "assists"}</p>
        <p><b>{log.minutes == null ? "—" : int(log.minutes)}</b>minutes</p>
      </div>

      <div className="goal-grid match-grid">
        <section className="dash-card goal-facts" aria-labelledby="his-match">
          <h2 id="his-match" className="label">His match</h2>
          {page.goals.length ? (
            <ol className="goal-links">
              {page.goals.map((goal) => (
                <li key={goal.slug}>
                  <Link href={path(`/goal/${goal.slug}`)}>
                    <span className="period-goal-n">{int(goal.career)}</span>
                    <span className="period-goal-main">
                      <b>{goal.type_simple === "penalty" ? "Penalty" : goal.type && goal.type !== "Not reported" ? goal.type : "Goal"}</b>
                      {goal.assist_status === "named" && goal.assisted_by ? <small>Set up by {goal.assisted_by}</small> : null}
                    </span>
                    <span className="period-goal-min">{goal.minute ?? "—"}</span>
                  </Link>
                </li>
              ))}
            </ol>
          ) : <p className="stat-note">He did not score.</p>}
          <dl>
            <Fact label="Played">{log.started ? "Started" : "Came off the bench"}{log.captain ? ", captain" : ""}</Fact>
            {page.assists.length ? <Fact label={page.assists.length === 1 ? "Assisted" : "Assists for"}>{page.assists.map((assist) => assist.scorer ?? "Scorer not named").join(", ")}</Fact> : null}
            {page.misses.length || log.pens_taken > log.pens_scored ? (
              <Fact label="Penalty missed">{page.misses.length ? page.misses.map((miss) => `${OUTCOME[miss.outcome]}${at(miss.minute)}`).join("; ").replace(/^./, (letter) => letter.toUpperCase()) : pluralise(log.pens_taken - log.pens_scored, "miss")}</Fact>
            ) : null}
            {page.shootout ? <Fact label="Shoot-out">He {KICK[page.shootout.kick]}</Fact> : null}
            <Fact label="Cards">{cards.length ? cards.join("; ") : "None"}</Fact>
            <Fact label="Shirt"><Bucketed kind="shirt" name={place?.shirt ?? null} text={`No. ${place?.shirt}`} /></Fact>
            {page.video ? <Fact label="Video"><a className="watch" href={page.video.url} target="_blank" rel="noopener noreferrer">Watch {page.video.label ? page.video.label.toLowerCase() : "the video"} ▸</a></Fact> : null}
          </dl>
        </section>
        <section className="dash-card goal-facts" aria-labelledby="the-match">
          <h2 id="the-match" className="label">The match</h2>
          <dl>
            <Fact label="Team">{log.team}</Fact>
            <Fact label="Opponent">{hasOpponent ? <Link href={path(`/opponents/${oppSlug}`)}>{log.opponent}</Link> : log.opponent ?? "Not recorded"}</Fact>
            <Fact label="Manager"><Bucketed kind="manager" name={place?.manager ?? null} /></Fact>
            <Fact label="Listed as">{log.venue ? VENUE[log.venue] : "Not recorded"}</Fact>
            <Fact label="Stadium"><Bucketed kind="stadium" name={place?.stadium ?? null} city={place?.city ?? null} /></Fact>
            <Fact label="City"><Bucketed kind="city" name={place?.city ?? null} /></Fact>
            <Fact label="Season"><Link href={path(periodPath({ kind: "season", slug: seasonLabel(season).replace("/", "-") }))}>{seasonLabel(season)}</Link></Fact>
            <Fact label="Career after it">{pluralise(page.n, "match")}, {pluralise(page.goalsAfter, "goal")}, {pluralise(page.assistsAfter, "assist")}</Fact>
          </dl>
        </section>
      </div>
      {page.rival ? <p className="match-more"><Link href={path(`/match/${page.rival}`)}>{PLAYER_META[player === "ronaldo" ? "messi" : "ronaldo"].possessive} side of this match</Link></p> : null}

      <nav className="goal-pager" aria-label="Previous and next match">
        {step(page.prev, "Previous match", "is-prev")}
        <Link href={path(`/matches/${player}`)} className="goal-step is-ledger"><span className="label">All his matches</span></Link>
        {step(page.next, "Next match", "is-next")}
      </nav>

      <p className="stat-note distance-credit">Stadium, city, manager, shirt number and cup round: <a href="https://www.messivsronaldo.app/">messivsronaldo.app</a>.</p>
      <MethodNote>Senior matches he played in. Score, minutes, goals, assists and cards are Transfermarkt’s. A few results were later changed by a ruling, and then the score is the awarded one. Finals at neutral grounds often carry a nominal home side. A shoot-out is shown apart from the score, and its kicks are not goals.</MethodNote>
    </div>
  );
}
