/**
 * The site's MCP tools: Claude (the user's own account) finds exams, reads questions with
 * their figures and solutions, and sees the user's progress and study plan.
 */
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";
import { db } from "@/lib/db";
import { examTitle } from "@/lib/courses";
import {
  PLAN_DAYS,
  clock,
  daySchedule,
  israelToday,
  planTaskKey,
} from "@/lib/planSchedule";
import { setPlanTask } from "@/lib/planTasks";
import { countStatuses, courseStats, subStatuses } from "@/lib/progress";

type Access = {
  userId: string;
  canWrite: boolean;
  isAdmin: boolean;
  origin: string;
};

const COURSES = ["intro-ee-1", "random-processes", "dsp"] as const;
const STATUSES = ["NOT_SOLVED", "OK", "STRUGGLED", "FAILED"] as const;
const MAX_IMAGES = 12;

const course = z
  .enum(COURSES)
  .describe(
    "intro-ee-1 = מבוא להנדסת חשמל, random-processes = אותות ותהליכים אקראיים, dsp = מבוא לעיבוד אותות",
  );

const INSTRUCTIONS = `Exam-practice site of an electrical engineering student (Hebrew; math in LaTeX). Use it whenever they talk about an exam, a question, a practice sheet, their progress or their study plan.
- Find an exam with search_exams, then read a question with get_question. It returns the crops of the original exam: read the figures from the images, the text alone may miss circuit values or graphs.
- When the student wants to practise, guide with hints and do not reveal the solution unless they ask. Call get_question with include_solution when you need to check their work or they ask for the solution.
- Solutions marked "AI" were written by Claude and are not official: verify them yourself and say so if you find a mistake.
- Answer in the student's language (usually Hebrew) and link to the exam page when useful.`;

const json = (data: unknown): CallToolResult => ({
  content: [{ type: "text", text: JSON.stringify(data, null, 1) }],
});
const fail = (text: string): CallToolResult => ({
  isError: true,
  content: [{ type: "text", text }],
});

/** Crops are static files of the site; Claude needs the bytes to look at them. */
async function imageBlock(origin: string, path: string) {
  try {
    const res = await fetch(new URL(path, origin), {
      signal: AbortSignal.timeout(10_000),
    });
    const mimeType = res.headers.get("content-type") ?? "";
    if (!res.ok || !mimeType.startsWith("image/")) return null;
    const data = Buffer.from(await res.arrayBuffer()).toString("base64");
    return { type: "image" as const, data, mimeType };
  } catch {
    return null;
  }
}

