"use client";

import { useMemo, useState } from "react";
import { summary } from "@/lib/data";
import { RETRIEVED_ON } from "@/lib/site";

type CardSpec = { id: string; title: string; ronaldo: string; messi: string; source: string };

export default function Page() {
  const cards = useMemo<CardSpec[]>(() => {
    const r = summary.players.ronaldo;
    const m = summary.players.messi;
    return [
      { id: "goals", title: "Top-level career goals", ronaldo: String(r.goals_top_level), messi: String(m.goals_top_level), source: "This ledger · same cut as Wikipedia, 4 Dec 2026" },
      { id: "assists", title: "Top-level assists", ronaldo: String(r.assists_top_level), messi: String(m.assists_top_level), source: "Transfermarkt match feed · scorers not named" },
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
      <div className="share-stage">
        <div>
          <div className="filters" style={{ flexDirection: "column" }}>
            {cards.map((item) => (
              <button key={item.id} className="chip" type="button" aria-pressed={item.id === card.id} onClick={() => setId(item.id)}>{item.title}</button>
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
        <div className="wordmark">The GOAT Ledger</div>
        <div className="diamond" style={{ margin: "18px auto" }} />
        <div className="display" style={{ fontSize: "1.8rem", textAlign: "center" }}>{card.title}</div>
      </div>
      <div className="nums">
        <div><b>{card.ronaldo}</b><div className="label name-ronaldo">Ronaldo</div></div>
        <div><b>{card.messi}</b><div className="label name-messi">Messi</div></div>
      </div>
      <div className="label" style={{ textAlign: "center" }}>{card.source} · {RETRIEVED_ON}</div>
    </div>
  );
}

function download(card: CardSpec) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1080;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.fillStyle = "#0E0D0B";
  ctx.fillRect(0, 0, 1080, 1080);
  ctx.strokeStyle = "#C9A96E";
  ctx.lineWidth = 1;
  ctx.strokeRect(48, 48, 984, 984);
  ctx.fillStyle = "#C9A96E";
  ctx.font = "500 22px Inter Tight, Helvetica, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("THE GOAT LEDGER", 540, 160);
  ctx.beginPath();
  ctx.moveTo(540, 200);
  ctx.lineTo(552, 212);
  ctx.lineTo(540, 224);
  ctx.lineTo(528, 212);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#F2EDE4";
  ctx.font = "500 54px Bodoni Moda, Didot, serif";
  ctx.fillText(card.title, 540, 320);
  ctx.font = "500 180px Bodoni Moda, Didot, serif";
  ctx.fillText(card.ronaldo, 300, 560);
  ctx.fillText(card.messi, 780, 560);
  ctx.font = "500 22px Inter Tight, Helvetica, sans-serif";
  ctx.fillStyle = "#7A1E22";
  ctx.fillText("RONALDO", 300, 620);
  ctx.fillStyle = "#4B6A8A";
  ctx.fillText("MESSI", 780, 620);
  ctx.strokeStyle = "#C9A96E";
  ctx.beginPath();
  ctx.moveTo(540, 430);
  ctx.lineTo(540, 680);
  ctx.stroke();
  ctx.fillStyle = "#C9A96E";
  ctx.font = "400 18px Inter Tight, Helvetica, sans-serif";
  wrapText(ctx, `${card.source}  ·  Data ${RETRIEVED_ON}`, 540, 860, 760);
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
