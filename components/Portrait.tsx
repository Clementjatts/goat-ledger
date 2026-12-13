import type { PlayerId } from "@/lib/data";

export function Portrait({ player, size = 96 }: { player: PlayerId; size?: number }) {
  return (
    <span className={`medal medal-${player}`} style={{ width: size, height: size }}>
      <img src={`/players/${player}-card-800.webp`} alt="" width={size} height={size} />
    </span>
  );
}
