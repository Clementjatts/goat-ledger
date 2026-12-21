"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { path } from "@/lib/site";
import { LEDGER_PAGE_SIZE, LedgerPager, useLedgerPage } from "@/components/LedgerPager";
import { MethodNote } from "@/components/MethodNote";
import { int, longDate, prettyDate, score, teamShort } from "@/lib/format";
import { groupSpine, momentCounts } from "@/lib/milestones.mjs";

type Kind = "all" | "goal" | "trophy" | "ballon" | "debut";

export type Milestone = {
  id: string;
  player: "ronaldo" | "messi";
  kind: Exclude<Kind, "all">;
  sort: string;
  date: string | null;
  awardYear: number | null;
  title: string;
  opponent: string | null;
  competition: string;
  minute: string | null;
  finalScore: string | null;
  note: string | null;
  partial: boolean;
  seasonLabel?: string | null;
  youth?: boolean;
};

type TrophyCoverage = { senior: number; youth: number; dated: number; total: number };

type Model = {
  events: Milestone[];
  coverage: { ronaldo: TrophyCoverage; messi: TrophyCoverage };
  definition: string;
};

type SpineRow = {
  sort: string;
  date: string | null;
  awardYear: number | null;
  seasonLabel: string | null;
  ronaldo: Milestone[];
  messi: Milestone[];
};

const FILTERS: [Kind, string][] = [
  ["all", "All"],
  ["goal", "Goals"],
  ["trophy", "Trophies"],
  ["ballon", "Ballons d'Or"],
  ["debut", "Debuts"],
];

export function MilestonesTimeline({ model }: { model: Model }) {
  const [kind, setKind] = useState<Kind>("all");
  const events = useMemo(
    () => (kind === "all" ? model.events : model.events.filter((event) => event.kind === kind)),
    [model.events, kind],
  );
  const rows = useMemo(() => groupSpine(events) as SpineRow[], [events]);
  const pageCount = Math.max(1, Math.ceil(rows.length / LEDGER_PAGE_SIZE));
  const paging = useLedgerPage(kind, pageCount, true);
  const slice = rows.slice(paging.start, paging.start + LEDGER_PAGE_SIZE);
  const counts = useMemo(() => momentCounts(model.events) as Record<Kind, number>, [model.events]);

  return (
    <div data-ledger-root>
      <p className="lede">Ronaldo on the left, in gold. Messi on the right, in cyan. One date spine between them.</p>
      <p className="stat-note">{`${int(model.events.length)} marks share ${int(counts.all)} dates. The filters count dates, and every mark stays on its date.`}</p>
      <div className="toggles same-age-toggles" role="group" aria-label="Which milestones are shown">
        {FILTERS.map(([id, label]) => (
          <button key={id} type="button" aria-pressed={kind === id} onClick={() => setKind(id)}>
            {`${label} ${int(counts[id])}`}
          </button>
        ))}
      </div>
      <LedgerPager noun="Moments" page={paging.page} pageCount={pageCount} total={rows.length} onPage={paging.go} pagerRef={paging.pagerRef} />
      {slice.length ? (
        <ol className="mirror">
          {slice.map((row) => (
            <li key={row.sort} className="mirror-row">
              <div className="mirror-side">{row.ronaldo.map((event) => <MilestoneCard key={event.id} event={event} />)}</div>
              <Spine row={row} />
              <div className="mirror-side">{row.messi.map((event) => <MilestoneCard key={event.id} event={event} />)}</div>
            </li>
          ))}
        </ol>
      ) : <p className="stat-note">Nothing in this cut is in the ledger.</p>}
      <LedgerPager noun="Moments" page={paging.page} pageCount={pageCount} total={rows.length} onPage={paging.go} compact />
      <p className="coverage-note">
        {`Trophies here: Ronaldo ${int(model.coverage.ronaldo.total)}, Messi ${int(model.coverage.messi.total)}. The trophies page counts senior seasons only, Ronaldo ${int(model.coverage.ronaldo.senior)} and Messi ${int(model.coverage.messi.senior)}. Messi's ${int(model.coverage.messi.youth)} youth titles, the U-20 World Cup and the Olympic gold, are on this timeline as well. ${int(model.coverage.ronaldo.dated + model.coverage.messi.dated)} keep a match date from a final in the goal log. The rest are season-dated, at the end of that season, with no invented day.`}
      </p>
      <MethodNote>{model.definition}</MethodNote>
    </div>
  );
}

function Spine({ row }: { row: SpineRow }) {
  if (!row.date && row.seasonLabel) {
    const end = row.seasonLabel.includes("/") ? row.seasonLabel.split("/")[0].slice(0, 2) + row.seasonLabel.split("/")[1] : row.seasonLabel;
    return (
      <div className="mirror-spine">
        <span className="spine-year">{end}</span>
        <i className="spine-dot" aria-hidden="true" />
        <span className="spine-day">Season</span>
      </div>
    );
  }
  if (!row.date) {
    return (
      <div className="mirror-spine">
        <span className="spine-year">{row.awardYear}</span>
        <i className="spine-dot" aria-hidden="true" />
        <span className="spine-day">Award</span>
      </div>
    );
  }
  const year = row.date.slice(0, 4);
  const day = prettyDate(row.date).replace(` ${year}`, "");
  return (
    <div className="mirror-spine">
      <time dateTime={row.date}>
        <span className="spine-year">{year}</span>
        <i className="spine-dot" aria-hidden="true" />
        <span className="spine-day">{day}</span>
      </time>
    </div>
  );
}

function MilestoneCard({ event }: { event: Milestone }) {
  return (
    <article className={`mirror-card ${event.player}`}>
      <p className="label">{kindLabel(event.kind)}</p>
      {" "}
      <h3>{goalHref(event) ? <Link href={goalHref(event) as string} className="goal-link">{event.title}</Link> : event.title}</h3>
      {" "}
      <p>{event.date ? longDate(event.date) : event.seasonLabel ? `Season ${event.seasonLabel}` : `Award year ${event.awardYear}`}</p>
      {" "}
      <p>{itemLine(event)}</p>
      {event.partial ? <>{" "}<p className="partial-tag">Partial</p></> : null}
    </article>
  );
}

/** Goal milestones carry ids like "ronaldo-goal-500"; each has its own goal page. */
function goalHref(event: Milestone): string | null {
  const match = event.kind === "goal" ? event.id.match(/^(ronaldo|messi)-goal-(\d+)$/) : null;
  return match ? path(`/goal/${match[1]}-${match[2]}`) : null;
}

function itemLine(event: Milestone) {
  const bits = [];
  if (event.opponent) bits.push(`vs ${teamShort(event.opponent)}`);
  if (event.competition && event.competition !== event.title) bits.push(event.competition);
  if (event.minute) bits.push(event.minute);
  if (event.finalScore) bits.push(score(event.finalScore));
  if (event.note) bits.push(event.note);
  return bits.join(" · ");
}

function kindLabel(kind: Milestone["kind"]) {
  if (kind === "goal") return "Goal";
  if (kind === "trophy") return "Trophy";
  if (kind === "ballon") return "Ballon d'Or";
  return "Debut";
}

