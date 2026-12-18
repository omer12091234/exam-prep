/**
 * Study plan for the January 2027 moed A exams (Intro to EE 24.1, random signals 26.1,
 * DSP 31.1). Phase 1 runs alongside the semester; phase 2 studies only for the next exam.
 * Exams are referenced by their exact import title (data/study/*.json).
 */
export type CourseSlug = "intro-ee-1" | "random-processes" | "dsp";

export type PlanItem = {
  course: CourseSlug;
  /** what to do, in Hebrew */
  task: string;
  /** exact exam title, linked to the exam page */
  exam?: string;
  /** link inside the course: topics or practice sheets */
  link?: "topics" | "sheets";
};

export type PlanDay = {
  date: string; // YYYY-MM-DD (Israel)
  items: PlanItem[];
  /** an exam day */
  test?: CourseSlug;
  /** full-day note, e.g. rest */
  note?: string;
};

export type PlanSection = { title: string; subtitle: string; days: PlanDay[] };

export const EXAMS: { course: CourseSlug; date: string; name: string }[] = [
  { course: "intro-ee-1", date: "2027-01-24", name: "מבוא להנדסת חשמל" },
  {
    course: "random-processes",
    date: "2027-01-26",
    name: "אותות ותהליכים אקראיים",
  },
  { course: "dsp", date: "2027-01-31", name: "מבוא לעיבוד אותות" },
];

const R = "random-processes" as const;
const E = "intro-ee-1" as const;
const D = "dsp" as const;

const T = {
  r2019a:
    'מועד א 2019 (חורף תשע"ט) – אסף כהן, שאלון סרוק + פתרון סטודנט בכתב יד',
  r2018b: 'מועד ב 2018 (תשע"ח, סמסטר א) – פרנצוס, כולל פתרון',
  r2023a: 'מועד א 2023 (תשפ"ג, סמסטר א) – פרנצוס, כולל פתרון',
  r2021b: 'מועד ב 2021 (תשפ"א, סמסטר א) – פרנצוס, כולל פתרון',
  r2026b: 'מועד ב 2026 (תשפ"ו, סמסטר סתיו) – אסף כהן, כולל פתרון',
  r2024b: 'מועד ב 2024 (תשפ"ד, סמסטר א) – פרנצוס, כולל פתרון',
  r2026a: 'מועד א 2026 (תשפ"ו, סמסטר סתיו) – אסף כהן, כולל פתרון',
  e2013:
    "מבחן 2013 סמסטר ב' מועד א' (גיא כהן, 12.07.13) + פתרון סטודנט (ציון 93)",
  e2020: "מבחן 2020 סמסטר א' מועד א' (גיא כהן)",
  e2016:
    "מבחן 2016 סמסטר ב' מועד א' (גיא כהן, 20.07.16) + פתרון סטודנט (ציון 90)",
  e2024b: "מבחן 2024 מועד ב' — שאלון מצולם (שתי שאלות, 50 נק' כל אחת)",
  e2014:
    "מבחן 2014 סמסטר ב' מועד ב' (גיא כהן, 25.07.14) + פתרון סטודנט (ציון 99)",
  e2015: "מבחן 2015 סמסטר ב' מועד א' (גיא כהן)",
  e2025b: "מבחן 2025 סמסטר א' מועד ב' (גיא כהן, 03.03.25) — שאלון סרוק",
  e2022b: "מבחן 2022 סמסטר א' מועד ב' (גיא כהן)",
  e2023: "מבחן 2023 סמסטר א' מועד א' (גיא כהן)",
  e2022c: "מבחן 2022 סמסטר ב' מועד ג' (גיא כהן)",
  e2026: "מבחן 2026 סמסטר א' מועד א' (גיא כהן)",
  d2012b: "מועד ב׳ סמסטר א׳ 2012 (בועז רפאלי ונועם שבתאי, 22/02/2012) + פתרון",
  d2016a: "מועד א׳ סמסטר א׳ 2016 (בועז רפאלי, 03/02/2016) + פתרון",
  d2019a: "מועד א׳ סמסטר א׳ תשע״ט 2019 (תרצה רוטנברג)",
  d2023: "מועד א׳ סמסטר א׳ תשפ״ג 2023 (ניר שלזינגר)",
  d2024: "מועד א׳ סמסטר א׳ תשפ״ד 2024 (יקיר חדד)",
  d2022: "מועד א׳ סמסטר א׳ תשפ״ב 2022 (תרצה רוטנברג, ניר שלזינגר)",
  d2025a: "מועד א׳ חורף 2025 (ביליק, 20/02/2025) + פתרון",
  d2025b: "מועד ב׳ חורף 2025 (ביליק, 13/03/2025) + פתרון",
  d2026a: "מועד א׳ חורף 2026 (ביליק)",
};

