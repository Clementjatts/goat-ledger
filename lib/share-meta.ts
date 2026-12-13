import type { Metadata } from "next";

export function withCard(meta: Metadata, id: string, alt: string): Metadata {
  const image = { url: `/og/${id}.png`, width: 1200, height: 675, alt };
  const twitter = meta.twitter && typeof meta.twitter === "object" ? meta.twitter : {};
  return {
    ...meta,
    openGraph: { ...(meta.openGraph ?? {}), images: [image] },
    twitter: { ...twitter, card: "summary_large_image", images: [image.url] },
  };
}
