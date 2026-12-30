import type { Metadata } from "next";
import Link from "next/link";
import { QuizBest } from "@/components/QuizBest";
import { PLAYER_META } from "@/lib/data";
import { loadQuizzes, QUIZ_TOPICS, TOPIC_NAME } from "@/lib/quizzes";
import { OG_DEFAULTS, path, SITE_URL } from "@/lib/site";

const description = "Timed Messi and Ronaldo quizzes. Name the goalkeepers, opponents, managers and team-mates behind the goals before the clock runs out.";

export const metadata: Metadata = {
  title: "Messi and Ronaldo quizzes",
  description,
  alternates: { canonical: "/quiz/" },
  openGraph: { ...OG_DEFAULTS, url: `${SITE_URL}/quiz/`, description },
};

export default function Page() {
  const quizzes = loadQuizzes();
  return (
    <div className="frame page period-page">
      <p className="kicker">Quizzes</p>
      <div className="section-head"><h1>Name them all.</h1></div>
      <p className="lede">Pick a list and beat the clock. Every answer comes from the ledger.</p>
      <div className="bucket-cards">
        {QUIZ_TOPICS.map((topic) => (
          <section key={topic} className="quiz-card" aria-labelledby={`quiz-${topic}`}>
            <h2 id={`quiz-${topic}`}>{TOPIC_NAME[topic]}</h2>
            {quizzes.filter((quiz) => quiz.topic === topic).map((quiz) => (
              <Link key={quiz.slug} href={path(`/quiz/${quiz.slug}`)} prefetch={false}>
                <b className={`name-${quiz.player}`}>{PLAYER_META[quiz.player].short}</b>
                <small>{quiz.answers.length} answers, {quiz.minutes} minutes<QuizBest slug={quiz.slug} /></small>
              </Link>
            ))}
          </section>
        ))}
      </div>
    </div>
  );
}
