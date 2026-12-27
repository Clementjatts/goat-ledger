/** A small table: one name and a few figures a row. The last figure stands out. */
export function StatLines({ caption, head, rows }: { caption: string; head: string[]; rows: (string | number)[][] }) {
  return (
    <table className="period-comps">
      <caption className="sr-only">{caption}</caption>
      <thead><tr>{head.map((text) => <th key={text} scope="col">{text}</th>)}</tr></thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row[0]}>
            <th scope="row">{row[0]}</th>
            {row.slice(1).map((value, at) => <td key={head[at + 1]}>{at === row.length - 2 ? <b>{value}</b> : value}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
