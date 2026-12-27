// The quizzes, built from the ledger's own data. Server only.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { bucketPath, loadBuckets, type BucketKind } from "./goal-details.ts";
import { loadGoalRows } from "./goal-rows.ts";
import { seniorGoals, type PlayerKey } from "./goal-stats.ts";
import type { AnswerKind } from "./quiz-match.ts";

export type QuizAnswer = { name: string; count: number; href: string | null };
export type Quiz = {
  slug: string;
  player: PlayerKey;
  topic: string;
  title: string;
  /** Finishes "Name the 20 ..." */
  ask: string;
  unit: "goal" | "assist";
  kind: AnswerKind;
  /** The count the last answer has. Everyone on it or above is in. */
  floor: number;
  minutes: number;
  answers: QuizAnswer[];
};

type AssistRow = { scope: string; scorer: string | null; scorer_status: string };
const NAME: Record<PlayerKey, string> = { ronaldo: "Ronaldo", messi: "Messi" };
const PLAYERS: PlayerKey[] = ["ronaldo", "messi"];
export const QUIZ_TOPICS = ["opponents", "goalkeepers", "managers", "providers", "scorers", "countries"] as const;
type Topic = (typeof QUIZ_TOPICS)[number];

export const TOPIC_NAME: Record<Topic, string> = {
  opponents: "Favourite opponents",
  goalkeepers: "Goalkeepers beaten",
  managers: "Managers",
  providers: "Who set him up",
  scorers: "Who he set up",
  countries: "Countries scored in",
};

type Spec = { size: number; kind: AnswerKind; unit: Quiz["unit"]; ask: (name: string) => string };
const SPEC: Record<Topic, Spec> = {
  opponents: { size: 20, kind: "team", unit: "goal", ask: (name) => `sides ${name} has scored against most` },
  goalkeepers: { size: 15, kind: "person", unit: "goal", ask: (name) => `goalkeepers ${name} has scored past most` },
  managers: { size: 15, kind: "person", unit: "goal", ask: (name) => `managers ${name} has scored most goals for` },
  providers: { size: 20, kind: "person", unit: "assist", ask: (name) => `players with the most assists for ${name}` },
  scorers: { size: 15, kind: "person", unit: "assist", ask: (name) => `players ${name} has assisted most` },
  countries: { size: 15, kind: "country", unit: "goal", ask: (name) => `countries ${name} has scored most goals in` },
};

/** The top `size` names, never splitting names level on the same count. Fewer when a tie would run past a third more. */
export function topNames<T extends { count: number }>(rows: T[], size: number): T[] {
  const sorted = [...rows].sort((a, b) => b.count - a.count);
  if (sorted.length <= size) return sorted;
  const edge = sorted[size - 1].count;
  const withTies = sorted.filter((row) => row.count >= edge);
  return withTies.length <= Math.ceil(size * 1.34) ? withTies : sorted.filter((row) => row.count > edge);
}

function tally(names: (string | null | undefined)[]): QuizAnswer[] {
  const counts = new Map<string, number>();
  for (const name of names) if (name) counts.set(name, (counts.get(name) ?? 0) + 1);
  return [...counts].map(([name, count]) => ({ name, count, href: null }));
}

function answersFor(topic: Topic, player: PlayerKey): QuizAnswer[] {
  const bucket = (kind: BucketKind) =>
    loadBuckets()[kind].flatMap((row) => (row.goals[player].length ? [{ name: row.name, count: row.goals[player].length, href: row.total > 1 ? bucketPath(row) : null }] : []));
  if (topic === "goalkeepers") return bucket("goalkeeper");
  if (topic === "managers") return bucket("manager");
  if (topic === "countries") return bucket("country");
  if (topic === "scorers") {
    const rows = JSON.parse(readFileSync(join(process.cwd(), "data/generated", `assists-${player}.json`), "utf8")) as AssistRow[];
    return tally(rows.filter((row) => row.scope === "top_level" && row.scorer_status === "named").map((row) => row.scorer));
  }
  const goals = seniorGoals(loadGoalRows()[player]);
  return tally(goals.map((goal) => (topic === "opponents" ? goal.opponent : goal.assisted_by)));
}

let cache: Quiz[] | null = null;

export function loadQuizzes(): Quiz[] {
  return (cache ??= QUIZ_TOPICS.flatMap((topic) => PLAYERS.map((player) => {
    const spec = SPEC[topic];
    const answers = topNames(answersFor(topic, player), spec.size).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
    return {
      slug: `${player}-${topic}`,
      player,
      topic,
      title: `${NAME[player]}: ${TOPIC_NAME[topic].toLowerCase()}`,
      ask: spec.ask(NAME[player]),
      unit: spec.unit,
      kind: spec.kind,
      floor: answers[answers.length - 1].count,
      minutes: Math.max(3, Math.round(answers.length / 4)),
      answers,
    };
  })));
}
