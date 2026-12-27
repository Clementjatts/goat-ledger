"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { WatchMark, type Watch } from "@/components/WatchMark";
import { int, metres, pluralise, prettyDate, teamShort } from "@/lib/format";
import { CENTRE_ZONE, filterLedgerRows, shotZone, type LedgerQuery, type LedgerZone } from "@/lib/ledger-query.mjs";
import { PLAYER_META, type PlayerId } from "@/lib/data";
import { path } from "@/lib/site";
import type { GoalBasis } from "@/lib/stats";

type Row = {
  number: number;
  date: string;
  opponent: string;
  competition: string;
  minute: string;
  type_simple: string;
  scope: string;
  distance_m: number | null;
  shot_x: number | null;
  shot_y: number | null;
  watch: Watch;
};
type Shot = Row & { distance_m: number; shot_x: number; shot_y: number };

// Drawn in yards, looking at the goal: across is the pitch width, down is the distance from the goal line.
const LENGTH = 120;
const WIDTH = 80;
const DEPTH = 43;
const TOP = -5;
const YARD_M = 0.9144;
const RINGS = [10, 20, 30];
const HIDDEN_KEY = "goat-shot-map-hidden";
const SPOT = 12;
// How near a pointer must be to a dot to pick it, in yards.
const REACH = 2.6;

const ZONES: [Exclude<LedgerZone, "">, string][] = [["left", "Left"], ["centre", "Centre"], ["right", "Right"]];
const BANDS: { label: string; from: number | null; to: number | null }[] = [
  { label: "Under 5 m", from: null, to: 4.9 },
  { label: "5 to 10 m", from: 5, to: 9.9 },
  { label: "10 to 15 m", from: 10, to: 14.9 },
  { label: "15 to 20 m", from: 15, to: 19.9 },
  { label: "20 to 25 m", from: 20, to: 24.9 },
  { label: "25 m and over", from: 25, to: null },
];
const FINISH: Record<string, string> = {
  left: "Left foot",
  right: "Right foot",
  header: "Header",
  free_kick: "Free kick",
  other: "Other",
  not_reported: "Finish not reported",
};

const across = (shot: Shot) => shot.shot_y;
const down = (shot: Shot) => LENGTH - shot.shot_x;
const outsideBox = (shot: Shot) => down(shot) > 18 || Math.abs(across(shot) - WIDTH / 2) > 22;
const inBand = (metresOut: number, band: { from: number | null; to: number | null }) =>
  (band.from == null || metresOut >= band.from) && (band.to == null || metresOut <= band.to);

