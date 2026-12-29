"use client";

import { useState, useTransition } from "react";
import {
  createMcpKey,
  deleteMcpKey,
  disconnectMcp,
  setMcpKeyCanWrite,
} from "@/app/actions/mcp";

const BUTTON =
  "rounded-lg border border-neutral-300 px-4 py-2 text-sm disabled:opacity-50 dark:border-neutral-700";
const DANGER = `${BUTTON} text-red-700 dark:text-red-400`;

function CopyField({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <code
        dir="ltr"
        className="min-w-0 flex-1 rounded bg-neutral-100 p-2 text-xs break-all select-all dark:bg-neutral-900"
      >
        {value}
      </code>
      <button
        type="button"
        className={BUTTON}
        onClick={() =>
          navigator.clipboard.writeText(value).then(
            () => setCopied(true),
            () => {},
          )
        }
      >
        {copied ? "הועתק ✓" : "העתקה"}
      </button>
    </div>
  );
}

/** Settings: the MCP address, the connected apps and the personal key. */
export function McpSettings({
  url,
  apiKey,
  sessions,
}: {
  url: string;
  apiKey: {
    canWrite: boolean;
    created: string;
    lastUsed: string | null;
  } | null;
  sessions: {
    id: string;
    app: string;
    canWrite: boolean;
    viaKey: boolean;
    created: string;
    lastUsed: string | null;
  }[];
}) {
  const [newKey, setNewKey] = useState<string | null>(null);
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

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="mb-2 text-sm font-semibold">
          כתובת השרת (אותה כתובת לכולם)
        </p>
        <CopyField value={url} />
        <ol className="mt-3 list-decimal space-y-1 ps-5 text-sm">
          <li>
            ב-claude.ai פותחים{" "}
            <span dir="ltr">Settings → Connectors → Add custom connector</span>.
          </li>
          <li>מדביקים את הכתובת. שדות ה-OAuth נשארים ריקים.</li>
          <li>
            לוחצים <span dir="ltr">Connect</span>, נכנסים עם המשתמש באתר (או עם
            מפתח אישי) ומאשרים.
          </li>
        </ol>
      </div>

      {sessions.length > 0 && (
        <div>
          <p className="mb-2 text-sm font-semibold">חיבורים פעילים</p>
          <ul className="flex flex-col gap-2">
            {sessions.map((s) => (
              <li
                key={s.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-neutral-200 p-3 text-sm dark:border-neutral-800"
              >
                <span>
                  <strong>{s.app}</strong> ·{" "}
                  {s.canWrite ? "קריאה וסימון" : "קריאה בלבד"}
                  {s.viaKey && " · חובר עם מפתח"}
                  <span className="block text-neutral-500">
                    חובר ב-{s.created}
                    {s.lastUsed && ` · שימוש אחרון: ${s.lastUsed}`}
                  </span>
                </span>
                <button
                  type="button"
                  className={DANGER}
                  disabled={pending}
                  onClick={() => run(() => disconnectMcp(s.id))}
                >
                  ניתוק
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex flex-col gap-3">
        <div>
          <p className="text-sm font-semibold">מפתח אישי</p>
          <p className="text-sm text-neutral-500">
            במקום כניסה עם המשתמש: מדביקים אותו במסך החיבור, או שולחים אותו
            בכותרת <code dir="ltr">Authorization: Bearer</code> באפליקציות
            שתומכות בזה. המפתח סודי: מי שמחזיק בו רואה את ההתקדמות שלך.
          </p>
        </div>
        {newKey && (
          <div className="rounded-xl border border-green-600 p-3">
            <p className="mb-2 text-sm font-semibold">
              המפתח מוצג פעם אחת בלבד. מעתיקים אותו עכשיו:
            </p>
            <CopyField key={newKey} value={newKey} />
          </div>
        )}
        {apiKey && (
          <>
            <p className="text-sm text-neutral-500">
              מפתח פעיל מ-{apiKey.created} ·{" "}
              {apiKey.lastUsed
                ? `שימוש אחרון: ${apiKey.lastUsed}`
                : "עוד לא היה בשימוש ישיר"}
            </p>
            <label className="flex items-start gap-3 text-sm">
              <input
                type="checkbox"
                className="mt-0.5 size-4"
                checked={apiKey.canWrite}
                disabled={pending}
                onChange={(e) => {
                  const on = e.target.checked;
                  run(() => setMcpKeyCanWrite(on));
                }}
              />
              <span>
                לאפשר למפתח גם לסמן סטטוס של סעיפים ומשימות. בלי הסימון הוא
                לקריאה בלבד.
              </span>
            </label>
          </>
        )}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={BUTTON}
            disabled={pending}
            onClick={() => {
              if (
                apiKey &&
                !confirm("המפתח הקודם וכל מה שחובר איתו יפסיקו לעבוד. להמשיך?")
              )
                return;
              run(async () => setNewKey(await createMcpKey()));
            }}
          >
            {apiKey ? "החלפה במפתח חדש" : "יצירת מפתח"}
          </button>
          {apiKey && (
            <button
              type="button"
              className={DANGER}
              disabled={pending}
              onClick={() =>
                run(async () => {
                  await deleteMcpKey();
                  setNewKey(null);
                })
              }
            >
              ביטול המפתח
            </button>
          )}
        </div>
      </div>
      {error && (
        <p role="alert" className="text-sm text-red-700 dark:text-red-400">
          הפעולה לא הצליחה, כדאי לנסות שוב.
        </p>
      )}
    </div>
  );
}
