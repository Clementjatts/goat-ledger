"use client";

import anatomy from "@/data/generated/anatomy.json";
import { PLAYER_META, type PlayerId } from "@/lib/data";
import { int } from "@/lib/format";
import { useStatView } from "@/components/StatView";
import { MethodNote } from "@/components/MethodNote";

const FINISH = [
  ["open_play", "Open play"],
  ["penalty", "Penalty"],
  ["free_kick", "Direct free kick"],
  ["not_reported", "Not reported"],
] as const;

const BODY = [
  ["left", "Left foot"],
  ["right", "Right foot"],
  ["header", "Header"],
  ["other", "Other named finish"],
  ["not_named", "Body part not named"],
] as const;

export function AnatomyView() {
  const { basis } = useStatView();
  return (
    <>
      <p className="lede">The finish, the foot and the minute, where the record has them.</p>
      <p className="coverage-note">{anatomy.box.note} Recorded for {anatomy.box.ronaldo} of {int(anatomy.players.ronaldo.goals)} Ronaldo goals and {anatomy.box.messi} of {int(anatomy.players.messi.goals)} Messi goals.</p>
      {basis === "np" ? (
        <p className="stat-note">Non-penalty is on. The penalty row below is the count the switch leaves out. The other rows are unchanged, because a direct free kick is not a penalty.</p>
      ) : null}
      <div className="compare-result">
        {(["ronaldo", "messi"] as PlayerId[]).map((player) => {
          const row = anatomy.players[player];
          const tone = player === "ronaldo" ? "var(--oxblood)" : "var(--slate)";
          return (
            <article key={player} className={`compare-card compare-${player}`}>
              <p className="kicker">{PLAYER_META[player].name}</p>
              <h3>Finish</h3>
              {FINISH.map(([key, label]) => (
                <Bar key={key} label={label} value={basis === "np" && key === "penalty" ? 0 : row.finish[key]} max={row.goals} tone={tone} />
              ))}
              <h3>Body part</h3>
              <p className="stat-note">Named for {int(row.body_named)} of {int(row.goals)} ({share(row.body_named, row.goals)}). Not named for {int(row.body_not_named)} ({share(row.body_not_named, row.goals)}), which are the penalties, direct free kicks and unreported types.</p>
              {BODY.map(([key, label]) => (
                <Bar key={key} label={label} value={row.body[key]} max={row.goals} tone={tone} />
              ))}
              <h3>Minute</h3>
              <p className="stat-note">Minute known for {int(row.minutes_known)} of {int(row.goals)}. Missing: {int(row.minutes_missing)}.</p>
              {row.minute_bands.map((band) => (
                <Bar key={band.band} label={band.band} value={band.goals} max={row.goals} tone={tone} />
              ))}
            </article>
          );
        })}
      </div>
      <MethodNote>{anatomy.definition}</MethodNote>
    </>
  );
}

function share(part: number, whole: number) {
  if (!whole) return "0%";
  return `${((part / whole) * 100).toFixed(1)}%`;
}

function Bar({ label, value, max, tone }: { label: string; value: number; max: number; tone: string }) {
  return (
    <div className="bar-row">
      <span>{label}</span>
      <div className="bar-track"><i style={{ width: `${max ? (value / max) * 100 : 0}%`, background: tone }} /></div>
      <span>{int(value)}</span>
    </div>
  );
}
