import type { Metadata } from "next";
import Link from "next/link";
import { path } from "@/lib/site";

export const metadata: Metadata = { title: "Off target" };

export default function NotFound() {
  return (
    <div className="frame page off-target">
      <svg className="goal-net" viewBox="0 0 360 180" aria-hidden="true">
        <path d="M40 150 V40 H320 V150" fill="none" stroke="#F6AE00" strokeWidth="4" />
        <path d="M70 40 V150 M110 40 V150 M150 40 V150 M190 40 V150 M230 40 V150 M270 40 V150 M40 70 H320 M40 110 H320" fill="none" stroke="#00D8F6" strokeOpacity="0.35" />
        <circle cx="180" cy="96" r="10" fill="none" stroke="#F2F5F8" />
      </svg>
      <p className="kicker">404</p>
      <h1>404</h1>
      <p className="lede">Off target. That page is not in the ledger.</p>
      <p>
        <Link className="watch" href={path("/")}>Ledger</Link>
        {" · "}
        <Link className="watch" href={path("/goals/ronaldo")}>Goals</Link>
        {" · "}
        <Link className="watch" href={path("/compare")}>Compare</Link>
        {" · "}
        <Link className="watch" href={path("/road-to-1000")}>Road to 1,000</Link>
      </p>
    </div>
  );
}
