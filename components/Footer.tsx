import Link from "next/link";
import { NAV_GROUPS } from "@/lib/nav";
import { path, RETRIEVED_ON } from "@/lib/site";

export function Footer() {
  return (
    <footer className="frame site-footer">
      <span>The GOAT Ledger</span>
      <span>Retrieved {RETRIEVED_ON}</span>
      <nav className="footer-nav" aria-label="All pages">
        {NAV_GROUPS.map((group) => (
          <div key={group.id}>
            <p className="footer-head">{group.label}</p>
            <ul>
              {group.links.map((link) => (
                <li key={link.href}><Link className="text-link" href={path(link.href)}>{link.label}</Link></li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <p className="photo-credit">Player illustrations, including the legend portraits, are AI-generated artwork. The GOAT Ledger is not affiliated with the players.</p>
    </footer>
  );
}
