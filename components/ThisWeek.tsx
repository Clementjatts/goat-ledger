import week from "@/data/generated/this-week.json";
import type { PlayerId } from "@/lib/data";

const ORDER: PlayerId[] = ["ronaldo", "messi"];

type Match = {
  date: string;
  dateLabel: string;
  opponent: string | null;
  opponentNote: string | null;
  competition: string | null;
  venue: string | null;
  goalsLabel: string;
  assistsLabel: string;
};

function MatchLine({ match }: { match: Match }) {
  return (
    <div className="week-match">
      <p className="week-line">
        <span className="week-date">{match.dateLabel}</span>
        <span className="week-opponent">{match.opponent ?? match.opponentNote}</span>
      </p>
      <p className="week-line">
        {match.competition ? <span>{match.competition}</span> : null}
        {match.venue ? <span>{match.venue}</span> : null}
        <span>{match.goalsLabel}</span>
        <span>{match.assistsLabel}</span>
      </p>
    </div>
  );
}

export function ThisWeek() {
  return (
    <section className="week-strip" aria-label="This week">
      <div className="week-head">
        <p className="kicker">This week</p>
        <p className="week-stamp">{week.stamp}</p>
      </div>
      <div className="week-grid">
        {ORDER.map((player) => {
          const row = week.players[player];
          return (
            <article key={player} className={`week-card week-${player}`}>
              <h2 className="week-name">{player === "ronaldo" ? "Ronaldo" : "Messi"}</h2>
              <p className="week-country">{player === "ronaldo" ? "Portugal" : "Argentina"}</p>
              {row.fallback ? <p className="week-fallback">{row.fallback}</p> : null}
              {row.fallback ? <p className="label">Last match</p> : null}
              {row.matches.map((match) => (
                <MatchLine key={match.date} match={match} />
              ))}
              <p className="week-delta">
                <span className="label">Last 7 days</span>
                <span>{row.deltaLabels.goals}</span>
                <span>{row.deltaLabels.assists}</span>
                <span>{row.deltaLabels.appearances}</span>
              </p>
              <p className="week-milestone">{row.milestone}</p>
            </article>
          );
        })}
      </div>
    </section>
  );
}
