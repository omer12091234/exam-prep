"use client";

import { useActionState } from "react";
import { decideMcpAccess } from "@/app/actions/mcp";

const PRIMARY =
  "rounded-lg bg-neutral-900 px-4 py-2 text-white disabled:opacity-50 dark:bg-white dark:text-black";
const SECONDARY =
  "rounded-lg border border-neutral-300 px-4 py-2 disabled:opacity-50 dark:border-neutral-700";

/** Approval form of /oauth/authorize: as the signed-in user, or with a personal key. */
export function McpApprove({
  params,
  user,
  loginHref,
}: {
  params: Record<string, string>;
  user: { name: string | null; email: string } | null;
  loginHref: string;
}) {
  const [error, action, pending] = useActionState(decideMcpAccess, null);
  const hidden = Object.entries(params).map(([k, v]) => (
    <input key={k} type="hidden" name={k} value={v} />
  ));
  const write = (
    <label className="flex items-start gap-3 text-sm">
      <input type="checkbox" name="write" className="mt-0.5 size-4" />
      <span>
        לאפשר גם לסמן סטטוס של סעיפים ומשימות שבוצעו. בלי הסימון הגישה היא
        לקריאה בלבד.
      </span>
    </label>
  );

  return (
    <div className="flex flex-col gap-6">
      {error && (
        <p role="alert" className="text-sm text-red-700 dark:text-red-400">
          {error}
        </p>
      )}

      {user ? (
        <form action={action} className="flex flex-col gap-4">
          {hidden}
          <p>
            החשבון שיחובר: <strong>{user.name ?? user.email}</strong>
            {user.name && (
              <span className="block text-sm text-neutral-500" dir="ltr">
                {user.email}
              </span>
            )}
          </p>
          {write}
          <div className="flex gap-2">
            <button
              name="decision"
              value="approve"
              disabled={pending}
              className={PRIMARY}
            >
              אישור וחיבור
            </button>
            <button
              name="decision"
              value="deny"
              disabled={pending}
              className={SECONDARY}
            >
              ביטול
            </button>
          </div>
        </form>
      ) : (
        // A full page load: the sign-in page reads ?next= from the address.
        <a href={loginHref} className={`${PRIMARY} text-center`}>
          כניסה עם המשתמש שלי באתר
        </a>
      )}

      <details
        open={!user}
        className="border-t border-neutral-200 pt-4 dark:border-neutral-800"
      >
        <summary className="cursor-pointer text-sm">
          חיבור עם מפתח אישי במקום
        </summary>
        <form action={action} className="mt-3 flex flex-col gap-4">
          {hidden}
          <label className="flex flex-col gap-1 text-sm">
            מפתח אישי (נוצר בהגדרות באתר)
            <input
              name="key"
              type="password"
              dir="ltr"
              required
              autoComplete="off"
              className="rounded-lg border border-neutral-300 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-900"
            />
          </label>
          {write}
          <button
            name="decision"
            value="key"
            disabled={pending}
            className={`${SECONDARY} self-start`}
          >
            חיבור עם המפתח
          </button>
        </form>
      </details>
    </div>
  );
}
