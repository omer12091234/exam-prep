import { Suspense } from "react";
import { headers } from "next/headers";
import { CourseChooser } from "@/components/CourseChooser";
import { McpSettings } from "@/components/McpSettings";
import { requireUser } from "@/lib/auth";
import { allCourses, enrolledIds } from "@/lib/courses";
import { db } from "@/lib/db";
import { clientNameOf, mcpUrl, siteOrigin } from "@/lib/mcp/oauth";
import { requestOrigin } from "@/lib/requestOrigin";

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
  const [courses, selected, key, sessions] = await Promise.all([
    allCourses(),
    enrolledIds(user.id),
    db.mcpToken.findUnique({ where: { userId: user.id } }),
    db.mcpSession.findMany({
      where: { userId: user.id, refreshExpiresAt: { gt: new Date() } },
      orderBy: { createdAt: "desc" },
    }),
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
          מחבר את חשבון ה-Claude שלך לאתר, בלי מפתח API של Claude. בשיחה אפשר
          לשאול על כל שאלה מהמבחנים, לקבל רמזים ולראות מה כדאי לחזור עליו. כל
          אחד רואה רק את הנתונים שלו.
        </p>
        <McpSettings
          url={mcpUrl(siteOrigin(requestOrigin(await headers())))}
          apiKey={
            key && {
              canWrite: key.canWrite,
              created: when(key.createdAt),
              lastUsed: key.lastUsedAt && when(key.lastUsedAt),
            }
          }
          sessions={sessions.map((s) => ({
            id: s.id,
            app: clientNameOf(s.clientId),
            canWrite: s.canWrite,
            viaKey: s.viaKey,
            created: when(s.createdAt),
            lastUsed: s.lastUsedAt && when(s.lastUsedAt),
          }))}
        />
      </section>
    </>
  );
}
