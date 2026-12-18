import Link from "next/link";
import { db } from "@/lib/db";
import { ProgressBar } from "@/components/ProgressBar";
import { PlanCheck } from "@/components/PlanCheck";
import { courseStats, solved, type Counts } from "@/lib/progress";
import { PLAN_DAYS, planTaskKey } from "@/lib/planSchedule";
import { EXAMS, type CourseSlug, type PlanItem } from "@/lib/studyPlan";

export const COURSE: Record<
  CourseSlug,
  { short: string; chip: string; ring: string }
> = {
  "intro-ee-1": {
    short: "חשמל",
    chip: "bg-blue-100 text-blue-900 dark:bg-blue-950 dark:text-blue-200",
    ring: "border-s-blue-500",
  },
  "random-processes": {
    short: "אקראיים",
    chip: "bg-violet-100 text-violet-900 dark:bg-violet-950 dark:text-violet-200",
    ring: "border-s-violet-500",
  },
  dsp: {
    short: "עיבוד אותות",
    chip: "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200",
    ring: "border-s-emerald-500",
  },
};

const WEEKDAY = ["א׳", "ב׳", "ג׳", "ד׳", "ה׳", "ו׳", "ש׳"];

/** Today's date in Israel as YYYY-MM-DD. */
export function israelToday() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jerusalem",
  }).format(new Date());
}

export function dayLabel(iso: string) {
  const d = new Date(`${iso}T12:00:00Z`);
  return {
    weekday: WEEKDAY[d.getUTCDay()],
    date: `${d.getUTCDate()}.${d.getUTCMonth() + 1}`,
  };
}

export const daysBetween = (a: string, b: string) =>
  Math.round(
    (Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000,
  );

export type PlanData = {
  examId: Map<string, string>;
  perExam: Map<string, Counts>;
  done: Set<string>;
};

/** Exam ids, per-exam progress and done tasks of the user, for the plan pages. */
export async function loadPlanData(userId: string): Promise<PlanData> {
  const titles = [
    ...new Set(
      PLAN_DAYS.flatMap((d) => d.items)
        .map((i) => i.exam)
        .filter((t): t is string => !!t),
    ),
  ];
  const [exams, courses, done] = await Promise.all([
    db.exam.findMany({
      where: { title: { in: titles } },
      select: { id: true, title: true },
    }),
    db.course.findMany({
      where: { slug: { in: EXAMS.map((e) => e.course) } },
      select: { id: true },
    }),
    db.planTaskDone.findMany({ where: { userId }, select: { key: true } }),
  ]);
  const stats = await courseStats(
    userId,
    courses.map((c) => c.id),
  );
  return {
    examId: new Map(exams.map((e) => [e.title!, e.id])),
    perExam: new Map(
      [...stats.values()].flatMap((s) => [...s.perExam.entries()]),
    ),
    done: new Set(done.map((d) => d.key)),
  };
}

/** One task: done checkbox, link to the exam/topics/sheets, and exam progress. */
export function PlanTask({
  date,
  item,
  data,
}: {
  date: string;
  item: PlanItem;
  data: PlanData;
}) {
  const key = planTaskKey(date, item);
  const isDone = data.done.has(key);
  const id = item.exam ? data.examId.get(item.exam) : undefined;
  const counts = id ? data.perExam.get(id) : undefined;
  const href = id
    ? `/exams/${id}`
    : item.link === "sheets"
      ? `/courses/${item.course}/sheets`
      : `/courses/${item.course}/topics`;
  return (
    <div className="flex items-start gap-2">
      <div className="pt-1">
        <PlanCheck taskKey={key} done={isDone} label={item.task} />
      </div>
      <Link
        href={href}
        className="block min-w-0 flex-1 rounded-lg p-1 hover:bg-neutral-50 dark:hover:bg-neutral-900"
      >
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span
            className={`rounded-full px-2 py-0.5 text-xs font-semibold ${COURSE[item.course].chip}`}
          >
            {COURSE[item.course].short}
          </span>
          <span className={isDone ? "text-neutral-500 line-through" : ""}>
            {item.task}
          </span>
        </div>
        {item.exam && (
          <div className="mt-1 text-xs text-neutral-500 underline">
            {item.exam}
          </div>
        )}
        {counts && counts.total > 0 && (
          <div className="mt-1">
            <ProgressBar counts={counts} />
            {solved(counts) === counts.total && (
              <span className="text-xs text-green-700 dark:text-green-400">
                ✓ כל הסעיפים סומנו
              </span>
            )}
          </div>
        )}
      </Link>
    </div>
  );
}

/** "2/3 בוצעו" for a day. */
export function doneCount(date: string, items: PlanItem[], done: Set<string>) {
  return items.filter((i) => done.has(planTaskKey(date, i))).length;
}
