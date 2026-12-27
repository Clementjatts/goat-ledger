import Link from "next/link";
import { int, prettyDate } from "@/lib/format";
import type { PeriodGoal } from "@/lib/periods";
import { path } from "@/lib/site";

/** A list of goals, each one opening its own page. */
export function GoalLinks({ goals }: { goals: PeriodGoal[] }) {
  return (
    <ol className="goal-links">
      {goals.map((goal) => (
        <li key={goal.slug}>
          <Link href={path(`/goal/${goal.slug}`)}>
            <span className="period-goal-n">{int(goal.career)}</span>
            <span className="period-goal-main">
              <b>{goal.opponent ?? "Opponent not recorded"}</b>
              <small>{prettyDate(goal.date)} · {goal.competition}</small>
            </span>
            <span className="period-goal-min">{goal.minute ?? "—"}{goal.penalty ? <small>pen</small> : null}</span>
          </Link>
        </li>
      ))}
    </ol>
  );
}
