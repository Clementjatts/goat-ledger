"use client";

import Link from "next/link";
import { OpponentName, SideLine } from "@/components/OpponentMirror";
import { MethodNote } from "@/components/MethodNote";
import { LEDGER_PAGE_SIZE, LedgerPager, LedgerStage, PageRail, rowMotionStyle, useLedgerPage } from "@/components/LedgerPager";
import { pluralise, prettyDate } from "@/lib/format";
import { emptyLedgerQuery, serializeLedgerQuery } from "@/lib/ledger-query.mjs";
import { OPPONENT_COVERAGE, OPPONENT_NORMALISATION, type OpponentMatch, type OpponentRow } from "@/lib/opponents.mjs";
import { path } from "@/lib/site";
import type { PlayerId } from "@/lib/data";

const VENUE: Record<string, string> = { H: "Home", A: "Away", N: "Neutral" };
const RESULT: Record<string, string> = { win: "Win", draw: "Draw", loss: "Loss", unknown: "Unrecorded" };

export function OpponentDetail({
  row,
  matches,
}: {
  row: OpponentRow;
  matches: { ronaldo: OpponentMatch[]; messi: OpponentMatch[] };
}) {
  return (
    <div className="frame page opp-page">
      <p className="kicker">Opponents</p>
      <div className={row.shared ? "opp-hero is-shared" : "opp-hero"}>
        <div className="opp-hero-side is-ronaldo">
          <p className="kicker">Ronaldo</p>
          <SideLine side={row.ronaldo} />
          <p className="opp-links">
            <Link href={ledgerHref("ronaldo", "goals", row.name)}>Goals</Link>
            <Link href={ledgerHref("ronaldo", "assists", row.name)}>Assists</Link>
          </p>
        </div>
        <div className="opp-hero-name"><OpponentName row={row} /></div>
        <div className="opp-hero-side is-messi">
          <p className="kicker">Messi</p>
          <SideLine side={row.messi} />
          <p className="opp-links">
            <Link href={ledgerHref("messi", "goals", row.name)}>Goals</Link>
            <Link href={ledgerHref("messi", "assists", row.name)}>Assists</Link>
          </p>
        </div>
      </div>
      <p className="stat-note">Each link opens the ledger filtered to this opponent. A match link also sets the season and the competition. Assist-only matches have no score in the log, so those results stay unrecorded.</p>
      <div className="opp-columns">
        <MatchColumn player="ronaldo" name={row.name} rows={matches.ronaldo} queryKey="rp" />
        <MatchColumn player="messi" name={row.name} rows={matches.messi} queryKey="mp" />
      </div>
      <p className="opp-back"><Link href={path("/opponents")}>All opponents</Link></p>
      <MethodNote>{`${OPPONENT_NORMALISATION} ${OPPONENT_COVERAGE}`}</MethodNote>
    </div>
  );
}

function MatchColumn({
  player,
  name,
  rows,
  queryKey,
}: {
  player: PlayerId;
  name: string;
  rows: OpponentMatch[];
  queryKey: string;
}) {
  const pageCount = Math.max(1, Math.ceil(rows.length / LEDGER_PAGE_SIZE));
  const paging = useLedgerPage(`${player}:${name}:${rows.length}`, pageCount, true, queryKey);
  const slice = rows.slice(paging.start, paging.start + LEDGER_PAGE_SIZE);
  const label = player === "ronaldo" ? "Ronaldo" : "Messi";
  return (
    <section className={`opp-column is-${player}`} aria-label={`${label} against ${name}`} data-ledger-root>
      <h2>{label}</h2>
      <p className="filter-result">{pluralise(rows.length, "match")}</p>
      {rows.length > LEDGER_PAGE_SIZE ? (
        <LedgerPager noun="Matches" page={paging.page} pageCount={pageCount} total={rows.length} onPage={paging.go} pagerRef={paging.pagerRef} />
      ) : null}
      {rows.length === 0 ? <p className="loading">No goal or assist against this side is in the log.</p> : null}
      {rows.length > 0 ? (
        <div className="table-wrap has-stack">
          {rows.length > LEDGER_PAGE_SIZE ? <PageRail rows={rows} page={paging.page} pageCount={pageCount} onPage={paging.go} /> : null}
          <LedgerStage page={paging.page} rows={slice} rowKey={(match) => match.matchId || `${match.date}-${match.competition}`}>
            {(view) => (
              <>
                <table className="ledger-table loose">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Competition</th>
                      <th>Venue</th>
                      <th>Score</th>
                      <th>Goals</th>
                      <th>Assists</th>
                      <th>Ledger</th>
                    </tr>
                  </thead>
                  <tbody className={view.phase === "idle" ? undefined : `ledger-motion is-${view.phase}`} data-dir={view.dir}>
                    {view.rows.map((match, index) => (
                      <tr key={match.matchId || `${match.date}-${match.competition}`} style={view.phase === "in" ? rowMotionStyle(index) : undefined}>
                        <td>{prettyDate(match.date)}</td>
                        <td>{match.competition}</td>
                        <td>{VENUE[match.venue || ""] || "—"}</td>
                        <td><span className="score-pair"><span>{match.score || "—"}</span><span className={`result-${match.result}`}>{RESULT[match.result]}</span></span></td>
                        <td>{match.goals}</td>
                        <td>{match.assists}</td>
                        <td><MatchLinks player={player} name={name} match={match} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <ol className={view.phase === "idle" ? "ledger-stack" : `ledger-stack ledger-motion is-${view.phase}`} data-dir={view.dir}>
                  {view.rows.map((match, index) => (
                    <li key={match.matchId || `${match.date}-${index}`} style={view.phase === "in" ? rowMotionStyle(index) : undefined}>
                      <div className="stack-top">
                        <span>{prettyDate(match.date)}</span>
                        <span>{match.score || "—"} {RESULT[match.result]}</span>
                      </div>
                      <div className="stack-mid">
                        <span>{match.competition}</span>
                        <span>{VENUE[match.venue || ""] || "—"}</span>
                      </div>
                      <div className="stack-bot">
                        <span>{pluralise(match.goals, "goal")} · {pluralise(match.assists, "assist")}</span>
                        <MatchLinks player={player} name={name} match={match} />
                      </div>
                    </li>
                  ))}
                </ol>
              </>
            )}
          </LedgerStage>
        </div>
      ) : null}
      {rows.length > LEDGER_PAGE_SIZE ? (
        <LedgerPager noun="Matches" page={paging.page} pageCount={pageCount} total={rows.length} onPage={paging.go} compact />
      ) : null}
    </section>
  );
}

function MatchLinks({ player, name, match }: { player: PlayerId; name: string; match: OpponentMatch }) {
  return (
    <span className="opp-links">
      {match.goals > 0 ? <Link href={ledgerHref(player, "goals", name, match)}>Goals</Link> : null}
      {match.assists > 0 ? <Link href={ledgerHref(player, "assists", name, match)}>Assists</Link> : null}
    </span>
  );
}

function ledgerHref(player: PlayerId, kind: "goals" | "assists", opponent: string, match?: OpponentMatch) {
  const query = serializeLedgerQuery({
    ...emptyLedgerQuery(),
    opponent,
    season: match?.season || "",
    competition: match?.competition || "",
  });
  return path(`/${kind}/${player}/${query}`);
}
