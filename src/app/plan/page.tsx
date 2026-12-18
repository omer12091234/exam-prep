import { Suspense } from "react";
import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { ProgressBar } from "@/components/ProgressBar";
import { courseStats, emptyCounts, solved } from "@/lib/progress";
import { EXAMS, PLAN, type CourseSlug, type PlanDay } from "@/lib/studyPlan";

export const metadata = { title: "תוכנית למידה" };

const COURSE: Record<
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
function israelToday() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jerusalem",
  }).format(new Date());
}

function dayLabel(iso: string) {
  const d = new Date(`${iso}T12:00:00Z`);
  return {
    weekday: WEEKDAY[d.getUTCDay()],
    date: `${d.getUTCDate()}.${d.getUTCMonth() + 1}`,
  };
}

const daysBetween = (a: string, b: string) =>
  Math.round(
    (Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000,
  );

export default function PlanPage() {
  return (
    <main className="mx-auto w-full max-w-3xl p-4 sm:p-6">
      <h1 className="mb-1 text-2xl font-bold">תוכנית למידה – מועדי א׳ 2027</h1>
      <p className="mb-4 text-sm text-neutral-500">
        כ-9 שעות למידה ביום. עד 12.1 בימי חול (לצד הסמסטר) – מבחן אחד ביום;
        בשישי–שבת ובתקופת המבחנים – ימים מלאים של 2–3 מבחנים. מ-13.1 לומדים רק
        למבחן הקרוב, ובכל קורס מתקדמים מהקל לקשה.
      </p>
      <Suspense fallback={<p className="text-neutral-500">טוען…</p>}>
        <Plan />
      </Suspense>
    </main>
  );
}

async function Plan() {
  const user = await requireUser();
  const today = israelToday();

  const titles = [
    ...new Set(
      PLAN.flatMap((s) => s.days.flatMap((d) => d.items))
        .map((i) => i.exam)
        .filter((t): t is string => !!t),
    ),
  ];
  const [exams, courses] = await Promise.all([
    db.exam.findMany({
      where: { title: { in: titles } },
      select: { id: true, title: true, courseId: true },
    }),
    db.course.findMany({
      where: { slug: { in: EXAMS.map((e) => e.course) } },
      select: { id: true, slug: true },
    }),
  ]);
  const examId = new Map(exams.map((e) => [e.title!, e.id]));
  const stats = await courseStats(
    user.id,
    courses.map((c) => c.id),
  );
  const perExam = new Map(
    [...stats.values()].flatMap((s) => [...s.perExam.entries()]),
  );

  const allDays = PLAN.flatMap((s) => s.days);
  const todayDay =
    allDays.find((d) => d.date === today) ??
    allDays.find((d) => d.date > today);

  return (
    <>
      <div className="mb-5 grid grid-cols-3 gap-2 text-center text-sm">
        {EXAMS.map((e) => {
          const left = daysBetween(today, e.date);
          const { weekday, date } = dayLabel(e.date);
          return (
            <div
              key={e.course}
              className={`rounded-xl p-2 ${COURSE[e.course].chip}`}
            >
              <div className="font-semibold">{COURSE[e.course].short}</div>
              <div className="text-xs opacity-80">
                {weekday} {date}
              </div>
              <div className="mt-1 text-lg font-bold">
                {left > 0 ? `${left} ימים` : left === 0 ? "היום!" : "עבר"}
              </div>
            </div>
          );
        })}
      </div>

      {todayDay && (
        <a
          href="#today"
          className="mb-6 block rounded-xl bg-neutral-900 px-4 py-3 text-center text-sm font-semibold text-white dark:bg-white dark:text-black"
        >
          {todayDay.date === today
            ? "למשימות של היום ↓"
            : `התוכנית מתחילה ב-${dayLabel(todayDay.date).date} ↓`}
        </a>
      )}

      <div className="flex flex-col gap-8">
        {PLAN.map((section) => (
          <section key={section.title}>
            <h2 className="text-lg font-bold">{section.title}</h2>
            <p className="mb-3 text-sm text-neutral-500">{section.subtitle}</p>
            <ol className="flex flex-col gap-2">
              {section.days.map((day) => (
                <Day
                  key={day.date}
                  day={day}
                  isToday={day === todayDay}
                  isNow={day.date === today}
                  past={day.date < today}
                  examId={examId}
                  perExam={perExam}
                />
              ))}
            </ol>
          </section>
        ))}
      </div>
    </>
  );
}

function Day({
  day,
  isToday,
  isNow,
  past,
  examId,
  perExam,
}: {
  day: PlanDay;
  isToday: boolean;
  isNow: boolean;
  past: boolean;
  examId: Map<string, string>;
  perExam: Map<string, ReturnType<typeof emptyCounts>>;
}) {
  const { weekday, date } = dayLabel(day.date);
  const course = day.test ?? day.items[0]?.course;
  return (
    <li
      id={isToday ? "today" : undefined}
      className={`scroll-mt-20 rounded-xl border border-s-4 p-3 ${course ? COURSE[course].ring : ""} ${
        isToday
          ? "border-neutral-900 shadow-md dark:border-white"
          : "border-neutral-200 dark:border-neutral-800"
      } ${past ? "opacity-50" : ""}`}
    >
      <div className="mb-1 flex items-baseline gap-2">
        <span className="font-bold">
          {weekday} {date}
        </span>
        {day.full && (
          <span className="rounded bg-amber-100 px-1.5 text-xs text-amber-900 dark:bg-amber-950 dark:text-amber-200">
            יום מלא · ~9 שעות
          </span>
        )}
        {isToday && (
          <span className="rounded bg-neutral-900 px-1.5 text-xs text-white dark:bg-white dark:text-black">
            {isNow ? "היום" : "הבא בתור"}
          </span>
        )}
      </div>
      {day.test && (
        <div
          className={`rounded-lg px-3 py-2 font-bold ${COURSE[day.test].chip}`}
        >
          מבחן: {EXAMS.find((e) => e.course === day.test)?.name} · 09:00
        </div>
      )}
      <ul className="flex flex-col gap-2">
        {day.items.map((item, i) => {
          const id = item.exam ? examId.get(item.exam) : undefined;
          const counts = id ? perExam.get(id) : undefined;
          const href = id
            ? `/exams/${id}`
            : item.link === "sheets"
              ? `/courses/${item.course}/sheets`
              : `/courses/${item.course}/topics`;
          return (
            <li key={i}>
              <Link
                href={href}
                className="block rounded-lg p-1 hover:bg-neutral-50 dark:hover:bg-neutral-900"
              >
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-semibold ${COURSE[item.course].chip}`}
                  >
                    {COURSE[item.course].short}
                  </span>
                  <span>{item.task}</span>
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
                        ✓ בוצע
                      </span>
                    )}
                  </div>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
      {day.note && <p className="mt-1 text-sm text-neutral-500">{day.note}</p>}
    </li>
  );
}
