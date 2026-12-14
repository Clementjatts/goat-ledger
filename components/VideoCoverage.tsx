import { summary } from "@/lib/data";
import { int, pluralise } from "@/lib/format";

const TIERS = [
  { key: "official league/competition", short: "League", full: "Official league or competition" },
  { key: "official club/national team", short: "Club", full: "Official club or national team" },
  { key: "broadcaster", short: "Broadcaster", full: "Broadcaster" },
  { key: "fan upload", short: "Fan upload", full: "Fan upload" },
] as const;

type Block = {
  video: number;
  none: number;
  total: number;
  partial: boolean;
  by_tier: Record<string, number>;
};

function percent(block: Block): number {
  return block.total ? Math.round((block.video / block.total) * 100) : 0;
}

function figure(block: Block): string {
  return `${int(block.video)} of ${pluralise(block.total, "match")} (${percent(block)}%)`;
}

function shortFigure(block: Block): string {
  return `${int(block.video)} of ${int(block.total)} (${percent(block)}%)`;
}

function TierColumn({ block, player }: { block: Block; player: "ronaldo" | "messi" }) {
  return (
    <div className={`tier-col tier-${player}`}>
      <p className={`tier-heading ${player === "ronaldo" ? "name-ronaldo" : "name-messi"}`}>{player === "ronaldo" ? "Ronaldo" : "Messi"}</p>
      {TIERS.map((tier) => {
        const value = block.by_tier[tier.key] ?? 0;
        const width = block.video ? Math.round((value / block.video) * 100) : 0;
        return (
          <div className="tier-row" key={tier.key} title={`${tier.full}: ${int(value)}`}>
            <span className="tier-name">{tier.short}</span>
            <span className="tier-track" aria-hidden="true"><i style={{ width: `${value ? Math.max(width, 2) : 0}%` }} /></span>
            <span className="tier-count">{int(value)}</span>
          </div>
        );
      })}
    </div>
  );
}

export function VideoCoverage({ detail = false }: { detail?: boolean }) {
  const coverage = summary.video_coverage;
  const ronaldo = coverage.ronaldo;
  const messi = coverage.messi;
  return (
    <section className={detail ? "video-coverage is-detail" : "video-coverage is-compact"} aria-label="Video coverage. Partial coverage.">
      <div className="video-coverage-line">
        <span className="video-coverage-label">Video coverage</span>
        <div className="video-coverage-players">
          <p className="cov-player cov-ronaldo">
            <span className="cov-name">Ronaldo</span>
            <span className="cov-figure">{shortFigure(ronaldo)}</span>
          </p>
          <p className="cov-player cov-messi">
            <span className="cov-name">Messi</span>
            <span className="cov-figure">{shortFigure(messi)}</span>
          </p>
        </div>
        <span className="cov-partial">Partial coverage</span>
      </div>
      {detail ? (
        <>
          <div className="tier-bars">
            <TierColumn block={ronaldo} player="ronaldo" />
            <TierColumn block={messi} player="messi" />
          </div>
          <VideoSourceTable />
        </>
      ) : null}
    </section>
  );
}

export function VideoSourceTable() {
  const coverage = summary.video_coverage;
  return (
    <div className="table-wrap">
      <table className="ledger-table loose video-source-table">
        <thead>
          <tr>
            <th>Source</th>
            <th>Ronaldo</th>
            <th>Messi</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Verified video</td>
            <td>{figure(coverage.ronaldo)}</td>
            <td>{figure(coverage.messi)}</td>
          </tr>
          {TIERS.map((tier) => (
            <tr key={tier.key}>
              <td>{tier.full}</td>
              <td>{int(coverage.ronaldo.by_tier[tier.key] ?? 0)}</td>
              <td>{int(coverage.messi.by_tier[tier.key] ?? 0)}</td>
            </tr>
          ))}
          <tr>
            <td>No verified video</td>
            <td>{int(coverage.ronaldo.none)}</td>
            <td>{int(coverage.messi.none)}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
