import Link from "next/link";
import { PHOTO_CREDITS } from "@/lib/credits";
import { path, RETRIEVED_ON } from "@/lib/site";

export function Footer() {
  return (
    <footer className="frame site-footer">
      <span>The GOAT Ledger</span>
      <span>Retrieved {RETRIEVED_ON}</span>
      <nav aria-label="More">
        <Link className="text-link" href={path("/compare")}>Comparison</Link>
        {" · "}
        <Link className="text-link" href={path("/race")}>Race</Link>
        {" · "}
        <Link className="text-link" href={path("/anatomy")}>Anatomy</Link>
        {" · "}
        <Link className="text-link" href={path("/honours")}>Honours</Link>
        {" · "}
        <Link className="text-link" href={path("/road-to-1000")}>Road to 1,000</Link>
        {" · "}
        <Link className="text-link" href={path("/head-to-head")}>Head to head</Link>
        {" · "}
        <Link className="text-link" href={path("/trophies")}>Trophies</Link>
        {" · "}
        <Link className="text-link" href={path("/big-games")}>Big games</Link>
        {" · "}
        <Link className="text-link" href={path("/charts")}>Charts</Link>
        {" · "}
        <Link className="text-link" href={path("/multi-goal-games")}>Multi-goal games</Link>
        {" · "}
        <Link className="text-link" href={path("/cards")}>Share cards</Link>
      </nav>
      <p className="photo-credit">
        {PHOTO_CREDITS.map((credit, index) => (
          <span key={credit.title}>
            {index > 0 ? " " : null}
            “{credit.title}” by {credit.author},{" "}
            <a href={credit.licenceHref}>{credit.licence}</a>
            {" "}(<a href={credit.licenceHref}>{credit.licenceHref}</a>), via Wikimedia Commons, duotone applied.
          </span>
        ))}
        {" "}Derivatives of CC BY-SA photographs are shared under CC BY-SA.
      </p>
    </footer>
  );
}
