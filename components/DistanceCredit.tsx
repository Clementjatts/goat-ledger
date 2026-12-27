/** Credit for the shot distances, shown wherever they appear. */
export function DistanceCredit() {
  return (
    <p className="stat-note distance-credit">
      {"Distance is from where the shot was struck to the centre of the goal, in metres. Data: "}
      <a href="https://www.messivsronaldo.app/">messivsronaldo.app</a>
      {" and "}
      <a href="https://github.com/statsbomb/open-data">StatsBomb Open Data</a>
      {". Penalties are set at 11 m. Youth and reserve goals have no distance."}
    </p>
  );
}
