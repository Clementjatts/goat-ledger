const FLAGS: [string, string][] = [
  ["Portugal", "🇵🇹"],
  ["Argentina", "🇦🇷"],
  ["Brazil", "🇧🇷"],
  ["Spain", "🇪🇸"],
  ["France", "🇫🇷"],
  ["Italy", "🇮🇹"],
  ["Germany", "🇩🇪"],
  ["England", "🏴󠁧󠁢󠁥󠁮󠁧󠁿"],
  ["Netherlands", "🇳🇱"],
  ["Belgium", "🇧🇪"],
  ["Croatia", "🇭🇷"],
  ["Uruguay", "🇺🇾"],
  ["Mexico", "🇲🇽"],
  ["United States", "🇺🇸"],
  ["Japan", "🇯🇵"],
  ["South Korea", "🇰🇷"],
  ["Morocco", "🇲🇦"],
  ["Egypt", "🇪🇬"],
  ["Saudi Arabia", "🇸🇦"],
  ["Wales", "🏴󠁧󠁢󠁷󠁬󠁳󠁿"],
  ["Scotland", "🏴󠁧󠁢󠁳󠁣󠁴󠁿"],
  ["Republic of Ireland", "🇮🇪"],
  ["Northern Ireland", "🇬🇧"],
  ["Sweden", "🇸🇪"],
  ["Norway", "🇳🇴"],
  ["Denmark", "🇩🇰"],
  ["Poland", "🇵🇱"],
  ["Switzerland", "🇨🇭"],
  ["Austria", "🇦🇹"],
  ["Serbia", "🇷🇸"],
  ["Greece", "🇬🇷"],
  ["Turkey", "🇹🇷"],
  ["Chile", "🇨🇱"],
  ["Colombia", "🇨🇴"],
  ["Ecuador", "🇪🇨"],
  ["Peru", "🇵🇪"],
  ["Paraguay", "🇵🇾"],
  ["Bolivia", "🇧🇴"],
  ["Venezuela", "🇻🇪"],
  ["Nigeria", "🇳🇬"],
  ["Cameroon", "🇨🇲"],
  ["Ghana", "🇬🇭"],
  ["Senegal", "🇸🇳"],
  ["Algeria", "🇩🇿"],
  ["Tunisia", "🇹🇳"],
  ["Australia", "🇦🇺"],
  ["Iran", "🇮🇷"],
  ["Qatar", "🇶🇦"],
  ["Hungary", "🇭🇺"],
  ["Czech Republic", "🇨🇿"],
  ["Slovakia", "🇸🇰"],
  ["Romania", "🇷🇴"],
  ["Bulgaria", "🇧🇬"],
  ["Russia", "🇷🇺"],
  ["Ukraine", "🇺🇦"],
  ["Iceland", "🇮🇸"],
  ["Finland", "🇫🇮"],
  ["China", "🇨🇳"],
  ["South Africa", "🇿🇦"],
  ["Canada", "🇨🇦"],
  ["Costa Rica", "🇨🇷"],
  ["Panama", "🇵🇦"],
  ["Jamaica", "🇯🇲"],
  ["Andorra", "🇦🇩"],
];

export function flagFor(name: string | null | undefined): string | null {
  if (!name) return null;
  const hit = FLAGS.find(([country]) => name === country || name.startsWith(`${country} `));
  return hit ? hit[1] : null;
}

export function monogram(name: string | null | undefined): string {
  if (!name) return "—";
  const clean = name.replace(/\b(FC|CF|SC|AFC|SFC|CP|AC|AS)\b/gi, "").replace(/[^A-Za-z0-9\s-]/g, "").trim();
  const words = clean.split(/[\s-]+/).filter((word) => word.length > 1);
  if (words.length >= 3) return `${words[0][0]}${words[1][0]}${words[2][0]}`.toUpperCase();
  if (words.length === 2) return `${words[0][0]}${words[1].slice(0, 2)}`.toUpperCase();
  return (words[0] || clean || name).slice(0, 3).toUpperCase();
}

export function TeamChip({ name, tone }: { name: string | null | undefined; tone?: "ronaldo" | "messi" }) {
  const flag = flagFor(name);
  const letters = monogram(name);
  return (
    <span className={`chip-team${tone ? ` tone-${tone}` : ""}`} title={name || ""}>
      {flag ? <span className="chip-flag" aria-hidden="true">{flag}</span> : <b>{letters}</b>}
      <span>{name || "—"}</span>
    </span>
  );
}
