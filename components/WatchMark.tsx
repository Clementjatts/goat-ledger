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

export function WatchMark({ watch }: { watch: Watch }) {
  if (watch.kind !== "video" || !watch.url) {
    return (
      <span className="watch-mark is-none">
        <span className="watch-none" aria-label="No verified video for this match">No verified video</span>
      </span>
    );
  }
  const tip = [watch.label, watch.title, watch.evidence].filter(Boolean).join(" · ");
  const premier = watch.url.includes("premierleague.com");
  const tier = watch.tier || 4;
  return (
    <span className="watch-mark">
      <a className="watch" href={watch.url} target="_blank" rel="noopener noreferrer" title={tip || undefined}>
        Watch ▸
      </a>
      {watch.chip ? (
        <span className={`source-chip tier-${tier}`} title={watch.tier_label || undefined}>{watch.chip}</span>
      ) : null}
      {watch.label ? <span className="watch-label">{watch.label}</span> : null}
      {premier ? (
        <span className="watch-hint">A free premierleague.com account may be needed</span>
      ) : null}
    </span>
  );
}
