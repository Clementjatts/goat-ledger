"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { readBest, saveBest } from "@/components/QuizBest";
import { pluralise } from "@/lib/format";
import { judge, type Keys } from "@/lib/quiz-match";
import { SITE_URL } from "@/lib/site";

export type BoardAnswer = { name: string; count: number; href: string | null; keys: Keys };
type Props = { slug: string; title: string; unit: "goal" | "assist"; minutes: number; answers: BoardAnswer[] };
type Phase = "ready" | "playing" | "over";

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

export function QuizBoard({ slug, title, unit, minutes, answers }: Props) {
  const total = minutes * 60;
  const [phase, setPhase] = useState<Phase>("ready");
  const [found, setFound] = useState<ReadonlySet<number>>(new Set());
  const [text, setText] = useState("");
  const [left, setLeft] = useState(total);
  const [note, setNote] = useState("");
  const [best, setBest] = useState(0);
  const [shared, setShared] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const deadline = useRef(0);
  const keys = answers.map((answer) => answer.keys);

  useEffect(() => setBest(readBest(slug)), [slug]);

  const finish = useCallback((score: number, seconds: number) => {
    setPhase("over");
    setLeft(seconds);
    setText("");
    setNote("");
    input.current?.blur();
    if (score > readBest(slug)) {
      saveBest(slug, score);
      setBest(score);
    }
  }, [slug]);

  // Counts to a fixed end time, so a phone that sleeps or switches app can't stop the clock.
  useEffect(() => {
    if (phase !== "playing") return undefined;
    const tick = () => {
      const seconds = Math.max(0, Math.ceil((deadline.current - Date.now()) / 1000));
      if (seconds === 0) finish(found.size, 0);
      else setLeft(seconds);
    };
    const timer = window.setInterval(tick, 250);
    return () => window.clearInterval(timer);
  }, [phase, found, finish]);

  const start = () => {
    deadline.current = Date.now() + total * 1000;
    setFound(new Set());
    setLeft(total);
    setNote("");
    setShared("");
    setText("");
    setPhase("playing");
    // Focus inside the tap, or iPhones won't open the keyboard.
    input.current?.focus();
  };

  const answer = (guess: string, entered: boolean) => {
    if (phase !== "playing" || !guess.trim()) return;
    if (Date.now() >= deadline.current) return finish(found.size, 0);
    const verdict = judge(guess, keys, found, entered);
    if (verdict.kind === "hit") {
      const { name, count } = answers[verdict.index];
      if (found.has(verdict.index)) {
        if (!entered) return;
        setNote(`You already have ${name}.`);
        setText("");
        return;
      }
      const next = new Set(found).add(verdict.index);
      setFound(next);
      setText("");
      setNote(`${name}, ${pluralise(count, unit)}.`);
      if (next.size === answers.length) finish(next.size, Math.max(0, Math.ceil((deadline.current - Date.now()) / 1000)));
    } else if (verdict.kind === "vague") {
      setNote("More than one fits. Add the rest of the name.");
    } else if (entered) {
      setNote(`${guess.trim()} is not on the list.`);
      input.current?.select();
    }
  };

  // A short pause first, so "Celta de Vigo" isn't cut off at "Celta".
  const latest = useRef(answer);
  latest.current = answer;
  useEffect(() => {
    if (!text.trim()) return undefined;
    const timer = window.setTimeout(() => latest.current(text, false), 450);
    return () => window.clearTimeout(timer);
  }, [text]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    answer(text, true);
  };

  const share = async () => {
    const line = `I named ${found.size} of ${answers.length}: ${title}.`;
    const url = `${SITE_URL}/quiz/${slug}/`;
    try {
      if (navigator.share) await navigator.share({ text: line, url });
      else {
        await navigator.clipboard.writeText(`${line} ${url}`);
        setShared("Copied");
      }
    } catch (error) {
      if ((error as Error).name !== "AbortError") setShared("Couldn’t share");
    }
  };

  const over = phase === "over";
  const all = found.size === answers.length;
  const verdict = all ? `All ${answers.length}, with ${clock(left)} to spare.` : `${left === 0 ? "Time’s up. " : ""}You named ${found.size} of ${answers.length}.`;

  return (
    <section className="quiz" aria-label="Quiz">
      <div className="quiz-bar">
        <div className="quiz-score">
          <span><b>{found.size}</b> of {answers.length}</span>
          <span className={`quiz-clock${phase === "playing" && left <= 30 ? " is-low" : ""}`} role="timer" aria-label="Time left">{clock(left)}</span>
        </div>
        <form onSubmit={submit} className={phase === "playing" ? undefined : "is-idle"}>
          <input
            ref={input}
            type="text"
            value={text}
            aria-label="Your answer"
            placeholder="Type a name"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="words"
            spellCheck={false}
            enterKeyHint="go"
            tabIndex={phase === "playing" ? 0 : -1}
            onChange={(event) => setText(event.target.value)}
          />
          <button type="submit">Enter</button>
        </form>
        {phase === "playing" ? null : (
          <div className="quiz-actions">
            <button type="button" className="quiz-start" onClick={start}>{over ? "Play again" : "Start the clock"}</button>
            {over ? <button type="button" onClick={share}>{shared || "Share score"}</button> : null}
          </div>
        )}
        <p className="quiz-note" role="status">{over ? verdict : note || (phase === "ready" ? (best ? `Your best is ${best}.` : "A surname is enough.") : "")}</p>
      </div>
      <ol className="quiz-list">
        {answers.map(({ name, count, href }, index) => {
          const got = found.has(index);
          const shown = got || over;
          return (
            <li key={name} className={got ? "is-found" : over ? "is-missed" : undefined}>
              <span className="quiz-name">
                {!shown ? <span className="sr-only">Not named yet</span> : over && href ? <Link href={href} prefetch={false}>{name}</Link> : name}
                {over && !got ? <small>Missed</small> : null}
              </span>
              <small>{pluralise(count, unit)}</small>
            </li>
          );
        })}
      </ol>
      {phase === "playing" ? <button type="button" className="bucket-more" onClick={() => finish(found.size, left)}>Give up and show the answers</button> : null}
    </section>
  );
}
