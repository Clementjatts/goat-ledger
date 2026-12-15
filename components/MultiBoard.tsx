import multiGames from "@/data/generated/multi-goal-games.json";
import type { PlayerId } from "@/lib/data";
import { Butterfly, SideLegend } from "@/components/Dashboards";

export function MultiBoard() {
  const top = multiGames.filter((game) => game.scope === "top_level");
  const tally = (player: string, kind: string) => top.filter((game) => game.player === player && game.kind === kind).length;
  const most = (player: string) => Math.max(...top.filter((game) => game.player === player).map((game) => game.goals));
  const years = [...new Set(top.map((game) => (game.season || game.date).slice(0, 4)))].sort();
  const heat = (player: string, year: string) => top.filter((game) => game.player === player && (game.season || game.date).startsWith(year)).length;
  const maxHeat = Math.max(1, ...years.flatMap((year) => [heat("ronaldo", year), heat("messi", year)]));
  const opponents = (player: string) => {
    const counts = new Map<string, number>();
    for (const game of top.filter((row) => row.player === player)) counts.set(game.opponent, (counts.get(game.opponent) || 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  };
  const comps = [...new Set(top.filter((game) => game.kind === "hat_trick").map((game) => game.competition))];
  const compCount = (player: string, competition: string) => top.filter((game) => game.player === player && game.kind === "hat_trick" && game.competition === competition).length;
  return (
    <div className="dash-grid">
      {(["ronaldo", "messi"] as PlayerId[]).map((player) => (
        <article key={player} className={`dash-card ${player}`}>
          <h3>{player === "ronaldo" ? "Ronaldo" : "Messi"}</h3>
          <div className="home-tiles">
            <div className="stat"><span className="label">Braces</span>{" "}<b className="stat-value">{tally(player, "brace")}</b></div>
            <div className="stat"><span className="label">Hat-tricks</span>{" "}<b className="stat-value">{tally(player, "hat_trick")}</b></div>
            <div className="stat"><span className="label">Four or more</span>{" "}<b className="stat-value">{tally(player, "four_plus")}</b></div>
            <div className="stat"><span className="label">Most in a game</span>{" "}<b className="stat-value">{most(player)}</b></div>
          </div>
        </article>
      ))}
      <article className="dash-card span-2">
        <h3>Multi-goal matches by season</h3>
        <SideLegend />
        <div className="season-butter">
          {years.map((year) => (
            <Butterfly key={year} label={year} left={heat("ronaldo", year)} right={heat("messi", year)} max={maxHeat} />
          ))}
        </div>
      </article>
      {(["ronaldo", "messi"] as PlayerId[]).map((player) => (
        <article key={`${player}-often`} className={`dash-card ${player}`}>
          <h3>Most often · {player === "ronaldo" ? "Ronaldo" : "Messi"}</h3>
          <ol className="rank-list">
            {opponents(player).map(([name, count], index) => (
              <li key={name}><span>{index + 1}</span><span>{name}</span><b className={player === "ronaldo" ? "name-ronaldo" : "name-messi"}>{count}</b></li>
            ))}
          </ol>
        </article>
      ))}
      <article className="dash-card span-2">
        <h3>Hat-tricks by competition</h3>
        <SideLegend />
        {comps.slice(0, 8).map((competition) => (
          <Butterfly
            key={competition}
            label={competition}
            left={compCount("ronaldo", competition)}
            right={compCount("messi", competition)}
            max={Math.max(1, ...comps.slice(0, 8).map((name) => Math.max(compCount("ronaldo", name), compCount("messi", name))))}
          />
        ))}
      </article>
    </div>
  );
}
