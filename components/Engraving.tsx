export function Engraving() {
  return (
    <svg className="engraving" viewBox="0 0 260 180" fill="none" stroke="#C9A96E" strokeWidth="0.8" aria-hidden="true">
      {Array.from({ length: 8 }, (_, index) => (
        <ellipse key={index} cx="150" cy="96" rx={28 + index * 8} ry={16 + index * 4} opacity={0.55 - index * 0.04} />
      ))}
      <circle cx="188" cy="78" r="34" />
      <path d="M188 44c8 10 12 20 12 34s-4 24-12 34M154 78c10-8 22-12 34-12s24 4 34 12M166 58c14 6 28 8 44 4M166 98c14-6 28-8 44-4" />
      <path d="M46 118c18-4 28-16 34-28 6-14 18-22 34-24 8 10 10 22 6 34-6 16-22 26-40 30-16 4-28 2-34-12z" />
      <path d="M78 92c8 6 14 16 14 28M96 78c6 10 8 22 4 36M58 112h28M70 70c10 2 16 8 18 16" />
      <path d="M40 124c20 8 48 10 78 2" />
    </svg>
  );
}
