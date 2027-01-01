import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BucketExplorer } from "@/components/BucketExplorer";
import { DetailCredit } from "@/components/DetailCredit";
import { MethodNote } from "@/components/MethodNote";
import { int } from "@/lib/format";
import { BUCKET_KINDS, BUCKET_NAME, bucketPath, detailCoverage, loadBuckets, type BucketKind } from "@/lib/goal-details";
import { OG_DEFAULTS, path, SITE_URL } from "@/lib/site";

type Props = { params: Promise<{ kind: string }> };

export const dynamicParams = false;

const isKind = (value: string): value is BucketKind => (BUCKET_KINDS as string[]).includes(value);

const LEDE: Record<BucketKind, string> = {
  goalkeeper: "The goalkeepers each player has scored past, penalties included.",
  stadium: "Every ground where either player has scored.",
  city: "Every city where either player has scored, at any ground.",
  country: "Where the goals were scored, for club and country. This is the country of the ground, not the opponent.",
  manager: "The manager in charge of the scorer’s own team, club or country.",
  shirt: "The number on his back when he scored.",
};

export function generateStaticParams() {
  return BUCKET_KINDS.map((kind) => ({ kind }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { kind } = await params;
  if (!isKind(kind)) return {};
  const title = `Messi and Ronaldo goals by ${BUCKET_NAME[kind].toLowerCase()}`;
  const url = `/goals-by/${kind}/`;
  return {
    title,
    description: LEDE[kind],
    alternates: { canonical: url },
    openGraph: { ...OG_DEFAULTS, url: `${SITE_URL}${url}`, title, description: LEDE[kind] },
  };
}

export default async function Page({ params }: Props) {
  const { kind } = await params;
  if (!isKind(kind)) notFound();
  const { covered, senior } = detailCoverage();
  const rows = loadBuckets()[kind].map((bucket) => ({
    name: kind === "shirt" ? `Number ${bucket.name}` : bucket.name,
    place: [bucket.city, bucket.country].filter(Boolean).join(", "),
    ronaldo: bucket.goals.ronaldo.length,
    messi: bucket.goals.messi.length,
    // One goal needs no page of its own, so it opens the goal.
    href: path(bucket.total > 1 ? bucketPath(bucket) : `/goal/${[...bucket.goals.ronaldo, ...bucket.goals.messi][0].slug}`),
  }));
  return (
    <div className="frame page period-page">
      <nav className="goal-crumbs" aria-label="Breadcrumb">
        <Link href={path("/goals-by")}>Goals by</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{BUCKET_NAME[kind]}</span>
      </nav>
      <div className="section-head"><h1>By {BUCKET_NAME[kind].toLowerCase()}.</h1></div>
      <p className="lede">{LEDE[kind]}</p>
      <nav className="bucket-tabs" aria-label="Goals by">
        {BUCKET_KINDS.map((other) => (
          <Link key={other} href={path(`/goals-by/${other}`)} aria-current={other === kind ? "page" : undefined}>{BUCKET_NAME[other]}</Link>
        ))}
      </nav>
      <BucketExplorer noun={kind === "shirt" ? "number" : kind} rows={rows} paged={kind !== "goalkeeper"} />
      <DetailCredit />
      <MethodNote>{`Covers ${int(covered)} of ${int(senior)} senior goals. A new goal can wait a day or two for its details. Where the source spells a goalkeeper two ways or names the wrong one, we use Transfermarkt’s line-up. Not every match has been checked against it.`}</MethodNote>
    </div>
  );
}
