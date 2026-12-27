"use client";

import { useEffect, useState } from "react";

const key = (slug: string) => `goat-quiz-${slug}`;

// Private browsing can refuse storage. The quiz still works, it just forgets.
export function readBest(slug: string): number {
  try {
    return Number(window.localStorage.getItem(key(slug))) || 0;
  } catch {
    return 0;
  }
}

export function saveBest(slug: string, score: number) {
  try {
    window.localStorage.setItem(key(slug), String(score));
  } catch {
    // Nothing to do.
  }
}

export function QuizBest({ slug }: { slug: string }) {
  const [best, setBest] = useState(0);
  useEffect(() => setBest(readBest(slug)), [slug]);
  return best ? <>. Your best: {best}</> : null;
}
