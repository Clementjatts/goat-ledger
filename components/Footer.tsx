import Link from "next/link";
import { path, RETRIEVED_ON } from "@/lib/site";

export function Footer() {
  return (
    <footer className="frame site-footer">
      <span>The GOAT Ledger</span>
      <span>Retrieved {RETRIEVED_ON}</span>
      <nav aria-label="More">
        <Link className="text-link" href={path("/big-games")}>Big games</Link>
        {" · "}
        <Link className="text-link" href={path("/charts")}>Charts</Link>
        {" · "}
        <Link className="text-link" href={path("/multi-goal-games")}>Multi-goal games</Link>
        {" · "}
        <Link className="text-link" href={path("/cards")}>Share cards</Link>
      </nav>
    </footer>
  );
}
