import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DetailCredit } from "@/components/DetailCredit";
import { GoalLinks } from "@/components/GoalLinks";
import { PLAYER_META, PLAYER_ORDER } from "@/lib/data";
import { int, noun, pluralise, prettyDate } from "@/lib/format";
import { BUCKET_KINDS, BUCKET_NAME, bucketPath, bucketTitle, loadBuckets, type Bucket } from "@/lib/goal-details";
import { OG_DEFAULTS, path, SITE_URL } from "@/lib/site";

type Props = { params: Promise<{ kind: string; slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return BUCKET_KINDS.flatMap((kind) => loadBuckets()[kind].filter((bucket) => bucket.total > 1).map(({ slug }) => ({ kind, slug })));
}

function find(kind: string, slug: string): Bucket | undefined {
  return loadBuckets()[kind as Bucket["kind"]]?.find((bucket) => bucket.slug === slug);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { kind, slug } = await params;
  const bucket = find(kind, slug);
  if (!bucket) return {};
  const title = bucketTitle(bucket);
  const line = PLAYER_ORDER.map((player) => `${PLAYER_META[player].short} ${pluralise(bucket.goals[player].length, "goal")}`).join(", ");
  const description = `${title}: ${line}. Every one listed with date, opponent and minute.`;
  const url = `${bucketPath(bucket)}/`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { ...OG_DEFAULTS, url: `${SITE_URL}${url}`, title, description },
    twitter: { card: "summary_large_image", title, description, images: OG_DEFAULTS.images },
  };
}

function Place({ bucket }: { bucket: Bucket }) {
  const link = (kind: "city" | "country", name: string | null) => {
    if (!name) return null;
    const to = loadBuckets()[kind].find((row) => row.name === name && (kind === "country" || row.country === bucket.country));
    return to && to.total > 1 ? <Link href={path(bucketPath(to))}>{name}</Link> : name;
  };
  if (!bucket.country) return null;
  return <p className="period-teams bucket-place">{bucket.city ? <>{link("city", bucket.city)}, </> : null}{link("country", bucket.country)}</p>;
}

export default async function Page({ params }: Props) {
  const { kind, slug } = await params;
  const bucket = find(kind, slug);
  if (!bucket) notFound();
  return (
    <div className="frame page period-page">
      <nav className="goal-crumbs" aria-label="Breadcrumb">
        <Link href={path("/goals-by")}>Goals by</Link>
        <span aria-hidden="true">/</span>
        <Link href={path(`/goals-by/${bucket.kind}`)}>{BUCKET_NAME[bucket.kind]}</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{bucket.name}</span>
      </nav>
      <div className="bucket-head">
        <h1>{bucketTitle(bucket)}</h1>
        <Place bucket={bucket} />
      </div>
      <div className="period-sides">
        {PLAYER_ORDER.map((player) => {
          const goals = bucket.goals[player];
          const name = PLAYER_META[player].short;
          const penalties = goals.filter((goal) => goal.penalty).length;
          const first = goals[0];
          const last = goals[goals.length - 1];
          return (
            <section key={player} className={`dash-card ${player} period-side`} aria-label={name}>
              <h2 className={`name-${player}`}>{name}</h2>
              {goals.length ? (
                <>
                  <p className="bucket-score"><b>{int(goals.length)}</b>{noun(goals.length, "goal")}{penalties ? `, including ${pluralise(penalties, "penalty")}` : ""}</p>
                  <p className="period-teams">{goals.length > 1 ? `${prettyDate(first.date)} to ${prettyDate(last.date)}` : prettyDate(first.date)}</p>
                  {goals.length > 30 ? (
                    <details className="period-goals"><summary>All {int(goals.length)} goals</summary><GoalLinks goals={goals} paged={bucket.kind !== "goalkeeper"} /></details>
                  ) : <GoalLinks goals={goals} paged={bucket.kind !== "goalkeeper"} />}
                </>
              ) : <p className="stat-note">No goals.</p>}
            </section>
          );
        })}
      </div>
      <DetailCredit />
    </div>
  );
}