export const PLAN: PlanSection[] = [
  {
    title: "שבוע 1 – בסיס",
    subtitle: "במקביל לסמסטר: נושאים ודפי תרגול, ומבחן קל ראשון",
    days: [
      {
        date: "2026-12-20",
        items: [
          {
            course: R,
            task: "נושאים 1–3: סיכום, נוסחאות ושאלות ברמה קלה",
            link: "topics",
          },
        ],
      },
      {
        date: "2026-12-21",
        items: [
          {
            course: D,
            task: "דפי תרגול 1–2 (דגימה, שחזור, ZOH)",
            link: "sheets",
          },
        ],
      },
      {
        date: "2026-12-22",
        items: [{ course: R, task: "נושאים 4–6, ברמה קלה", link: "topics" }],
      },
      {
        date: "2026-12-23",
        items: [
          {
            course: E,
            task: "נושאים: מעגלים מסדר ראשון ושני, ברמה קלה",
            link: "topics",
          },
        ],
      },
      {
        date: "2026-12-24",
        items: [
          {
            course: D,
            task: "דפי תרגול 3–4 (דגימה מוכללת, DFT)",
            link: "sheets",
          },
        ],
      },
      {
        date: "2026-12-25",
        items: [
          { course: R, task: "נושאים 7–12", link: "topics" },
          {
            course: D,
            task: "דפי תרגול 5–6 (קונבולוציה מעגלית, FFT)",
            link: "sheets",
          },
        ],
      },
      {
        date: "2026-12-26",
        items: [
          { course: R, task: "מבחן מלא ראשון (הקל ביותר)", exam: T.r2019a },
        ],
      },
    ],
  },
  {
    title: "שבוע 2 – מבחנים קלים",
    subtitle: "חצי מבחן ביום חול, מבחן מלא בסוף השבוע",
    days: [
      {
        date: "2026-12-27",
        items: [
          {
            course: D,
            task: "דפי תרגול 7–8 (סינון סדרות ארוכות, מסננים)",
            link: "sheets",
          },
        ],
      },
      {
        date: "2026-12-28",
        items: [{ course: R, task: "חצי ראשון", exam: T.r2018b }],
      },
      {
        date: "2026-12-29",
        items: [
          { course: R, task: "חצי שני + בדיקה מול הפתרון", exam: T.r2018b },
        ],
      },
      {
        date: "2026-12-30",
        items: [{ course: E, task: "חצי ראשון", exam: T.e2013 }],
      },
      {
        date: "2026-12-31",
        items: [{ course: E, task: "חצי שני + בדיקה", exam: T.e2013 }],
      },
      {
        date: "2027-01-01",
        items: [{ course: D, task: "מבחן מלא", exam: T.d2012b }],
      },
      {
        date: "2027-01-02",
        items: [{ course: R, task: "מבחן מלא", exam: T.r2023a }],
      },
    ],
  },
  {
    title: "שבוע 3 – מבחנים בינוניים",
    subtitle: "עד 12.1 – סוגרים את אקראיים, כי בתקופת המבחנים יש לו רק יום אחד",
    days: [
      {
        date: "2027-01-03",
        items: [{ course: D, task: "חצי ראשון", exam: T.d2016a }],
      },
      {
        date: "2027-01-04",
        items: [{ course: D, task: "חצי שני + בדיקה", exam: T.d2016a }],
      },
      {
        date: "2027-01-05",
        items: [{ course: R, task: "חצי ראשון", exam: T.r2021b }],
      },
      {
        date: "2027-01-06",
        items: [{ course: R, task: "חצי שני + בדיקה", exam: T.r2021b }],
      },
      {
        date: "2027-01-07",
        items: [{ course: D, task: "חצי ראשון", exam: T.d2019a }],
      },
      {
        date: "2027-01-08",
        items: [{ course: E, task: "מבחן מלא", exam: T.e2020 }],
      },
      {
        date: "2027-01-09",
        items: [
          { course: R, task: "סימולציה בזמן אמת (טיימר מבחן)", exam: T.r2026b },
        ],
      },
      {
        date: "2027-01-10",
        items: [{ course: D, task: "חצי שני + בדיקה", exam: T.d2019a }],
      },
      {
        date: "2027-01-11",
        items: [{ course: R, task: "חצי ראשון", exam: T.r2024b }],
      },
      {
        date: "2027-01-12",
        items: [
          { course: R, task: "חצי שני + בדיקה", exam: T.r2024b },
          {
            course: R,
            task: 'מעבר על כל מה שסימנת "לא הצלחתי" – לקראת 25.1',
            link: "topics",
          },
        ],
      },
    ],
  },
  {
    title: "תקופת מבחנים – מבוא להנדסת חשמל",
    subtitle: "רק חשמל. כל יום: מבחן בזמן אמת, בדיקה, וחזרה על נושאים חלשים",
    days: [
      {
        date: "2027-01-13",
        items: [
          { course: E, task: 'חזרה על "התקשיתי"/"לא הצלחתי"', link: "topics" },
          { course: E, task: "מבחן מלא", exam: T.e2016 },
        ],
      },
      {
        date: "2027-01-14",
        items: [{ course: E, task: "מבחן מלא", exam: T.e2024b }],
      },
      {
        date: "2027-01-15",
        items: [{ course: E, task: "מבחן מלא", exam: T.e2014 }],
      },
      {
        date: "2027-01-16",
        items: [{ course: E, task: "מבחן מלא", exam: T.e2015 }],
      },
      {
        date: "2027-01-17",
        items: [{ course: E, task: "מבחן מלא", exam: T.e2025b }],
      },
      {
        date: "2027-01-18",
        items: [{ course: E, task: "מבחן מלא", exam: T.e2022b }],
      },
      {
        date: "2027-01-19",
        items: [{ course: E, task: "מבחן מלא", exam: T.e2023 }],
      },
      {
        date: "2027-01-20",
        items: [{ course: E, task: "מבחן מלא", exam: T.e2022c }],
      },
      {
        date: "2027-01-21",
        items: [
          { course: E, task: "סימולציה – המבחן העדכני ביותר", exam: T.e2026 },
        ],
      },
      {
        date: "2027-01-22",
        items: [
          {
            course: E,
            task: 'שאלות חוזרות ("השאלה חוזרת גם ב") וטעויות',
            link: "topics",
          },
        ],
      },
      {
        date: "2027-01-23",
        items: [{ course: E, task: "נוסחאות וחזרה קלה", link: "topics" }],
        note: "לישון מוקדם",
      },
      { date: "2027-01-24", items: [], test: E },
    ],
  },
  {
    title: "תקופת מבחנים – אותות ותהליכים אקראיים",
    subtitle: "יום אחד בלבד – לכן רוב העבודה נעשתה עד 12.1",
    days: [
      {
        date: "2027-01-25",
        items: [
          {
            course: R,
            task: "בוקר: סיכומים, נוסחאות וטעויות נפוצות בכל נושא",
            link: "topics",
          },
          { course: R, task: "צהריים: סימולציה בזמן אמת", exam: T.r2026a },
          { course: R, task: 'ערב: מעבר על "לא הצלחתי"', link: "topics" },
        ],
      },
      { date: "2027-01-26", items: [], test: R },
    ],
  },
  {
    title: "תקופת מבחנים – מבוא לעיבוד אותות",
    subtitle: "רק עיבוד אותות, מהקל לקשה",
    days: [
      {
        date: "2027-01-27",
        items: [
          { course: D, task: "מבחן מלא", exam: T.d2023 },
          { course: D, task: "חזרה על דפי התרגול", link: "sheets" },
        ],
      },
      {
        date: "2027-01-28",
        items: [
          { course: D, task: "מבחן מלא", exam: T.d2024 },
          { course: D, task: "מבחן מלא", exam: T.d2022 },
        ],
      },
      {
        date: "2027-01-29",
        items: [
          { course: D, task: "מבחן מלא", exam: T.d2025a },
          { course: D, task: "מבחן מלא", exam: T.d2025b },
        ],
      },
      {
        date: "2027-01-30",
        items: [
          { course: D, task: "סימולציה בזמן אמת", exam: T.d2026a },
          { course: D, task: 'מעבר על "לא הצלחתי"', link: "topics" },
        ],
      },
      { date: "2027-01-31", items: [], test: D },
    ],
  },
];
