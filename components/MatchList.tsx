import { prettyDate } from "@/lib/format";
import type { MatchLog } from "@/lib/matches";

export type MatchItem = { match: MatchLog; key: string; tag: string; tone?: "good" | "bad" | "yellow" | "red"; side?: string; note?: string };

export function matchScore(match: MatchLog): string {
  return match.goals_for == null || match.goals_against == null ? "" : `${match.goals_for}–${match.goals_against}`;
}

/** Matches with a tag on each, newest first. */
export function MatchList({ items }: { items: MatchItem[] }) {
  return (
    <ol className="match-list">
      {[...items].reverse().map(({ match, key, tag, tone, side, note }) => (
        <li key={key}>
          <span className="period-goal-main">
            <b>{match.opponent ?? "Opponent not recorded"}</b>
            <small>{prettyDate(match.date)} · {match.competition}</small>
            {note ? <small>{note}</small> : null}
          </span>
          <span className="match-list-side"><span className={`match-tag${tone ? ` is-${tone}` : ""}`}>{tag}</span>{side ? <small>{side}</small> : null}</span>
        </li>
      ))}
    </ol>
  );
}
