import assert from "node:assert/strict";
import test from "node:test";
import { answerKeys, judge, type AnswerKind } from "../lib/quiz-match.ts";
import { loadQuizzes, topNames } from "../lib/quizzes.ts";

const NONE = new Set<number>();
function play(names: string[], kind: AnswerKind) {
  const keys = names.map((name) => answerKeys(name, kind));
  return (guess: string, loose = false, found: ReadonlySet<number> = NONE) => {
    const verdict = judge(guess, keys, found, loose);
    return verdict.kind === "hit" ? names[verdict.index] : verdict.kind;
  };
}

test("a surname is enough, with or without accents", () => {
  const guess = play(["Ángel Di María", "Samuel Eto'o", "Ruud van Nistelrooy", "Kaká", "Luis Suárez"], "person");
  assert.equal(guess("di maria"), "Ángel Di María");
  assert.equal(guess("ETO'O"), "Samuel Eto'o");
  assert.equal(guess("Nistelrooy"), "Ruud van Nistelrooy");
  assert.equal(guess("kaka"), "Kaká");
  assert.equal(guess("luis"), "miss", "a first name alone is not");
  assert.equal(guess("van"), "miss");
  assert.equal(guess("  "), "miss");
});

test("a shared surname asks for more until one is left", () => {
  const guess = play(["Diego López", "Pau López"], "person");
  assert.equal(guess("lopez"), "vague");
  assert.equal(guess("pau lopez"), "Pau López");
  assert.equal(guess("lopez", false, new Set([1])), "Diego López");
});

test("clubs answer to their short names and not to each other's", () => {
  const guess = play(["Atlético de Madrid", "Real Madrid", "RCD Espanyol Barcelona", "Real Betis Balompié", "Al-Wehda FC"], "team");
  assert.equal(guess("atletico"), "Atlético de Madrid");
  assert.equal(guess("real madrid"), "Real Madrid");
  assert.equal(guess("madrid"), "miss");
  assert.equal(guess("real"), "miss");
  assert.equal(guess("barcelona"), "miss");
  assert.equal(guess("betis"), "Real Betis Balompié");
  assert.equal(guess("al wehda"), "Al-Wehda FC");
  assert.equal(play(["FC Barcelona", "RCD Espanyol Barcelona"], "team")("barcelona"), "FC Barcelona");
});

test("small slips pass only when entered, and never on short names", () => {
  const guess = play(["Thibaut Courtois", "Nani", "Austria", "Australia"], "person");
  assert.equal(guess("courtios"), "miss");
  assert.equal(guess("courtios", true), "Thibaut Courtois");
  assert.equal(guess("nano", true), "miss");
  assert.equal(guess("someone else", true), "miss");
});

test("a tie at the cut is never split", () => {
  const rows = (counts: number[]) => counts.map((count) => ({ count }));
  assert.equal(topNames(rows([9, 8, 7, 7, 1]), 3).length, 4);
  assert.equal(topNames(rows([9, 8, 7, 7, 7, 7, 7]), 3).length, 2);
  assert.equal(topNames(rows([2, 1]), 3).length, 2);
});

test("every answer in every quiz can be given, and only for itself", () => {
  const quizzes = loadQuizzes();
  assert.equal(quizzes.length, 12);
  for (const quiz of quizzes) {
    const names = quiz.answers.map((answer) => answer.name);
    assert.equal(new Set(names).size, names.length, quiz.slug);
    assert.ok(names.length >= 10 && names.length <= 27, `${quiz.slug} ${names.length}`);
    const guess = play(names, quiz.kind);
    for (const name of names) {
      assert.equal(guess(name), name, `${quiz.slug} ${name}`);
      assert.equal(guess(name, true), name, `${quiz.slug} ${name}`);
    }
  }
});
