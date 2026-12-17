import Link from "next/link";
import { PLAYER_META, type PlayerId } from "@/lib/data";
import { path } from "@/lib/site";

export function Portrait({ player, size = 96 }: { player: PlayerId; size?: number }) {
  return (
    <Link href={path(`/profile/${player}`)} className={`medal medal-${player} profile-link`} style={{ width: size, height: size }} aria-label={`${PLAYER_META[player].name} profile`}>
      <img src={`/players/${player}-card-800.webp`} alt="" width={size} height={size} />
    </Link>
  );
}
