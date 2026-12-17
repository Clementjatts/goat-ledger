export type Watch = {
  kind: "video" | "none";
  url: string | null;
  label: string;
  chip?: string | null;
  tier?: number | null;
  tier_label?: string | null;
  title?: string | null;
  evidence?: string | null;
  access_note?: string | null;
  clip_type?: string | null;
};

function watchTip(watch: Watch, premier: boolean): string {
  const account = premier ? "A free premierleague.com account may be needed" : "";
  return [watch.label, watch.title, watch.evidence, watch.access_note, account].filter(Boolean).join(" · ");
}

export function WatchMark({ watch }: { watch: Watch }) {
  if (watch.kind !== "video" || !watch.url) {
    return (
      <span className="watch-mark is-none">
        <span className="watch-none" aria-label="No verified video for this match">No verified video</span>
      </span>
    );
  }
  const premier = watch.url.includes("premierleague.com");
  const tier = watch.tier || 4;
  const tip = watchTip(watch, premier);
  return (
    <span className="watch-mark">
      <a className="watch" href={watch.url} target="_blank" rel="noopener noreferrer" title={tip || undefined}>
        Watch ▸
      </a>
      {watch.chip ? (
        <span className={`source-chip tier-${tier}`} title={watch.tier_label || watch.chip}>{watch.chip}</span>
      ) : null}
    </span>
  );
}
