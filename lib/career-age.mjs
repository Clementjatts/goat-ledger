const DAY = 86400000;

export function daysBetween(from, to) {
  const [fy, fm, fd] = from.split("-").map(Number);
  const [ty, tm, td] = to.split("-").map(Number);
  return Math.round((Date.UTC(ty, tm - 1, td) - Date.UTC(fy, fm - 1, fd)) / DAY);
}

export function dateAtAge(dob, years, days) {
  const [y, m, d] = dob.split("-").map(Number);
  return new Date(Date.UTC(y + years, m - 1, d) + days * DAY).toISOString().slice(0, 10);
}

export function ageParts(dob, on) {
  const totalDays = daysBetween(dob, on);
  if (totalDays < 0) return { years: 0, days: 0, totalDays };
  let years = Number(on.slice(0, 4)) - Number(dob.slice(0, 4));
  if (on < dateAtAge(dob, years, 0)) years -= 1;
  const days = daysBetween(dateAtAge(dob, years, 0), on);
  return { years, days, totalDays };
}

export function ageIndex(years, days) {
  return years * 366 + days;
}

export function splitIndex(index) {
  return { years: Math.floor(index / 366), days: index % 366 };
}

export function formatAge(years, days) {
  return `${years}y ${days}d`;
}

export function londonISO(now) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/London",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function careerCurve(rows) {
  const sorted = [...rows].sort((a, b) => String(a.date).localeCompare(String(b.date)));
  let goals = 0;
  let nonPenalty = 0;
  let assists = 0;
  let appearances = 0;
  return sorted.map((row) => {
    goals += Number(row.goals) || 0;
    nonPenalty += Number(row.non_penalty) || 0;
    assists += Number(row.assists) || 0;
    appearances += 1;
    return {
      date: row.date,
      goals,
      nonPenalty,
      assists,
      appearances,
      country: Boolean(row.country),
      competition: row.competition || null,
    };
  });
}

export function withAge(curve, dob) {
  return curve.map((point) => {
    const age = ageParts(dob, point.date);
    return { ...point, years: age.years, days: age.days, index: ageIndex(age.years, age.days) };
  });
}

export function buildCurves(players, dobs) {
  return {
    ronaldo: withAge(careerCurve(players.ronaldo), dobs.ronaldo),
    messi: withAge(careerCurve(players.messi), dobs.messi),
  };
}

export function valueOn(curve, date, key) {
  let value = 0;
  for (const point of curve) {
    if (point.date > date) break;
    value = point[key];
  }
  return value;
}

export function lookup(curve, dob, years, days, asOf, key) {
  const on = dateAtAge(dob, years, days);
  if (!curve.length) return { value: null, on, status: "empty" };
  if (on > asOf) return { value: null, on, status: "ahead" };
  if (on < curve[0].date) return { value: 0, on, status: "before" };
  const value = valueOn(curve, on, key);
  if (on > curve[curve.length - 1].date) return { value, on, status: "held" };
  return { value, on, status: "recorded" };
}

export function leadAt(left, right) {
  if (left == null && right == null) return "none";
  if (left == null) return "messi";
  if (right == null) return "ronaldo";
  if (left === right) return "level";
  return left > right ? "ronaldo" : "messi";
}

export function leadSegments(left, right, dobLeft, dobRight, fromIndex, toIndex, key, asOf) {
  if (toIndex <= fromIndex) return [];
  const marks = new Set([fromIndex, toIndex]);
  for (const point of left) {
    if (point.index >= fromIndex && point.index <= toIndex) marks.add(point.index);
  }
  for (const point of right) {
    if (point.index >= fromIndex && point.index <= toIndex) marks.add(point.index);
  }
  const indexes = [...marks].sort((a, b) => a - b);
  const segments = [];
  for (let i = 0; i < indexes.length - 1; i += 1) {
    const index = indexes[i];
    const { years, days } = splitIndex(index);
    const leader = leadAt(
      lookup(left, dobLeft, years, days, asOf, key).value,
      lookup(right, dobRight, years, days, asOf, key).value,
    );
    const previous = segments[segments.length - 1];
    if (previous && previous.leader === leader) previous.toIndex = indexes[i + 1];
    else segments.push({ fromIndex: index, toIndex: indexes[i + 1], leader });
  }
  return segments;
}

export function readoutLine(label, ronaldoText, messiText) {
  return `At ${label}: Ronaldo ${ronaldoText}, Messi ${messiText}`;
}
