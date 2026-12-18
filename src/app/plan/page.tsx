import { Suspense } from "react";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import {
  COURSE,
  PlanTask,
  dayLabel,
  daysBetween,
  doneCount,
  israelToday,
  loadPlanData,
  type PlanData,
} from "@/components/PlanParts";
import { PLAN_DAYS, PLAN_TASK_KEYS } from "@/lib/planSchedule";
import { EXAMS, PLAN, type PlanDay } from "@/lib/studyPlan";

export const metadata = { title: "תוכנית למידה" };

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

  const data = await loadPlanData(user.id);
  const doneTotal = [...data.done].filter((k) => PLAN_TASK_KEYS.has(k)).length;

  const todayDay =
    PLAN_DAYS.find((d) => d.date === today) ??
    PLAN_DAYS.find((d) => d.date > today);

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

      <div className="mb-2 text-sm text-neutral-600 dark:text-neutral-400">
        בוצעו {doneTotal} מתוך {PLAN_TASK_KEYS.size} משימות
      </div>
      <div className="mb-6 h-2 w-full overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800">
        <div
          className="h-full bg-green-600"
          style={{ width: `${(doneTotal / PLAN_TASK_KEYS.size) * 100}%` }}
        />
      </div>

      {todayDay && (
        <div className="mb-6 grid grid-cols-2 gap-2 text-center text-sm font-semibold">
          <Link
            href={`/plan/${todayDay.date}`}
            className="rounded-xl bg-neutral-900 px-3 py-3 text-white dark:bg-white dark:text-black"
          >
            {todayDay.date === today
              ? "היום לפי שעות"
              : `${dayLabel(todayDay.date).date} לפי שעות`}
          </Link>
          <a
            href="#today"
            className="rounded-xl border border-neutral-300 px-3 py-3 dark:border-neutral-700"
          >
            {todayDay.date === today
              ? "למשימות של היום ↓"
              : `התוכנית מתחילה ב-${dayLabel(todayDay.date).date} ↓`}
          </a>
        </div>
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
                  data={data}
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
  data,
}: {
  day: PlanDay;
  isToday: boolean;
  isNow: boolean;
  past: boolean;
  data: PlanData;
}) {
  const { weekday, date } = dayLabel(day.date);
  const course = day.test ?? day.items[0]?.course;
  const doneN = doneCount(day.date, day.items, data.done);
  const allDone = day.items.length > 0 && doneN === day.items.length;
  return (
    <li
      id={isToday ? "today" : undefined}
      className={`scroll-mt-20 rounded-xl border border-s-4 p-3 ${course ? COURSE[course].ring : ""} ${
        isToday
          ? "border-neutral-900 shadow-md dark:border-white"
          : "border-neutral-200 dark:border-neutral-800"
      } ${past && !isToday ? "opacity-60" : ""}`}
    >
      <div className="mb-2 flex flex-wrap items-center gap-2">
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
        {day.items.length > 0 && (
          <span
            className={`text-xs ${allDone ? "font-semibold text-green-700 dark:text-green-400" : "text-neutral-500"}`}
          >
            {allDone ? "✓ הכול בוצע" : `${doneN}/${day.items.length} בוצעו`}
          </span>
        )}
        <Link
          href={`/plan/${day.date}`}
          className="ms-auto text-xs text-blue-700 underline dark:text-blue-400"
        >
          לפי שעות ←
        </Link>
      </div>
      {day.test && (
        <div
          className={`mb-2 rounded-lg px-3 py-2 font-bold ${COURSE[day.test].chip}`}
        >
          מבחן: {EXAMS.find((e) => e.course === day.test)?.name} · 09:00
        </div>
      )}
      <ul className="flex flex-col gap-2">
        {day.items.map((item, i) => (
          <li key={i}>
            <PlanTask date={day.date} item={item} data={data} />
          </li>
        ))}
      </ul>
      {day.note && <p className="mt-1 text-sm text-neutral-500">{day.note}</p>}
    </li>
  );
}
