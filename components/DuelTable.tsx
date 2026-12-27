import { int } from "@/lib/format";

export type DuelLine = {
  label: string;
  /** Null when the figure does not apply to that player. */
  ronaldo: number | null;
  messi: number | null;
  show?: (value: number) => string;
  lowWins?: boolean;
  neutral?: boolean;
};

function Line({ line }: { line: DuelLine }) {
  const show = line.show ?? int;
  const { ronaldo, messi } = line;
  const known = [ronaldo, messi].filter((value) => value != null);
  const top = Math.max(...known, 0);
  // The better figure gets the longer bar, so a low one fills it when low wins.
  const width = (own: number | null) => {
    if (own == null || !top) return 0;
    return line.lowWins ? (Math.min(...known) / own) * 100 : (own / top) * 100;
  };
  const leads = (own: number | null, other: number | null) =>
    !line.neutral && own != null && other != null && own !== other && (line.lowWins ? own < other : own > other);
  const cell = (player: "ronaldo" | "messi", own: number | null, other: number | null) => (
    <td className={`period-duel-side is-${player}${leads(own, other) ? " is-lead" : ""}`}>
      <b>{own == null ? "—" : show(own)}</b>
      <i aria-hidden="true"><span style={{ width: `${width(own)}%` }} /></i>
    </td>
  );
  return (
    <tr>
      {cell("ronaldo", ronaldo, messi)}
      <th scope="row">{line.label}</th>
      {cell("messi", messi, ronaldo)}
    </tr>
  );
}

/** Ronaldo on the left, Messi on the right, the label between them. */
export function DuelTable({ caption, lines }: { caption: string; lines: DuelLine[] }) {
  return (
    <table className="period-duel">
      <caption className="sr-only">{caption}</caption>
      <thead><tr><th scope="col" className="name-ronaldo">Ronaldo</th><td /><th scope="col" className="name-messi">Messi</th></tr></thead>
      <tbody>{lines.map((line) => <Line key={line.label} line={line} />)}</tbody>
    </table>
  );
}
