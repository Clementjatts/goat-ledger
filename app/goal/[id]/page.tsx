import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DetailCredit } from "@/components/DetailCredit";
import { DistanceCredit } from "@/components/DistanceCredit";
import { TeamChip } from "@/components/TeamChip";
import { PLAYER_META } from "@/lib/data";
import { int, longDate, metres, pluralise, prettyDate } from "@/lib/format";
import { findGoalPage, isMilestone, loadGoalPages, PLAYERS, scoreLine, type GoalPage } from "@/lib/goal-pages";
import { GAME_STATE_HINT, ordinal } from "@/lib/goal-stats";
import { bucketPath, bucketsForGoal, type BucketKind } from "@/lib/goal-details";
import { goalImagePath, GOAL_CARD_HEIGHT, GOAL_CARD_WIDTH } from "@/lib/goal-card-svg";
import { findMatchPage, matchSlug } from "@/lib/match-pages";
import { getOpponentCatalog } from "@/lib/opponent-catalog";
import { normaliseOpponent, opponentSlug } from "@/lib/opponents.mjs";
import { OG_DEFAULTS, path, SITE_URL } from "@/lib/site";

export const dynamicParams = false;

export function generateStaticParams() {
  const pages = loadGoalPages();
  return PLAYERS.flatMap((player) => pages[player].map((page) => ({ id: page.slug })));
}

function headline(page: GoalPage): string {
  return `${PLAYER_META[page.player].short} goal ${int(page.career)} v ${page.opponent ?? "unrecorded opponent"}, ${prettyDate(page.date)}`;
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const page = findGoalPage(id);
  if (!page) return {};
  const name = PLAYER_META[page.player].name;
  const title = headline(page);
  const milestone = page.milestones.length ? ` ${page.milestones.map((tag) => tag.label).join(". ")}.` : "";
  const description = `${name}'s ${ordinal(page.career)} top-level goal: ${page.minute ?? "minute not recorded"} for ${page.team} against ${page.opponent ?? "an unrecorded opponent"} in the ${page.competition}, ${longDate(page.date)}.${milestone} ${page.stateLabel === "Unknown" ? "" : `${page.stateLabel}.`}`.trim();
  const image = { url: goalImagePath(page.slug), width: GOAL_CARD_WIDTH, height: GOAL_CARD_HEIGHT, alt: `${title}. The GOAT Ledger.` };
  const url = `${SITE_URL}/goal/${page.slug}/`;
  return {
    title,
    description,
    alternates: { canonical: `/goal/${page.slug}/` },
    openGraph: { ...OG_DEFAULTS, url, title: `${title} · The GOAT Ledger`, description, images: [image] },
    twitter: { card: "summary_large_image", title: `${title} · The GOAT Ledger`, description, images: [image.url] },
  };
}

function opponentHref(name: string | null): string | null {
  if (!name) return null;
  const slug = opponentSlug(normaliseOpponent(name));
  return getOpponentCatalog().opponents.some((row) => row.slug === slug) ? path(`/opponents/${slug}`) : null;
}

/** The goalkeeper, ground, manager or shirt, linked when it has a page. */
function Detail({ slug, kind }: { slug: string; kind: BucketKind }) {
  const bucket = bucketsForGoal(slug)?.[kind];
  if (!bucket) return <>Not recorded</>;
  const name = kind === "shirt" ? `No. ${bucket.name}` : bucket.name;
  return bucket.total > 1 ? <Link href={path(bucketPath(bucket))}>{name}</Link> : <>{name}</>;
}

/** "500th" with a smaller suffix. */
function Place({ n }: { n: number }) {
  const text = ordinal(n);
  const digits = text.replace(/\D+$/, "");
  return <b aria-label={text}>{int(Number(digits))}<small>{text.slice(digits.length)}</small></b>;
}

