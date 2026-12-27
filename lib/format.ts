const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export function prettyDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const [year, month, day] = iso.split("-").map(Number);
  if (!year || !month || !day) return iso;
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

export function longDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const [year, month, day] = iso.split("-").map(Number);
  if (!year || !month || !day) return iso;
  return `${day} ${MONTHS_LONG[month - 1]} ${year}`;
}

export function score(value: string | null | undefined): string {
  if (!value) return "—";
  const match = value.match(/(\d+)\s*:\s*(\d+)/);
  if (!match) return value;
  return `${match[1]}–${match[2]}`;
}

const PLURALS: Record<string, string> = {
  goal: "goals",
  assist: "assists",
  appearance: "appearances",
  app: "apps",
  match: "matches",
  meeting: "meetings",
  "hat-trick": "hat-tricks",
  trophy: "trophies",
  title: "titles",
  win: "wins",
  draw: "draws",
  minute: "minutes",
  penalty: "penalties",
  loss: "losses",
  time: "times",
  city: "cities",
  country: "countries",
  unrecorded: "unrecorded",
};

export function noun(count: number | null | undefined, singular: string): string {
  const plural = PLURALS[singular] ?? `${singular}s`;
  return Math.abs(Number(count)) === 1 ? singular : plural;
}

export function pluralise(count: number | null | undefined, singular: string): string {
  if (count === null || count === undefined || Number.isNaN(Number(count))) return `— ${noun(2, singular)}`;
  return `${int(count)} ${noun(count, singular)}`;
}

export function int(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return value.toLocaleString("en-GB");
}

export function num(value: number | null | undefined, digits = 2): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return value.toLocaleString("en-GB", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

/** Same spacing as pluralise, with a leading plus when the change is upward. */
export function signedPlural(count: number, singular: string): string {
  const body = pluralise(Math.abs(count), singular);
  if (count > 0) return `+${body}`;
  if (count < 0) return `−${body}`;
  return body;
}

export function teamShort(name: string | null | undefined): string {
  if (!name) return "—";
  return name.replace(/\s+FC$/, "").replace(/\s+CF$/, "");
}

/** Shot distance, "16.1 m". A goal without one prints a dash. */
export function metres(value: number | null | undefined): string {
  return value == null ? "—" : `${value.toFixed(1)} m`;
}
