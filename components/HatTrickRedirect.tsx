"use client";

import Link from "next/link";
import { useEffect } from "react";

export function HatTrickRedirect() {
  useEffect(() => {
    window.location.replace("/multi-goal-games/#hat-tricks");
  }, []);

  return (
    <div className="frame page">
      <p className="kicker">Hat-tricks</p>
      <p className="lede">Exactly three goals in a match. That list now lives with the braces and the four-goal games.</p>
      <p><Link className="watch" href="/multi-goal-games/#hat-tricks">Open hat-tricks ▸</Link></p>
    </div>
  );
}
