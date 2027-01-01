import Link from "next/link";
import { PagedList } from "@/components/PagedList";
import { int, prettyDate } from "@/lib/format";
import type { PeriodGoal } from "@/lib/periods";
import { path } from "@/lib/site";

/** A list of goals, each one opening its own page. 20 at a time unless `paged` is off. */
export function GoalLinks({ goals, paged = true }: { goals: PeriodGoal[]; paged?: boolean }) {
  const items = goals.map((goal) => (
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
  ));
  return paged ? <PagedList className="goal-links" label="Goal pages" items={items} /> : <ol className="goal-links">{items}</ol>;
}
