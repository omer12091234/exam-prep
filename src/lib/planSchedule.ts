/**
 * Helpers on top of the generated study plan (studyPlan.ts): stable task keys for the
 * "done" checkboxes, and an hour-by-hour schedule for one day.
 */
import { PLAN, type PlanDay, type PlanItem } from "@/lib/studyPlan";

/** Today's date in Israel as YYYY-MM-DD. */
export function israelToday() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jerusalem",
  }).format(new Date());
}

export const PLAN_DAYS: PlanDay[] = PLAN.flatMap((s) => s.days);

/** Stable id of a task: survives reordering as long as the date and exam/task stay. */
export const planTaskKey = (date: string, item: PlanItem) =>
  `${date}|${item.exam ?? item.task}`;

export const PLAN_TASK_KEYS = new Set(
  PLAN_DAYS.flatMap((d) => d.items.map((i) => planTaskKey(d.date, i))),
);

export type Block = {
  start: number; // minutes from midnight
  end: number;
  kind:
    | "task"
    | "break"
    | "meal"
    | "semester"
    | "test"
    | "wrap"
    | "review"
    | "morning";
  title: string;
  item?: PlanItem;
};

/** Rough length of a task in minutes. */
function minutesFor(item: PlanItem) {
  if (item.exam) {
    if (item.task.includes("קצר")) return 90;
    return item.course === "dsp" ? 150 : 180;
  }
  if (item.task.startsWith("חזרה קלה") || item.task.startsWith("אחרי המבחן"))
    return 60;
  return 120;
}

const h = (hh: number, mm = 0) => hh * 60 + mm;

/** Last day of the semester's classes. */
export const SEMESTER_END = "2027-01-12";

/** A weekday next to the semester (study for the exams after classes). */
export const isSemesterDay = (day: PlanDay) =>
  !day.full && !day.test && day.date <= SEMESTER_END;

/**
 * Hour plan for a day (~9 study hours on full days). Full days start 08:30 with a lunch
 * break; semester days keep the morning for the semester and study from 16:30; the day
 * before an exam is light (simulation + review); exam days
 * start with the exam at 09:00 and continue in the evening.
 */
export function daySchedule(day: PlanDay): Block[] {
  const blocks: Block[] = [];
  let t: number;
  if (day.test) {
    blocks.push({
      start: h(7, 30),
      end: h(8, 30),
      kind: "morning",
      title: "ארוחת בוקר, מעבר קל על דף הנוסחאות ויציאה",
    });
    blocks.push({ start: h(9), end: h(12), kind: "test", title: "המבחן" });
    t = h(17);
  } else if (day.full) {
    t = h(8, 30);
  } else if (!isSemesterDay(day)) {
    // light day before an exam: one simulation and a short review
    t = h(9, 30);
  } else {
    blocks.push({
      start: h(8, 30),
      end: h(15, 30),
      kind: "semester",
      title: "לימודי הסמסטר (שיעורים, תרגולים ושיעורי בית)",
    });
    t = h(16, 30);
  }

  let lunch = isSemesterDay(day);
  let dinner = false;
  day.items.forEach((item, i) => {
    if (i > 0) {
      if (!lunch && t >= h(11, 30)) {
        blocks.push({
          start: t,
          end: t + 60,
          kind: "meal",
          title: "ארוחת צהריים והפסקה",
        });
        t += 60;
        lunch = true;
      } else if (!dinner && t >= h(19)) {
        blocks.push({
          start: t,
          end: t + 45,
          kind: "meal",
          title: "ארוחת ערב והפסקה",
        });
        t += 45;
        dinner = true;
      } else {
        blocks.push({
          start: t,
          end: t + 15,
          kind: "break",
          title: "הפסקה קצרה",
        });
        t += 15;
      }
    }
    const len = minutesFor(item);
    blocks.push({
      start: t,
      end: t + len,
      kind: "task",
      title: item.task,
      item,
    });
    t += len;
  });

  // Full days aim at ~9 study hours: top up with a review of the day's weak parts.
  const studied = studyMinutes(blocks);
  if (day.full && studied < 9 * 60 - 50) {
    const len = Math.round((9 * 60 - 20 - studied) / 15) * 15;
    blocks.push({ start: t, end: t + 15, kind: "break", title: "הפסקה קצרה" });
    t += 15;
    blocks.push({
      start: t,
      end: t + len,
      kind: "review",
      title:
        'חזרה: לפתור שוב סעיפים שסימנת "לא הצלחתי" או "התקשיתי" (גם מימים קודמים)',
    });
    t += len;
  }

  if (day.items.length > 0 && !day.test) {
    blocks.push({
      start: t,
      end: t + 20,
      kind: "wrap",
      title: "סיכום היום: לעבור על סעיפים שנכשלת בהם ולסמן מה בוצע",
    });
  }
  return blocks;
}

export const clock = (m: number) =>
  `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

/** Study minutes in a day's schedule (tasks and wrap-up). */
export const studyMinutes = (blocks: Block[]) =>
  blocks
    .filter(
      (b) => b.kind === "task" || b.kind === "wrap" || b.kind === "review",
    )
    .reduce((s, b) => s + b.end - b.start, 0);
