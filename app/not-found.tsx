import type { Metadata } from "next";
import Link from "next/link";
import { path } from "@/lib/site";

export const metadata: Metadata = { title: "Off target" };

export default function NotFound() {
  return (
    <div className="frame page off-target">
      <img src="/brand/crest-simple.svg" alt="" width={88} height={88} />
      <p className="kicker">404</p>
      <h1>Off target.</h1>
      <p className="lede">That page is not in the ledger.</p>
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
