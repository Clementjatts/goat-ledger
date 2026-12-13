"use client";

import { useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import cards from "@/data/generated/share-cards.json";
import { tweetIntent } from "@/lib/share-cards";
import { path, SITE_URL } from "@/lib/site";

type Card = (typeof cards)[number];

const POPOVER_Z = 240;

export function ShareControl({ cardId, pathname }: { cardId: string; pathname: string }) {
  const card = (cards as Card[]).find((item) => item.id === cardId);
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [box, setBox] = useState<{ top: number; left: number } | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();

  useLayoutEffect(() => {
    if (!open) return undefined;
    const place = () => {
      const button = buttonRef.current;
      const panel = panelRef.current;
      if (!button) return;
      const rect = button.getBoundingClientRect();
      const width = panel?.offsetWidth ?? 220;
      const height = panel?.offsetHeight ?? 168;
      let left = rect.left;
      if (left + width > window.innerWidth - 12) left = Math.max(12, window.innerWidth - width - 12);
      let top = rect.bottom + 8;
      if (top + height > window.innerHeight - 8) top = Math.max(8, rect.top - height - 8);
      setBox({ top, left });
    };
    place();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    const onPointer = (event: MouseEvent) => {
      const target = event.target as Node;
      if (buttonRef.current?.contains(target) || panelRef.current?.contains(target)) return;
      setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("mousedown", onPointer);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mousedown", onPointer);
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open]);

  if (!card) return null;
  const pageUrl = `${SITE_URL}${path(pathname)}`;
  const intent = tweetIntent(card.tweet, pageUrl);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(pageUrl);
    } catch {
      const input = document.createElement("textarea");
      input.value = pageUrl;
      document.body.appendChild(input);
      input.select();
      document.execCommand("copy");
      input.remove();
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  const panel = open ? (
    <div
      ref={panelRef}
      className="share-popover"
      role="dialog"
      aria-labelledby={titleId}
      style={{ position: "fixed", zIndex: POPOVER_Z, top: box?.top ?? -9999, left: box?.left ?? 12 }}
    >
      <p id={titleId} className="share-popover-title">{card.title}</p>
      <a href={card.image} download={`the-goat-ledger-${card.id}.png`}>Download card</a>
      <button type="button" onClick={copyLink}>{copied ? "Link copied" : "Copy link"}</button>
      <a href={intent} target="_blank" rel="noopener noreferrer">Post on X</a>
    </div>
  ) : null;

  return (
    <div className="share-control">
      <button
        ref={buttonRef}
        type="button"
        className="share-button"
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen((value) => !value)}
      >
        Share
        <span className="sr-only"> {card.title}</span>
      </button>
      {typeof document !== "undefined" && panel ? createPortal(panel, document.body) : null}
    </div>
  );
}
