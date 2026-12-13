import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { OpponentDetail } from "@/components/OpponentDetail";
import { getOpponentCatalog } from "@/lib/opponent-catalog";
import { OG_DEFAULTS, SITE_URL } from "@/lib/site";

export function generateStaticParams() {
  return getOpponentCatalog().opponents.map((row) => ({ slug: row.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const row = getOpponentCatalog().opponents.find((item) => item.slug === slug);
  if (!row) return {};
  return {
    title: row.name,
    description: `Ronaldo and Messi against ${row.name}: goals, assists and the matches in the logs.`,
    alternates: { canonical: `/opponents/${row.slug}/` },
    openGraph: { ...OG_DEFAULTS, url: `${SITE_URL}/opponents/${row.slug}/` },
  };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const catalog = getOpponentCatalog();
  const row = catalog.opponents.find((item) => item.slug === slug);
  const matches = catalog.matches[slug];
  if (!row || !matches) notFound();
  return <OpponentDetail row={row} matches={matches} />;
}
