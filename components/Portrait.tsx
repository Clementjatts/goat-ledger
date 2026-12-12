import type { PlayerId } from "@/lib/data";

export function Portrait({ player, size = 96 }: { player: PlayerId; size?: number }) {
  return (
    <span className={`medal medal-${player}`} style={{ width: size, height: size }}>
      <img src={`/photos/${player}-medal-v3-320.webp`} alt="" width={size} height={size} />
    </span>
  );
}