export function createMcpServer({ userId, canWrite, isAdmin, origin }: Access) {
  const server = new McpServer(
    { name: "exam-prep", title: "תרגול מבחנים", version: "1.0.0" },
    { instructions: INSTRUCTIONS },
  );
  const read = { readOnlyHint: true, openWorldHint: false };
  const examUrl = (id: string) => `${origin}/exams/${id}`;

  server.registerTool(
    "search_exams",
    {
      title: "חיפוש מבחנים ודפי תרגול",
      description:
        "Find exams or practice sheets by course, year and words from the title (lecturer, מועד א, סמסטר ב). Returns ids and the student's progress in each.",
      inputSchema: {
        course: course.optional(),
        kind: z.enum(["EXAM", "SHEET"]).default("EXAM"),
        year: z.number().int().optional(),
        query: z
          .string()
          .max(200)
          .optional()
          .describe("Words that must all appear in the title, in Hebrew"),
        limit: z.number().int().min(1).max(100).default(30),
      },
      annotations: read,
    },
    async ({ course, kind, year, query, limit }) => {
      const rows = await db.exam.findMany({
        where: {
          published: true,
          kind,
          year,
          course: course ? { slug: course } : undefined,
        },
        orderBy: [{ year: "desc" }, { sheetNumber: "asc" }, { moed: "asc" }],
        select: {
          id: true,
          title: true,
          year: true,
          semester: true,
          moed: true,
          course: { select: { slug: true } },
          lecturer: { select: { name: true } },
          questions: { select: { subQuestions: { select: { id: true } } } },
        },
      });
      // Titles mix ׳ ' and ״ " – compare without them.
      const norm = (s: string) => s.replace(/["'׳״’]/g, "").toLowerCase();
      const words = norm(query ?? "")
        .split(/\s+/)
        .filter(Boolean);
      const hits = rows.filter((e) => {
        const text = norm(`${examTitle(e)} ${e.lecturer?.name ?? ""}`);
        return words.every((w) => text.includes(w));
      });
      const shown = hits.slice(0, limit);
      const subIds = (e: (typeof rows)[number]) =>
        e.questions.flatMap((q) => q.subQuestions.map((s) => s.id));
      const statuses = await subStatuses(userId, shown.flatMap(subIds));
      return json({
        found: hits.length,
        exams: shown.map((e) => ({
          exam_id: e.id,
          course: e.course.slug,
          title: examTitle(e),
          lecturer: e.lecturer?.name,
          questions: e.questions.length,
          parts: countStatuses(subIds(e), statuses),
          url: examUrl(e.id),
        })),
      });
    },
  );

  server.registerTool(
    "get_exam",
    {
      title: "תוכן מבחן",
      description:
        "Overview of one exam or sheet: every question with its text and parts, topics and the student's status per part. No figures and no solutions; use get_question for those.",
      inputSchema: { exam_id: z.string() },
      annotations: read,
    },
    async ({ exam_id }) => {
      const exam = await db.exam.findFirst({
        where: { id: exam_id, published: true },
        include: {
          course: { select: { slug: true, name: true } },
          lecturer: { select: { name: true } },
          questions: {
            orderBy: { number: "asc" },
            include: {
              subQuestions: {
                orderBy: { order: "asc" },
                include: {
                  topics: { select: { topic: { select: { name: true } } } },
                },
              },
            },
          },
        },
      });
      if (!exam) return fail("Exam not found. Use search_exams to get an id.");
      const statuses = await subStatuses(
        userId,
        exam.questions.flatMap((q) => q.subQuestions.map((s) => s.id)),
      );
      return json({
        exam_id: exam.id,
        title: examTitle(exam),
        course: exam.course.name,
        lecturer: exam.lecturer?.name,
        duration_minutes: exam.durationMinutes,
        allowed_material: exam.aidsNote,
        url: examUrl(exam.id),
        original_file: exam.sourceUrl,
        questions: exam.questions.map((q) => ({
          number: q.number,
          label: q.label ?? undefined,
          points: q.points,
          text: q.stemText,
          parts: q.subQuestions.map((s) => ({
            part_id: s.id,
            label: s.label,
            points: s.points,
            text: s.text,
            topics: s.topics.map((t) => t.topic.name),
            status: statuses.get(s.id) ?? "NOT_SOLVED",
          })),
        })),
      });
    },
  );

  server.registerTool(
    "get_question",
    {
      title: "שאלה מלאה עם שרטוטים",
      description:
        "One question in full: text, Hebrew translation if the source is in another language, the original crops and figures as images, and optionally the solutions and real grader comments.",
      inputSchema: {
        exam_id: z.string(),
        question_number: z
          .number()
          .int()
          .describe("The `number` field from get_exam"),
        include_solution: z
          .boolean()
          .default(false)
          .describe(
            "Only when the student asks for the solution or you are checking their work",
          ),
      },
      annotations: read,
    },
    async ({ exam_id, question_number, include_solution }) => {
      const q = await db.question.findFirst({
        where: {
          examId: exam_id,
          number: question_number,
          exam: { published: true },
        },
        include: {
          exam: true,
          images: { orderBy: { order: "asc" } },
          subQuestions: {
            orderBy: { order: "asc" },
            include: {
              images: { orderBy: { order: "asc" } },
              solutions: true,
              comments: true,
              topics: {
                select: {
                  topic: { select: { name: true, pitfalls: true } },
                },
              },
            },
          },
        },
      });
      if (!q)
        return fail("Question not found. Use get_exam to list the questions.");
      const statuses = await subStatuses(
        userId,
        q.subQuestions.map((s) => s.id),
      );
      const crops = [
        ...q.images.map((i) => ({
          path: i.path,
          caption: i.role === "FIGURE" ? "Figure" : "Question text",
        })),
        ...q.subQuestions.flatMap((s) =>
          s.images.map((i) => ({ path: i.path, caption: `Part ${s.label}` })),
        ),
      ];
      // The same crop can be attached to several parts.
      const unique = [...new Map(crops.map((c) => [c.path, c])).values()];
      const images = await Promise.all(
        unique.slice(0, MAX_IMAGES).map(async (c) => ({
          ...c,
          block: await imageBlock(origin, c.path),
        })),
      );
      const missing =
        unique.length - images.filter((i) => i.block !== null).length;
      const result = json({
        exam: examTitle(q.exam),
        url: examUrl(q.examId),
        question: q.label ?? q.number,
        points: q.points,
        text: q.stemText,
        text_hebrew: q.stemTextHe ?? undefined,
        figures_description: q.figuresNote ?? undefined,
        images_not_shown: missing || undefined,
        original_file: q.exam.sourceUrl ?? undefined,
        // Not transcribed yet: the site has only a short description of each question.
        note: q.stemText
          ? undefined
          : "Only a short description is stored, not the full wording or the data. Tell the student, and ask for a photo of the question or point to original_file.",
        parts: q.subQuestions.map((s) => ({
          part_id: s.id,
          label: s.label,
          points: s.points,
          text: s.text,
          text_hebrew: s.textHe ?? undefined,
          unclear_in_source: s.reviewNote ?? undefined,
          status: statuses.get(s.id) ?? "NOT_SOLVED",
          topics: s.topics.map((t) => t.topic.name),
          ...(include_solution
            ? {
                solutions: s.solutions.map((x) => ({
                  author: x.author,
                  markdown: x.contentMd,
                })),
                grader_comments: s.comments.map((c) => ({
                  text: c.text,
                  points_lost: c.pointsLost,
                  max_points: c.maxPoints,
                })),
                common_mistakes: s.topics.flatMap((t) => t.topic.pitfalls),
              }
            : { has_solution: s.solutions.length > 0 }),
        })),
      });
      for (const { caption, block } of images)
        if (block)
          result.content.push({ type: "text", text: `${caption}:` }, block);
      return result;
    },
  );

  server.registerTool(
    "my_progress",
    {
      title: "ההתקדמות שלי",
      description:
        "The student's progress per course, and the parts they solved, newest first, with status, date and topics. By default only the parts to review: FAILED (לא הצלחתי) and STRUGGLED (התקשיתי); add OK (הצלחתי) to list everything they solved.",
      inputSchema: {
        course: course.optional(),
        topic: z.string().max(100).optional().describe("Part of a topic name"),
        statuses: z
          .array(z.enum(["OK", "STRUGGLED", "FAILED"]))
          .min(1)
          .default(["FAILED", "STRUGGLED"]),
        limit: z.number().int().min(1).max(100).default(30),
      },
      annotations: read,
    },
    async ({ course, topic, statuses, limit }) => {
      const courses = await db.course.findMany({
        where: course
          ? { slug: course }
          : { enrollments: { some: { userId } } },
        select: { id: true, slug: true, name: true },
      });
      const where = {
        userId,
        status: { in: statuses },
        subQuestion: {
          question: {
            exam: {
              published: true,
              courseId: { in: courses.map((c) => c.id) },
            },
          },
          ...(topic
            ? { topics: { some: { topic: { name: { contains: topic } } } } }
            : {}),
        },
      };
      const [stats, total, solvedParts] = await Promise.all([
        courseStats(
          userId,
          courses.map((c) => c.id),
        ),
        db.userProgress.count({ where }),
        db.userProgress.findMany({
          where,
          orderBy: { updatedAt: "desc" },
          take: limit,
          include: {
            subQuestion: {
              include: {
                topics: { select: { topic: { select: { name: true } } } },
                question: {
                  include: {
                    exam: { include: { course: { select: { slug: true } } } },
                  },
                },
              },
            },
          },
        }),
      ]);
      return json({
        courses: courses.map((c) => {
          const s = stats.get(c.id)!;
          return {
            course: c.slug,
            name: c.name,
            parts: s.counts,
            exams: s.exams,
            sheets: s.sheets,
          };
        }),
        parts_total: total,
        parts: solvedParts.map(({ status, updatedAt, subQuestion: s }) => ({
          status,
          updated: updatedAt.toISOString().slice(0, 10),
          course: s!.question.exam.course.slug,
          exam_id: s!.question.examId,
          exam: examTitle(s!.question.exam),
          question_number: s!.question.number,
          part: s!.label,
          part_id: s!.id,
          topics: s!.topics.map((t) => t.topic.name),
        })),
      });
    },
  );

  server.registerTool(
    "study_plan",
    {
      title: "תוכנית הלמידה",
      description:
        "The study plan of one day hour by hour, with exam ids and what is already done. Defaults to today in Israel, or the next planned day.",
      inputSchema: {
        date: z.iso.date().optional().describe("YYYY-MM-DD"),
      },
      annotations: read,
    },
    async ({ date }) => {
      const today = israelToday();
      const day = date
        ? PLAN_DAYS.find((d) => d.date === date)
        : PLAN_DAYS.find((d) => d.date >= today);
      if (!day)
        return fail(
          `No plan for this day. The plan covers ${PLAN_DAYS[0].date} to ${PLAN_DAYS.at(-1)!.date}.`,
        );
      const [done, exams] = await Promise.all([
        db.planTaskDone.findMany({
          where: { userId, key: { startsWith: `${day.date}|` } },
          select: { key: true },
        }),
        db.exam.findMany({
          where: {
            title: { in: day.items.flatMap((i) => (i.exam ? [i.exam] : [])) },
          },
          select: { id: true, title: true },
        }),
      ]);
      const doneKeys = new Set(done.map((d) => d.key));
      return json({
        today,
        date: day.date,
        exam_today: day.test,
        note: day.note,
        url: `${origin}/plan/${day.date}`,
        schedule: daySchedule(day).map((b) => ({
          time: `${clock(b.start)}-${clock(b.end)}`,
          what: b.title,
          ...(b.item && {
            task_key: planTaskKey(day.date, b.item),
            course: b.item.course,
            exam: b.item.exam,
            exam_id: exams.find((e) => e.title === b.item!.exam)?.id,
            done: doneKeys.has(planTaskKey(day.date, b.item)),
          }),
        })),
      });
    },
  );

  if (isAdmin)
    server.registerTool(
      "site_users",
      {
        title: "משתמשי האתר (מנהל)",
        description:
          "Admin only: how many users are registered, how many joined and were active lately, and how many are enrolled in each course. Totals only, no personal details.",
        inputSchema: {},
        annotations: read,
      },
      async () => {
        const weekAgo = new Date(Date.now() - 7 * 86_400_000);
        const [users, admins, joined, active, courses] = await Promise.all([
          db.user.count(),
          db.user.count({ where: { role: "ADMIN" } }),
          db.user.count({ where: { createdAt: { gte: weekAgo } } }),
          db.user.count({
            where: { progress: { some: { updatedAt: { gte: weekAgo } } } },
          }),
          db.course.findMany({
            select: { name: true, _count: { select: { enrollments: true } } },
          }),
        ]);
        return json({
          users,
          admins,
          joined_last_7_days: joined,
          updated_progress_last_7_days: active,
          enrolled_per_course: courses.map((c) => ({
            course: c.name,
            users: c._count.enrollments,
          })),
        });
      },
    );

  if (!canWrite) return server;

  const write = {
    readOnlyHint: false,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false,
  };

  server.registerTool(
    "set_part_status",
    {
      title: "עדכון סטטוס של סעיף",
      description:
        "Save how the student did on one part: OK (הצלחתי), STRUGGLED (התקשיתי), FAILED (לא הצלחתי) or NOT_SOLVED. Only when they ask for it or agree.",
      inputSchema: { part_id: z.string(), status: z.enum(STATUSES) },
      annotations: write,
    },
    async ({ part_id, status }) => {
      const sub = await db.subQuestion.findFirst({
        where: { id: part_id, question: { exam: { published: true } } },
        select: { id: true },
      });
      if (!sub) return fail("Part not found.");
      await db.userProgress.upsert({
        where: { userId_subQuestionId: { userId, subQuestionId: part_id } },
        update: { status },
        create: { userId, subQuestionId: part_id, status },
      });
      return json({ saved: true, part_id, status });
    },
  );

  server.registerTool(
    "set_plan_task_done",
    {
      title: "סימון משימה בתוכנית",
      description:
        "Mark a study-plan task as done or not done, by the task_key from study_plan. Only when the student asks for it or agrees.",
      inputSchema: { task_key: z.string(), done: z.boolean() },
      annotations: write,
    },
    async ({ task_key, done }) => {
      if (!(await setPlanTask(userId, task_key, done)))
        return fail("Unknown task_key. Use study_plan to get it.");
      return json({ saved: true, task_key, done });
    },
  );

  return server;
}
