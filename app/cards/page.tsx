"use client";

import { useMemo, useState } from "react";
import { Portrait } from "@/components/Portrait";
import { summary } from "@/lib/data";
import { RETRIEVED_ON } from "@/lib/site";

type Focus = "ronaldo" | "messi";
type CardSpec = { id: string; title: string; ronaldo: string; messi: string; source: string; focus?: Focus };

export default function Page() {
  const cards = useMemo<CardSpec[]>(() => {
    const r = summary.players.ronaldo;
    const m = summary.players.messi;
    return [
      { id: "goals", title: "Top-level career goals", ronaldo: String(r.goals_top_level), messi: String(m.goals_top_level), source: "This ledger · same cut as Wikipedia, 4 Dec 2026" },
      { id: "ronaldo", title: "Top-level career goals", ronaldo: String(r.goals_top_level), messi: "", source: "This ledger · same cut as Wikipedia, 4 Dec 2026", focus: "ronaldo" },
      { id: "messi", title: "Top-level career goals", ronaldo: "", messi: String(m.goals_top_level), source: "This ledger · same cut as Wikipedia, 4 Dec 2026", focus: "messi" },
      { id: "assists", title: "Top-level assists", ronaldo: String(r.assists_top_level), messi: String(m.assists_top_level), source: "Transfermarkt match feed" },
      { id: "apps", title: "Top-level appearances", ronaldo: r.appearances_top_level.toLocaleString("en-GB"), messi: m.appearances_top_level.toLocaleString("en-GB"), source: "Transfermarkt · matches played" },
      { id: "ucl", title: "Champions League goals", ronaldo: String(summary.big_games.ronaldo.ucl.goals), messi: String(summary.big_games.messi.ucl.goals), source: "Transfermarkt goal log" },
      { id: "wc", title: "World Cup goals", ronaldo: String(summary.big_games.ronaldo.world_cup.goals), messi: String(summary.big_games.messi.world_cup.goals), source: "Transfermarkt · FIFA World Cup finals" },
      { id: "ballon", title: "Ballon d’Or", ronaldo: "5", messi: "8", source: "Wikipedia honours sections" },
    ];
  }, []);
  const [id, setId] = useState(cards[0].id);
  const card = cards.find((item) => item.id === id) ?? cards[0];

  return (
    <div className="frame page">
      <p className="kicker">Share cards</p>
      <div className="section-head"><h2>A card with the source still on it.</h2></div>
      <div className="share-grid">
        {cards.slice(0, 4).map((item) => <Preview key={item.id} card={item} />)}
      </div>
      <div className="share-stage">
        <div>
          <div className="filters" style={{ flexDirection: "column" }}>
            {cards.map((item) => (
              <button key={item.id} className="chip" type="button" aria-pressed={item.id === card.id} onClick={() => setId(item.id)}>
                {item.focus ? `${item.focus === "ronaldo" ? "Ronaldo" : "Messi"} · ` : ""}{item.title}
              </button>
            ))}
          </div>
          <button className="chip" type="button" style={{ marginTop: 12 }} onClick={() => download(card)}>Download PNG</button>
        </div>
        <Preview card={card} />
      </div>
    </div>
  );
}

function Preview({ card }: { card: CardSpec }) {
  return (
    <div className="share-preview" aria-label="Card preview">
      <div>
        <img
          className="share-mark"
          src="/brand/crest-simple.svg"
          alt=""
          width={56}
          height={56}
        />
        <div className="wordmark">The GOAT Ledger</div>
        <div className="display" style={{ fontSize: "1.8rem", textAlign: "center", marginTop: 16 }}>{card.title}</div>
      </div>
      {card.focus ? (
        <div className="nums solo">
          <Portrait player={card.focus} size={120} />
          <div>
            <b>{card.focus === "ronaldo" ? card.ronaldo : card.messi}</b>
            <div className={card.focus === "ronaldo" ? "label name-ronaldo" : "label name-messi"}>{card.focus === "ronaldo" ? "Ronaldo" : "Messi"}</div>
          </div>
        </div>
      ) : (
        <div className="nums">
          <div>
            <Portrait player="ronaldo" size={72} />
            <b>{card.ronaldo}</b>
            <div className="label name-ronaldo">Ronaldo</div>
          </div>
          <div>
            <Portrait player="messi" size={72} />
            <b>{card.messi}</b>
            <div className="label name-messi">Messi</div>
          </div>
        </div>
      )}
      <div className="label" style={{ textAlign: "center" }}>{card.source} · {RETRIEVED_ON}</div>
    </div>
  );
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(src));
    image.src = src;
  });
}

