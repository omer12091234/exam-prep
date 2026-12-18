import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import {
  COURSE,
  PlanTask,
  dayLabel,
  doneCount,
  israelToday,
  loadPlanData,
} from "@/components/PlanParts";
import {
  PLAN_DAYS,
  clock,
  daySchedule,
  isSemesterDay,
  studyMinutes,
  type Block,
} from "@/lib/planSchedule";
import { EXAMS } from "@/lib/studyPlan";

export const metadata = { title: "תוכנית יומית" };

export default function PlanDayPage({ params }: PageProps<"/plan/[date]">) {
  return (
    <main className="mx-auto w-full max-w-2xl p-4 sm:p-6">
      <Suspense fallback={<p className="text-neutral-500">טוען…</p>}>
        <DayView params={params} />
      </Suspense>
    </main>
  );
}

const BLOCK_STYLE: Record<Block["kind"], string> = {
  task: "",
  test: "",
  break: "text-neutral-500",
  meal: "text-neutral-500",
  semester: "text-neutral-600 dark:text-neutral-400",
  morning: "text-neutral-600 dark:text-neutral-400",
  wrap: "text-neutral-600 dark:text-neutral-400",
  review: "font-medium",
};

const hours = (m: number) => {
  const hh = Math.floor(m / 60);
  const mm = m % 60;
  return mm ? `${hh}:${String(mm).padStart(2, "0")} ש׳` : `${hh} ש׳`;
};

async function DayView({ params }: { params: Promise<{ date: string }> }) {
  const { date } = await params;
  const index = PLAN_DAYS.findIndex((d) => d.date === date);
  if (index < 0) notFound();
  const day = PLAN_DAYS[index];
  const prev = PLAN_DAYS[index - 1];
  const next = PLAN_DAYS[index + 1];

  const user = await requireUser();
  const data = await loadPlanData(user.id);
  const today = israelToday();
  const blocks = daySchedule(day);
  const { weekday, date: label } = dayLabel(date);
  const doneN = doneCount(date, day.items, data.done);
  const course = day.test ?? day.items[0]?.course;
  const nextTest = EXAMS.find((e) => e.date >= date);

  return (
    <>
      <nav className="mb-4 flex items-center justify-between gap-2 text-sm">
        {prev ? (
          <Link
            href={`/plan/${prev.date}`}
            className="rounded-lg border border-neutral-300 px-3 py-2 dark:border-neutral-700"
          >
            → {dayLabel(prev.date).weekday} {dayLabel(prev.date).date}
          </Link>
        ) : (
          <span />
        )}
        <Link
          href="/plan"
          className="text-blue-700 underline dark:text-blue-400"
        >
          כל התוכנית
        </Link>
        {next ? (
          <Link
            href={`/plan/${next.date}`}
            className="rounded-lg border border-neutral-300 px-3 py-2 dark:border-neutral-700"
          >
            {dayLabel(next.date).weekday} {dayLabel(next.date).date} ←
          </Link>
        ) : (
          <span />
        )}
      </nav>

      <h1 className="text-2xl font-bold">
        יום {weekday} {label}
        {date === today && (
          <span className="ms-2 rounded bg-neutral-900 px-1.5 align-middle text-sm text-white dark:bg-white dark:text-black">
            היום
          </span>
        )}
      </h1>
      <p className="mb-1 text-sm text-neutral-500">
        {day.test
          ? "יום מבחן"
          : day.full
            ? "יום למידה מלא"
            : isSemesterDay(day)
              ? "יום סמסטר – לומדים למבחנים אחרי הלימודים"
              : "יום לפני מבחן – יום קל, מסיימים מוקדם"}
        {" · "}כ-{hours(studyMinutes(blocks))} למידה למבחנים
        {nextTest && !day.test && !isSemesterDay(day) && (
          <>
            {" · "}לקראת {COURSE[nextTest.course].short}
          </>
        )}
      </p>
      {day.items.length > 0 && (
        <p className="mb-4 text-sm font-semibold">
          {doneN === day.items.length
            ? "✓ כל המשימות של היום בוצעו"
            : `בוצעו ${doneN} מתוך ${day.items.length} משימות`}
        </p>
      )}

      <ol className="flex flex-col">
        {blocks.map((b, i) => (
          <li key={i} className="flex gap-3">
            <div className="w-12 shrink-0 pt-2 text-end font-mono text-xs leading-tight text-neutral-500">
              <div className="font-semibold text-neutral-800 dark:text-neutral-200">
                {clock(b.start)}
              </div>
              <div>{clock(b.end)}</div>
            </div>
            <div className="relative flex-1 border-s border-neutral-300 ps-3 pb-3 dark:border-neutral-700">
              <span className="absolute -start-[5px] top-3 size-2.5 rounded-full bg-neutral-400" />
              {b.kind === "task" && b.item ? (
                <div
                  className={`rounded-xl border border-s-4 border-neutral-200 p-2 dark:border-neutral-800 ${COURSE[b.item.course].ring}`}
                >
                  <div className="mb-1 text-xs text-neutral-500">
                    {hours(b.end - b.start)}
                  </div>
                  <PlanTask date={date} item={b.item} data={data} />
                </div>
              ) : b.kind === "test" && day.test ? (
                <div
                  className={`rounded-xl px-3 py-3 font-bold ${COURSE[day.test].chip}`}
                >
                  מבחן: {EXAMS.find((e) => e.course === day.test)?.name} ·
                  בהצלחה!
                </div>
              ) : (
                <div className={`pt-1.5 text-sm ${BLOCK_STYLE[b.kind]}`}>
                  {b.title}
                </div>
              )}
            </div>
          </li>
        ))}
      </ol>

      {day.note && (
        <p
          className={`mt-2 rounded-lg border border-s-4 border-neutral-200 p-2 text-sm dark:border-neutral-800 ${course ? COURSE[course].ring : ""}`}
        >
          {day.note}
        </p>
      )}
      <p className="mt-4 text-xs text-neutral-500">
        השעות הן הצעה: מבחן מלא ≈ 3 שעות (בעיבוד אותות ≈ 2.5, מבחן קצר ≈ 1.5),
        נושאים ודפי תרגול ≈ 2 שעות. אפשר להזיז לפי היום שלך.
      </p>
    </>
  );
}
