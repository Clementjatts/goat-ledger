import type { Metadata } from "next";
import { PeriodPage, periodMetadata, periodParams } from "@/components/PeriodPage";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return periodParams("year");
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return periodMetadata("year", (await params).slug);
}

export default async function Page({ params }: Props) {
  return <PeriodPage kind="year" slug={(await params).slug} />;
}
