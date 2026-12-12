const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function prettyDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const [year, month, day] = iso.split("-").map(Number);
  if (!year || !month || !day) return iso;
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

export function score(value: string | null | undefined): string {
  if (!value) return "—";
  const match = value.match(/(\d+)\s*:\s*(\d+)/);
  if (!match) return value;
  return `${match[1]}–${match[2]}`;
}

export function int(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return value.toLocaleString("en-GB");
}

export function num(value: number | null | undefined, digits = 2): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return value.toLocaleString("en-GB", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

export function teamShort(name: string | null | undefined): string {
  if (!name) return "—";
  return name.replace(/\s+FC$/, "").replace(/\s+CF$/, "");
}
