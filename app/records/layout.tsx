import type { Metadata } from "next";
import type { ReactNode } from "react";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Records",
  description: "Record lines from the Wikipedia career-achievements articles, with media listicles left out.",
  alternates: { canonical: "/records/" },
  openGraph: { url: `${SITE_URL}/records/` },
};

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