/** Half a pitch with every filtered goal at the place it was struck. Shares its filters with the table below it. */
export function ShotMap({
  player,
  rows,
  query,
  basis,
  careerNo,
  onChange,
}: {
  player: PlayerId;
  rows: Row[];
  query: LedgerQuery;
  basis: GoalBasis;
  careerNo: Map<number, number>;
  onChange: (partial: Partial<LedgerQuery>) => void;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const [pinned, setPinned] = useState<number | null>(null);
  const [hidden, setHidden] = useState(false);
  const svgRef = useRef<SVGSVGElement>(null);
  const country = PLAYER_META[player].country;

  useEffect(() => {
    try {
      setHidden(window.localStorage.getItem(HIDDEN_KEY) === "1");
    } catch {
      // Storage can be blocked. The map then starts open each time.
    }
  }, []);

  function toggleMap() {
    setHidden(!hidden);
    try {
      window.localStorage.setItem(HIDDEN_KEY, hidden ? "0" : "1");
    } catch {
      // As above.
    }
  }

  const { shots, open, penalties, zones, bands } = useMemo(() => {
    const pick = (partial: Partial<LedgerQuery>) =>
      (filterLedgerRows(rows, { ...query, ...partial }, { country, basis, kind: "goal" }) as Row[])
        .filter((row): row is Shot => row.distance_m != null && row.shot_x != null && row.shot_y != null);
    const current = pick({});
    // Each control counts what it would show, so it leaves its own filter out.
    const anyZone = pick({ zone: "" });
    const anyDistance = pick({ distanceFrom: null, distanceTo: null });
    return {
      shots: current,
      open: current.filter((row) => row.type_simple !== "penalty"),
      penalties: current.filter((row) => row.type_simple === "penalty").length,
      zones: ZONES.map(([key]) => anyZone.filter((row) => shotZone(row) === key).length),
      bands: BANDS.map((band) => {
        const inside = anyDistance.filter((row) => inBand(row.distance_m, band));
        return { goals: inside.length, penalties: inside.filter((row) => row.type_simple === "penalty").length };
      }),
    };
  }, [rows, query, country, basis]);

  // Every senior goal stays mounted, so a filter fades dots in and out.
  const all = useMemo(
    () => rows.filter((row): row is Shot => row.scope === "top_level" && row.type_simple !== "penalty" && row.shot_x != null && row.shot_y != null && row.distance_m != null),
    [rows],
  );
  const shown = useMemo(() => new Set(open.map((row) => row.number)), [open]);
  const pinnedShot = open.find((row) => row.number === pinned) ?? null;
  const active = pinnedShot ?? open.find((row) => row.number === hover) ?? null;
  const longest = open.reduce<Shot | null>((best, row) => (!best || row.distance_m > best.distance_m ? row : best), null);
  const average = open.length ? open.reduce((sum, row) => sum + row.distance_m, 0) / open.length : null;
  const outside = open.filter(outsideBox).length;
  const bandMax = Math.max(1, ...bands.map((band) => band.goals));
  const placed = rows.length > 0 && all.length > 0;
  if (!placed) return null;

  function nearest(event: PointerEvent<SVGSVGElement>): Shot | null {
    const matrix = svgRef.current?.getScreenCTM();
    if (!matrix) return null;
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    let best: Shot | null = null;
    let reach = REACH;
    for (const row of open) {
      const gap = Math.hypot(across(row) - point.x, down(row) - point.y);
      if (gap < reach) {
        reach = gap;
        best = row;
      }
    }
    return best;
  }

  function togglePenalties() {
    onChange({ type: query.type === "penalty" ? "" : "penalty", zone: "" });
  }

  function onKey(event: KeyboardEvent<SVGSVGElement>) {
    if (event.key === "Escape") {
      setPinned(null);
      return;
    }
    if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(event.key) || !open.length) return;
    // The ledger turns pages on the same keys.
    event.preventDefault();
    event.stopPropagation();
    const at = open.findIndex((row) => row.number === pinned);
    const last = open.length - 1;
    const next = event.key === "Home" ? 0
      : event.key === "End" ? last
        : event.key === "ArrowRight" ? Math.min(last, at + 1)
          : at < 0 ? last : Math.max(0, at - 1);
    setPinned(open[next].number);
  }

  const name = PLAYER_META[player].name;
  return (
    <section className={`dash-card shot-map is-${player}`} aria-labelledby="shot-map-head">
      <div className="stats-head">
        <div>
          <p className="kicker">Shot map</p>
          <h2 id="shot-map-head" className="stats-title">Where they were struck</h2>
        </div>
        <div className="shot-tools">
          {hidden ? null : (
            <ul className="shot-key" aria-label="Key">
              <li><i className="is-open" />Goal</li>
              <li><i className="is-fk" />Direct free kick</li>
              <li><i className="is-pen" />Penalties</li>
            </ul>
          )}
          <button type="button" className="filter-clear" aria-expanded={!hidden} aria-controls="shot-map-body" onClick={toggleMap}>{hidden ? "Show map" : "Hide map"}</button>
        </div>
      </div>
      <div id="shot-map-body" hidden={hidden}>
        <div className="shot-grid">
          <div className="shot-stage">
            <svg
              ref={svgRef}
              className="shot-pitch"
              viewBox={`-1 ${TOP - 0.5} ${WIDTH + 2} ${DEPTH - TOP + 0.5}`}
              role="group"
              tabIndex={0}
              aria-label={`${name}: ${pluralise(shots.length, "goal")} by shot position, seen facing the goal. Use the left and right arrow keys to read each goal.`}
              onPointerMove={(event) => {
                if (event.pointerType === "mouse") setHover(nearest(event)?.number ?? null);
              }}
              onPointerLeave={() => setHover(null)}
              onClick={(event) => {
                const hit = nearest(event as unknown as PointerEvent<SVGSVGElement>);
                setPinned(hit && hit.number !== pinned ? hit.number : null);
              }}
              onKeyDown={onKey}
            >
              <Pitch zone={query.zone} />
              <g className="shot-dots">
                {all.map((row) => (
                  <circle
                    key={row.number}
                    className={`shot-dot${row.type_simple === "free_kick" ? " is-fk" : ""}${shown.has(row.number) ? "" : " is-off"}`}
                    cx={across(row)}
                    cy={down(row)}
                    r={0.62}
                    style={{ "--late": `${Math.round(row.distance_m * 16)}ms` } as CSSProperties}
                  />
                ))}
              </g>
              {penalties ? (
                <g
                  className="shot-pens"
                  role="button"
                  aria-label={`${penalties} ${penalties === 1 ? "penalty" : "penalties"} from the spot`}
                  tabIndex={0}
                  aria-pressed={query.type === "penalty"}
                  onClick={(event) => {
                    event.stopPropagation();
                    togglePenalties();
                  }}
                  onKeyDown={(event) => {
                    if (event.key !== "Enter" && event.key !== " ") return;
                    event.preventDefault();
                    togglePenalties();
                  }}
                >
                  <circle cx={WIDTH / 2} cy={SPOT} r={2.3} />
                  <text x={WIDTH / 2} y={SPOT + 0.68}>{penalties}</text>
                </g>
              ) : null}
              {active ? (
                <g className="shot-active">
                  <line x1={across(active)} y1={down(active)} x2={WIDTH / 2} y2={0} />
                  <circle className="shot-halo" cx={across(active)} cy={down(active)} r={1.7} />
                  <circle cx={across(active)} cy={down(active)} r={0.8} />
                </g>
              ) : null}
            </svg>
            <div className="shot-zones" role="group" aria-label="Side of the goal, seen facing it">
              {ZONES.map(([key, label], index) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={query.zone === key}
                  onClick={() => onChange({ zone: query.zone === key ? "" : key })}
                >
                  <span>{label}</span>
                  <b>{int(zones[index])}</b>
                </button>
              ))}
            </div>
          </div>
          <div className="shot-side">
            <div className="shot-readout" aria-live="polite">
              {active ? (
                <>
                  <b className="shot-metres">{metres(active.distance_m)}</b>
                  <p className="shot-match">v {teamShort(active.opponent)}</p>
                  <p>{prettyDate(active.date)} · {active.minute}</p>
                  <p>{active.competition} · {FINISH[active.type_simple] ?? "Other"}</p>
                  <p className="shot-links">
                    <Link href={path(`/goal/${player}-${careerNo.get(active.number)}`)}>Goal {careerNo.get(active.number)} ▸</Link>
                    <WatchMark watch={active.watch} />
                  </p>
                </>
              ) : (
                <>
                  <b className="shot-metres">{int(shots.length)}</b>
                  <p className="shot-match">{shots.length === 1 ? "goal" : "goals"} on the map</p>
                  <p className="shot-hint">Pick a dot for the match, the distance and the video.</p>
                </>
              )}
            </div>
            <dl className="shot-facts">
              <div>
                <dt>Longest</dt>
                <dd>{longest ? <button type="button" onClick={() => setPinned(longest.number)}>{metres(longest.distance_m)}</button> : "—"}</dd>
              </div>
              <div><dt>Average</dt><dd>{metres(average)}</dd></div>
              <div><dt>Outside the box</dt><dd>{int(outside)}</dd></div>
            </dl>
            <div className="shot-bands" role="group" aria-label="Goals by distance">
              {BANDS.map((band, index) => {
                const on = query.distanceFrom === band.from && query.distanceTo === band.to;
                return (
                  <button
                    key={band.label}
                    type="button"
                    aria-pressed={on}
                    onClick={() => onChange(on ? { distanceFrom: null, distanceTo: null } : { distanceFrom: band.from, distanceTo: band.to })}
                  >
                    <span>{band.label}</span>
                    <span className="shot-bar">
                      <i style={{ width: `${((bands[index].goals - bands[index].penalties) / bandMax) * 100}%` }} />
                      <i className="is-pen" style={{ width: `${(bands[index].penalties / bandMax) * 100}%` }} />
                    </span>
                    <b>{int(bands[index].goals)}</b>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
        <p className="stat-note">
          Left, centre and right are seen facing the goal, and centre is the width of the six-yard box. Those three, the longest and the average leave penalties out. The map and the table share the same filters.
          {query.scope === "all" ? " Youth and reserve goals have no recorded position, so they are not on the map." : ""}
        </p>
      </div>
    </section>
  );
}

function Pitch({ zone }: { zone: LedgerZone }) {
  const mid = WIDTH / 2;
  const lanes: Record<Exclude<LedgerZone, "">, [number, number]> = {
    left: [0, CENTRE_ZONE.from],
    centre: [CENTRE_ZONE.from, CENTRE_ZONE.to],
    right: [CENTRE_ZONE.to, WIDTH],
  };
  return (
    <g aria-hidden="true">
      <defs>
        <linearGradient id="shot-turf" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className="turf-near" />
          <stop offset="1" className="turf-far" />
        </linearGradient>
        <pattern id="shot-net" width="0.8" height="0.8" patternUnits="userSpaceOnUse">
          <path d="M0 0H0.8M0 0V0.8" />
        </pattern>
        <clipPath id="shot-clip"><rect x="0" y="0" width={WIDTH} height={DEPTH} /></clipPath>
      </defs>
      <rect className="shot-turf" x="0" y="0" width={WIDTH} height={DEPTH} />
      {zone ? <rect className="shot-lane" x={lanes[zone][0]} y="0" width={lanes[zone][1] - lanes[zone][0]} height={DEPTH} /> : null}
      <g clipPath="url(#shot-clip)">
        {RINGS.map((ring) => <circle key={ring} className="shot-ring" cx={mid} cy={0} r={ring / YARD_M} />)}
        <path className="shot-split" d={`M${CENTRE_ZONE.from} 0V${DEPTH}M${CENTRE_ZONE.to} 0V${DEPTH}`} />
        <g className="shot-lines">
          <rect x={mid - 22} y="0" width="44" height="18" />
          <rect x={mid - 10} y="0" width="20" height="6" />
          <path d={`M${mid - 8} 18A10 10 0 0 0 ${mid + 8} 18`} />
          <circle cx={mid} cy={SPOT} r="0.25" />
        </g>
      </g>
      <path className="shot-lines" d={`M0 ${DEPTH}V0H${WIDTH}V${DEPTH}`} />
      {RINGS.map((ring) => <text key={ring} className="shot-ring-label" x={mid + ring / YARD_M} y={-0.8}>{ring} m</text>)}
      <path className="shot-net" d={`M${mid - 4} 0L${mid - 3.3} -3.4H${mid + 3.3}L${mid + 4} 0Z`} fill="url(#shot-net)" />
      <path className="shot-goal" d={`M${mid - 4} 0L${mid - 3.3} -3.4H${mid + 3.3}L${mid + 4} 0`} />
    </g>
  );
}
