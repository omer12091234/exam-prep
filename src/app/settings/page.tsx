import { Suspense } from "react";
import { CourseChooser } from "@/components/CourseChooser";
import { McpLink } from "@/components/McpLink";
import { requireUser } from "@/lib/auth";
import { allCourses, enrolledIds } from "@/lib/courses";
import { db } from "@/lib/db";

const when = (d: Date) =>
  d.toLocaleString("he-IL", {
    timeZone: "Asia/Jerusalem",
    dateStyle: "short",
    timeStyle: "short",
  });

export default function SettingsPage() {
  return (
    <main className="mx-auto w-full max-w-2xl p-6">
      <h1 className="mb-1 text-2xl font-bold">הגדרות</h1>
      <p className="mb-6 text-neutral-500">
        מסמנים קורס כדי להוסיף אותו ומבטלים סימון כדי להסיר. ההתקדמות בקורס
        שהוסר נשמרת וחוזרת אם מוסיפים אותו שוב.
      </p>
      <Suspense fallback={<p className="text-neutral-500">טוען…</p>}>
        <Settings />
      </Suspense>
    </main>
  );
}

async function Settings() {
  const user = await requireUser();
  const [courses, selected, mcp] = await Promise.all([
    allCourses(),
    enrolledIds(user.id),
    db.mcpToken.findUnique({ where: { userId: user.id } }),
  ]);
  return (
    <>
      <p className="mb-4 text-sm text-neutral-500" dir="ltr">
        {user.email}
      </p>
      <CourseChooser
        courses={courses}
        selected={selected}
        displayName={user.displayName}
        submitLabel="שמירה"
      />
      <section className="mt-10 border-t border-neutral-200 pt-6 dark:border-neutral-800">
        <h2 className="mb-1 text-lg font-bold">חיבור ל-Claude</h2>
        <p className="mb-4 text-sm text-neutral-500">
          קישור אישי שמחבר את חשבון ה-Claude שלך לאתר, בלי מפתח API. בשיחה עם
          Claude אפשר לשאול על כל שאלה מהמבחנים, לקבל רמזים ולראות מה כדאי לחזור
          עליו. הקישור סודי: מי שמחזיק בו רואה את ההתקדמות שלך.
        </p>
        <McpLink
          link={
            mcp && {
              canWrite: mcp.canWrite,
              created: when(mcp.createdAt),
              lastUsed: mcp.lastUsedAt && when(mcp.lastUsedAt),
            }
          }
        />
      </section>
    </>
  );
}
