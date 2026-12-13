"use client";

import Link from "next/link";
import { useEffect } from "react";
import { ShareControl } from "@/components/ShareControl";

export function HatTrickRedirect() {
  useEffect(() => {
    window.location.replace("/multi-goal-games/#hat-tricks");
  }, []);

  return (
    <div className="frame page">
      <div className="section-head">
        <p className="kicker">Hat-tricks</p>
        <ShareControl cardId="hat-tricks" pathname="/hat-tricks" />
      </div>
      <p className="lede">Exactly three goals in a match. That list now lives with the braces and the four-goal games.</p>
      <p><Link className="watch" href="/multi-goal-games/#hat-tricks">Open hat-tricks ▸</Link></p>
    </div>
  );
}
