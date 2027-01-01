import Link from "next/link";
import { PagedList } from "@/components/PagedList";
import { prettyDate } from "@/lib/format";
import { matchPath } from "@/lib/match-pages";
import type { MatchLog } from "@/lib/matches";
import { path } from "@/lib/site";

export type MatchItem = { match: MatchLog; key: string; tag: string; tone?: "good" | "bad" | "yellow" | "red"; side?: string; note?: string };

export function matchScore(match: MatchLog): string {
  return match.goals_for == null || match.goals_against == null ? "" : `${match.goals_for}–${match.goals_against}`;
}

/** Matches with a tag on each, newest first, 20 at a time. */
export function MatchList({ player, items }: { player: "ronaldo" | "messi"; items: MatchItem[] }) {
  return (
    <PagedList className="match-list" label="Match pages" items={[...items].reverse().map(({ match, key, tag, tone, side, note }) => (
        <li key={key}><Link href={path(matchPath(player, match))} prefetch={false}>
          <span className="period-goal-main">
            <b>{match.opponent ?? "Opponent not recorded"}</b>
            <small>{prettyDate(match.date)} · {match.competition}</small>
            {note ? <small>{note}</small> : null}
          </span>
          <span className="match-list-side"><span className={`match-tag${tone ? ` is-${tone}` : ""}`}>{tag}</span>{side ? <small>{side}</small> : null}</span>
        </Link></li>
      ))} />
  );
}
