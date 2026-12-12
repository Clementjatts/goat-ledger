import honours from "@/data/generated/individual-honours.json";
import { PLAYER_META, type PlayerId } from "@/lib/data";
import { MethodNote } from "@/components/MethodNote";

const FAMILY: Record<string, string> = {
  ballon: "Ballon d’Or",
  fifa_best: "FIFA Best",
  boot: "Golden boot",
  selection: "Selection",
  other: "Award",
};

export function HonoursTimeline() {
  const years = [...new Set(honours.events.map((event) => event.sort))].sort((a, b) => a - b);
  return (
    <>
      <p className="lede">Ballons d’Or, the FIFA awards and the boots, on one season line for both players.</p>
      <ol className="honour-timeline">
        {years.map((year) => {
          const events = honours.events.filter((event) => event.sort === year);
          return (
            <li key={year}>
              <div className="honour-year">{year}</div>
              <div className="honour-pair">
                {(["ronaldo", "messi"] as PlayerId[]).map((player) => (
                  <div key={player} className={player === "ronaldo" ? "honour-ronaldo" : "honour-messi"}>
                    {events.filter((event) => event.player === player).map((event) => (
                      <article key={`${event.award}-${event.season}`}>
                        <span className="label">{FAMILY[event.family] || "Award"} · {event.season}</span>
                        <h3>{event.award}</h3>
                        <a href={event.source}>{PLAYER_META[player].short} · Wikipedia honours</a>
                      </article>
                    ))}
                  </div>
                ))}
              </div>
            </li>
          );
        })}
      </ol>
      {honours.unparsed.length ? (
        <p className="stat-note">
          {honours.unparsed.length} individual {honours.unparsed.length === 1 ? "line has" : "lines have"} no year this parser could read, so {honours.unparsed.length === 1 ? "it is" : "they are"} not on the timeline: {honours.unparsed.map((row) => `${row.player} — ${row.award}`).join("; ")}.
        </p>
      ) : (
        <p className="stat-note">Every individual line in the two Honours sections had a year or a season span, and each one is on the timeline.</p>
      )}
      <MethodNote>{honours.note}</MethodNote>
    </>
  );
}
