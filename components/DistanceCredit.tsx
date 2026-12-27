/** Credit for the shot distances and positions, shown wherever they appear. */
export function DistanceCredit() {
  return (
    <p className="stat-note distance-credit">
      {"Distance is from where the shot was struck to the centre of the goal, in metres. Distances and shot positions: "}
      <a href="https://www.messivsronaldo.app/">messivsronaldo.app</a>
      {" and "}
      <a href="https://github.com/statsbomb/open-data">StatsBomb Open Data</a>
      {". Penalties are set at 11 m. Youth and reserve goals have neither."}
    </p>
  );
}