function circle(ctx: CanvasRenderingContext2D, image: HTMLImageElement, x: number, y: number, radius: number) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.clip();
  ctx.drawImage(image, x - radius, y - radius, radius * 2, radius * 2);
  ctx.restore();
  ctx.beginPath();
  ctx.arc(x, y, radius + 8, 0, Math.PI * 2);
  ctx.strokeStyle = "#C9A96E";
  ctx.lineWidth = 2;
  ctx.stroke();
}

async function download(card: CardSpec) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1080;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const [mark, ronaldo, messi] = await Promise.all([
    loadImage("/brand/gl-mark-256.png"),
    loadImage("/photos/ronaldo-medal-v3-320.webp"),
    loadImage("/photos/messi-medal-v3-320.webp"),
  ]);
  ctx.fillStyle = "#0E0D0B";
  ctx.fillRect(0, 0, 1080, 1080);
  ctx.strokeStyle = "#C9A96E";
  ctx.lineWidth = 1;
  ctx.strokeRect(48, 48, 984, 984);
  ctx.drawImage(mark, 456, 78, 168, 168);
  ctx.fillStyle = "#C9A96E";
  ctx.font = "500 22px Inter Tight, Helvetica, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("THE GOAT LEDGER", 540, 290);
  ctx.fillStyle = "#F2EDE4";
  ctx.font = "500 48px Bodoni Moda, Didot, serif";
  ctx.fillText(card.title, 540, 360);
  if (card.focus) {
    const image = card.focus === "ronaldo" ? ronaldo : messi;
    circle(ctx, image, 540, 560, 110);
    ctx.fillStyle = "#F2EDE4";
    ctx.font = "500 120px Bodoni Moda, Didot, serif";
    ctx.fillText(card.focus === "ronaldo" ? card.ronaldo : card.messi, 540, 780);
    ctx.font = "500 22px Inter Tight, Helvetica, sans-serif";
    ctx.fillStyle = card.focus === "ronaldo" ? "#7A1E22" : "#4B6A8A";
    ctx.fillText(card.focus === "ronaldo" ? "RONALDO" : "MESSI", 540, 820);
  } else {
    circle(ctx, ronaldo, 300, 500, 64);
    circle(ctx, messi, 780, 500, 64);
    ctx.fillStyle = "#F2EDE4";
    ctx.font = "500 140px Bodoni Moda, Didot, serif";
    ctx.fillText(card.ronaldo, 300, 700);
    ctx.fillText(card.messi, 780, 700);
    ctx.font = "500 22px Inter Tight, Helvetica, sans-serif";
    ctx.fillStyle = "#7A1E22";
    ctx.fillText("RONALDO", 300, 748);
    ctx.fillStyle = "#4B6A8A";
    ctx.fillText("MESSI", 780, 748);
    ctx.strokeStyle = "#C9A96E";
    ctx.beginPath();
    ctx.moveTo(540, 460);
    ctx.lineTo(540, 760);
    ctx.stroke();
  }
  ctx.fillStyle = "#C9A96E";
  ctx.font = "400 18px Inter Tight, Helvetica, sans-serif";
  wrapText(ctx, `${card.source}  ·  Data ${RETRIEVED_ON}`, 540, 900, 760);
  const link = document.createElement("a");
  link.href = canvas.toDataURL("image/png");
  link.download = `goat-ledger-${card.id}.png`;
  link.click();
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, max: number) {
  const words = text.split(" ");
  let line = "";
  const lines: string[] = [];
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > max) {
      lines.push(line);
      line = word;
    } else line = trial;
  }
  if (line) lines.push(line);
  lines.forEach((row, index) => ctx.fillText(row, x, y + index * 28));
}
