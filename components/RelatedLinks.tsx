"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { relatedLinks } from "@/lib/nav";
import { path } from "@/lib/site";

export function RelatedLinks() {
  const links = relatedLinks(usePathname() || "/");
  if (!links.length) return null;
  return (
    <nav className="frame related" aria-labelledby="related-head">
      <h2 id="related-head" className="label">Keep reading</h2>
      <div className="related-grid">
        {links.map((link) => (
          <Link key={link.href} href={path(link.href)} className="related-card">
            <b>{link.label}</b>
            <span>{link.hint}</span>
          </Link>
        ))}
      </div>
    </nav>
  );
}