function Board({ label, page, which }: { label: string; page: GoalPage; which: "before" | "after" }) {
  const score = which === "before" ? page.state.beforeHomeAway : page.state.afterHomeAway;
  const [home, away] = score ? score.split("–") : ["–", "–"];
  return (
    <div className={`goal-board is-${which}`}>
      <span className="label">{label}</span>
      <div className="goal-board-row">
        <span className={page.venue === "H" ? "goal-board-team is-own" : "goal-board-team"}>{page.homeTeam ?? "Home"}</span>
        <b className="goal-board-score">{home}<i>–</i>{away}</b>
        <span className={page.venue === "A" ? "goal-board-team is-own" : "goal-board-team"}>{page.awayTeam ?? "Away"}</span>
      </div>
    </div>
  );
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const page = findGoalPage(id);
  if (!page) notFound();
  const meta = PLAYER_META[page.player];
  const milestone = isMilestone(page);
  const match = findMatchPage(matchSlug(page.player, page));
  const oppHref = opponentHref(page.opponent);
  const final = scoreLine(page, "final");
  const penalties = /pen/i.test(page.finalScore ?? "");
  const known = page.state.state !== "unknown";

  return (
    <div className={`frame page goal-page tone-${page.player}${milestone ? " is-milestone" : ""}`}>
      <nav className="goal-crumbs" aria-label="Breadcrumb">
        <Link href={path(`/goals/${page.player}`)}>{meta.possessive} goals</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">Goal {int(page.career)}</span>
      </nav>

      <section className={`goal-hero ${page.player}`} aria-labelledby="goal-title">
        <div className="goal-hero-copy">
          <p className="kicker"><span className={`name-${page.player}`}>{meta.name}</span> · {page.team}</p>
          {milestone ? (
            <ul className="goal-badges" aria-label="Milestones">
              {page.milestones.map((tag) => (
                <li key={tag.label} className={`goal-badge is-${tag.kind}`}><span aria-hidden="true">◆</span> {tag.label}</li>
              ))}
            </ul>
          ) : null}
          <h1 id="goal-title" className="goal-number">
            <span className="goal-number-label">Goal</span>
            <b className={`name-${page.player}`}>{int(page.career)}</b>
          </h1>
          <p className="goal-of">of {int(page.total)} top-level goals in the ledger</p>
          <p className="goal-match">
            <span>{page.team}</span> <i>v</i> <span>{page.opponent ?? "Opponent not recorded"}</span>
          </p>
          <p className="goal-when">{longDate(page.date)} · {page.competition}{page.round ? ` · ${page.round}` : ""}{page.disputed ? " †" : ""}</p>
        </div>
        <div className="goal-hero-art" aria-hidden="true">
          <img src={`/players/${page.player}-cutout-glow.webp`} alt="" width={480} height={640} />
        </div>
      </section>

      <section className="goal-scoreline panel" aria-label="Score before and after the goal">
        {known ? (
          <>
            <Board label="Before" page={page} which="before" />
            <div className="goal-minute">
              <b>{page.minute ?? "—"}</b>
              <span className="label">Minute</span>
            </div>
            <Board label="After" page={page} which="after" />
          </>
        ) : (
          <p className="goal-unknown">The score at the time of this goal is not usable. {page.state.reason}</p>
        )}
        <p className="goal-state">
          <span className={`goal-state-chip is-${page.state.state}`}>{page.stateLabel}</span>
          <span>{GAME_STATE_HINT[page.state.state]}, from {page.team}’s side.</span>
        </p>
      </section>

      <div className="goal-grid">
        <section className="dash-card goal-facts" aria-labelledby="goal-facts-head">
          <h2 id="goal-facts-head" className="label">The goal</h2>
          <dl>
            <div><dt className="label">Date</dt><dd>{longDate(page.date)}</dd></div>
            <div><dt className="label">Competition</dt><dd>{page.competition}{page.round ? <span className="goal-sub">{page.round}</span> : null}</dd></div>
            <div><dt className="label">Team</dt><dd><TeamChip name={page.team} tone={page.player} /></dd></div>
            <div>
              <dt className="label">Opponent</dt>
              <dd>{oppHref ? <Link href={oppHref} className="goal-link"><TeamChip name={page.opponent} tone={page.player} /></Link> : <TeamChip name={page.opponent} tone={page.player} />}</dd>
            </div>
            <div><dt className="label">Listed as</dt><dd>{page.venue === "H" ? "Home side" : page.venue === "A" ? "Away side" : "Not recorded"}</dd></div>
            <div><dt className="label">Stadium</dt><dd><Detail slug={page.slug} kind="stadium" /></dd></div>
            <div><dt className="label">City</dt><dd><Detail slug={page.slug} kind="city" /></dd></div>
            <div><dt className="label">Goalkeeper</dt><dd><Detail slug={page.slug} kind="goalkeeper" /></dd></div>
            <div><dt className="label">Manager</dt><dd><Detail slug={page.slug} kind="manager" /></dd></div>
            <div><dt className="label">Shirt</dt><dd><Detail slug={page.slug} kind="shirt" /></dd></div>
            <div><dt className="label">Minute</dt><dd>{page.minute ?? "Not recorded"}</dd></div>
            <div><dt className="label">Finish</dt><dd>{page.type ?? "Not reported by the source"}</dd></div>
            <div><dt className="label">Distance</dt><dd>{page.distance == null ? "Not recorded" : metres(page.distance)}</dd></div>
            <div><dt className="label">Assist</dt><dd>{page.assist.label}</dd></div>
            <div>
              <dt className="label">Full time</dt>
              <dd>{penalties ? `${page.homeTeam ?? "Home"} v ${page.awayTeam ?? "Away"}, decided on penalties` : final ?? "Not recorded"}</dd>
              {penalties ? <dd className="goal-sub">The source prints {page.finalScore?.replace(/\s*on pens/i, "")} with the shoot-out added in.</dd> : null}
            </div>
          </dl>
        </section>

        <section className="dash-card goal-career" aria-labelledby="goal-career-head">
          <h2 id="goal-career-head" className="label">In the career</h2>
          <ol className="goal-context">
            <li><Place n={page.career} /><span>of {pluralise(page.total, "top-level goal")}</span></li>
            <li>{page.seasonTotal === 1 ? <><b>Only</b><span>goal in {page.season ?? "the season"}*</span></> : <><Place n={page.seasonIndex} /><span>of {pluralise(page.seasonTotal, "goal")} in {page.season ?? "the season"}*</span></>}</li>
            <li>{page.matchTotal === 1 ? <><b>Only</b><span>goal in this match</span></> : <><Place n={page.matchIndex} /><span>of {pluralise(page.matchTotal, "goal")} in this match</span></>}</li>
          </ol>
          <p className="goal-sub goal-context-note">* Season as Transfermarkt files it, counting club and country goals. Internationals can sit in the season before the calendar suggests.</p>
          {milestone ? (
            <div className="goal-reached">
              <span className="label">Milestones reached</span>
              <ul>{page.milestones.map((tag) => <li key={tag.label}>{tag.label}</li>)}</ul>
            </div>
          ) : null}
          <div className="goal-watch">
            <span className="label">Video</span>
            {page.video ? (
              <p>
                <a className="watch" href={page.video.url} target="_blank" rel="noopener noreferrer">Watch {page.video.label ? page.video.label.toLowerCase() : "the video"} ▸</a>
                {page.video.chip ? <span className={`source-chip tier-${page.video.tier ?? 4}`} title={page.video.tierLabel ?? page.video.chip}>{page.video.chip}</span> : null}
                {page.video.title ? <span className="goal-sub">{page.video.title}</span> : null}
                {page.video.evidence ? <span className="goal-sub">Matched on: {page.video.evidence}.{page.video.accessNote ? ` ${page.video.accessNote}` : ""}</span> : null}
              </p>
            ) : (
              <p className="watch-none">No verified video</p>
            )}
          </div>
        </section>
      </div>

      {match ? <p className="match-more"><Link href={path(`/match/${match.slug}`)}>See the whole match</Link></p> : null}

      <nav className="goal-pager" aria-label="Previous and next goal">
        {page.prev ? (
          <Link href={path(`/goal/${page.player}-${page.prev}`)} className="goal-step is-prev">
            <span className="label">Previous goal</span>
            <b>{int(page.prev)}</b>
          </Link>
        ) : <span className="goal-step is-empty"><span className="label">First goal</span></span>}
        <Link href={path(`/goals/${page.player}?page=${Math.floor((page.career - 1) / 50) + 1}`)} className="goal-step is-ledger">
          <span className="label">Back to the ledger</span>
        </Link>
        {page.next ? (
          <Link href={path(`/goal/${page.player}-${page.next}`)} className="goal-step is-next">
            <span className="label">Next goal</span>
            <b>{int(page.next)}</b>
          </Link>
        ) : <span className="goal-step is-empty"><span className="label">Latest goal</span></span>}
      </nav>

      <DistanceCredit />
      <DetailCredit />
      <p className="stat-note">
        Goal numbers count {meta.possessive} top-level goals in date order, the same as No. in the goal ledger. The score before the goal is the recorded score after it, less his goal. Video links come only from the verified list; there is no search link.
        {page.disputed ? " † Arab Club Champions Cup, included in the top-level total and flagged because some databases leave it out." : ""}
      </p>
    </div>
  );
}
