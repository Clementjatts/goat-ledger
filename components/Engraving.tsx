export function Engraving() {
  return (
    <svg className="engraving" viewBox="0 0 220 160" fill="none" stroke="#C9A96E" strokeWidth="0.6" strokeLinecap="round" aria-hidden="true">
      {Array.from({ length: 11 }, (_, index) => (
        <ellipse key={index} cx="108" cy="82" rx={16 + index * 8} ry={9 + index * 4.2} />
      ))}
      <circle cx="156" cy="64" r="22" />
      <path d="M156 42c5 7 8 14 8 22s-3 15-8 22" />
      <path d="M134 64c7-5 14-8 22-8s15 3 22 8" />
    </svg>
  );
}
