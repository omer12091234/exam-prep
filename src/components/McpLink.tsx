"use client";

import { useState, useTransition } from "react";
import {
  createMcpLink,
  revokeMcpLink,
  setMcpCanWrite,
} from "@/app/actions/mcp";

/** Settings: the personal link that connects the user's Claude account to the site. */
export function McpLink({
  link,
}: {
  link: { canWrite: boolean; created: string; lastUsed: string | null } | null;
}) {
  const [url, setUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState(false);
  const [pending, startTransition] = useTransition();

  const run = (action: () => Promise<void>) => {
    setError(false);
    startTransition(async () => {
      try {
        await action();
      } catch {
        setError(true);
      }
    });
  };

  const create = () => {
    if (
      link &&
      !confirm(
        "הקישור הקודם יפסיק לעבוד, ויהיה צריך לחבר מחדש ב-Claude. להמשיך?",
      )
    )
      return;
    run(async () => {
      const token = await createMcpLink();
      setCopied(false);
      setUrl(`${location.origin}/api/mcp/${token}`);
    });
  };

  const button =
    "rounded-lg border border-neutral-300 px-4 py-2 text-sm disabled:opacity-50 dark:border-neutral-700";

  return (
    <div className="flex flex-col gap-4">
      {url && (
        <div className="rounded-xl border border-green-600 p-3">
          <p className="mb-2 text-sm font-semibold">
            הקישור מוצג פעם אחת בלבד. מעתיקים אותו עכשיו:
          </p>
          <code
            dir="ltr"
            className="mb-2 block rounded bg-neutral-100 p-2 text-xs break-all select-all dark:bg-neutral-900"
          >
            {url}
          </code>
          <button
            type="button"
            className={button}
            onClick={() =>
              navigator.clipboard.writeText(url).then(
                () => setCopied(true),
                () => setError(true),
              )
            }
          >
            {copied ? "הועתק ✓" : "העתקה"}
          </button>
          <ol className="mt-3 list-decimal space-y-1 ps-5 text-sm">
            <li>
              ב-claude.ai פותחים{" "}
              <span dir="ltr">
                Settings → Connectors → Add custom connector
              </span>
              .
            </li>
            <li>
              נותנים שם (למשל &quot;תרגול מבחנים&quot;) ומדביקים את הקישור בשדה
              הכתובת. שדות ה-OAuth נשארים ריקים.
            </li>
            <li>
              בשיחה חדשה מוודאים שהמחבר דלוק, ושואלים: &quot;מה יש לי ללמוד
              היום?&quot;
            </li>
          </ol>
        </div>
      )}

      {link && (
        <>
          <p className="text-sm text-neutral-500">
            קישור פעיל מ-{link.created} ·{" "}
            {link.lastUsed
              ? `שימוש אחרון: ${link.lastUsed}`
              : "עוד לא היה בשימוש"}
          </p>
          <label className="flex items-start gap-3 text-sm">
            <input
              type="checkbox"
              className="mt-0.5 size-4"
              checked={link.canWrite}
              disabled={pending}
              onChange={(e) => {
                const on = e.target.checked;
                run(() => setMcpCanWrite(on));
              }}
            />
            <span>
              לאפשר ל-Claude גם לסמן סטטוס של סעיפים ומשימות שבוצעו. בלי הסימון
              הוא רק קורא.
            </span>
          </label>
        </>
      )}

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className={button}
          disabled={pending}
          onClick={create}
        >
          {link ? "החלפה בקישור חדש" : "יצירת קישור"}
        </button>
        {link && (
          <button
            type="button"
            className={`${button} text-red-700 dark:text-red-400`}
            disabled={pending}
            onClick={() =>
              run(async () => {
                await revokeMcpLink();
                setUrl(null);
              })
            }
          >
            ביטול הקישור
          </button>
        )}
      </div>
      {error && (
        <p role="alert" className="text-sm text-red-700 dark:text-red-400">
          הפעולה לא הצליחה, כדאי לנסות שוב.
        </p>
      )}
    </div>
  );
}
