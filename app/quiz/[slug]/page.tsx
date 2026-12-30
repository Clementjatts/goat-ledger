import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DetailCredit } from "@/components/DetailCredit";
import { MethodNote } from "@/components/MethodNote";
import { QuizBoard } from "@/components/QuizBoard";
import { getOpponentCatalog } from "@/lib/opponent-catalog";
import { answerKeys } from "@/lib/quiz-match";
import { loadQuizzes, type Quiz } from "@/lib/quizzes";
import { pluralise } from "@/lib/format";
import { OG_DEFAULTS, path, SITE_URL } from "@/lib/site";

export const dynamicParams = false;
export const generateStaticParams = () => loadQuizzes().map(({ slug }) => ({ slug }));

type Props = { params: Promise<{ slug: string }> };
const find = (slug: string) => loadQuizzes().find((quiz) => quiz.slug === slug);
const about = (quiz: Quiz) => `Name the ${quiz.answers.length} ${quiz.ask}. You have ${quiz.minutes} minutes.`;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const quiz = find((await params).slug);
  if (!quiz) return {};
  const url = `/quiz/${quiz.slug}/`;
  return {
    title: `Quiz: the ${quiz.ask}`,
    description: about(quiz),
    alternates: { canonical: url },
    openGraph: { ...OG_DEFAULTS, url: `${SITE_URL}${url}`, description: about(quiz) },
  };
}

const NOTES: Record<string, string> = {
  opponents: "Clubs and national teams both count.",
  providers: "Only goals where our source names who assisted count, so a player’s figure can be a little low.",
  scorers: "Only assists where the scorer is named in the ledger count.",
  countries: "The country is where the ground is, so a game at a neutral ground counts for its host.",
};

export default async function Page({ params }: Props) {
  const quiz = find((await params).slug);
  if (!quiz) notFound();
  const teams = quiz.topic === "opponents" ? new Map(getOpponentCatalog().opponents.map((row) => [row.name, `/opponents/${row.slug}`])) : null;
  const answers = quiz.answers.map((answer) => {
    const href = teams ? teams.get(answer.name) : answer.href;
    return { name: answer.name, count: answer.count, href: href ? path(href) : null, keys: answerKeys(answer.name, quiz.kind) };
  });
  const other = quiz.slug.replace(quiz.player, quiz.player === "messi" ? "ronaldo" : "messi");
  return (
    <div className="frame page period-page quiz-page">
      <p className="kicker"><Link href={path("/quiz")}>Quizzes</Link></p>
      <div className="section-head"><h1>{quiz.title}.</h1></div>
      <p className="lede">Name the {answers.length} {quiz.ask}.</p>
      <QuizBoard slug={quiz.slug} title={`the ${quiz.ask}`} unit={quiz.unit} minutes={quiz.minutes} answers={answers} />
      <p className="quiz-next"><Link href={path(`/quiz/${other}`)}>Try {quiz.player === "messi" ? "Ronaldo" : "Messi"}’s list</Link><Link href={path("/quiz")}>All quizzes</Link></p>
      <MethodNote>{`${`Senior goals and assists only. The list stops at ${pluralise(quiz.floor, quiz.unit)}, and everyone level on that figure is in. ${NOTES[quiz.topic] ?? ""}`.trim()} A surname is enough, accents don’t matter and small typing slips are forgiven.`}</MethodNote>
      {["goalkeepers", "managers", "countries"].includes(quiz.topic) ? <DetailCredit /> : null}
    </div>
  );
}
