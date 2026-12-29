import { Suspense } from "react";
import { headers } from "next/headers";
import { McpApprove } from "@/components/McpApprove";
import { currentUser } from "@/lib/auth";
import { clientName, parseAuthorize, siteOrigin } from "@/lib/mcp/oauth";
import { requestOrigin } from "@/lib/requestOrigin";

export const metadata = { title: "חיבור ל-Claude" };

type Props = PageProps<"/oauth/authorize">;

export default function AuthorizePage({ searchParams }: Props) {
  return (
    <main className="mx-auto w-full max-w-md p-6">
      <Suspense fallback={<p className="text-neutral-500">טוען…</p>}>
        <Authorize searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Authorize({ searchParams }: Pick<Props, "searchParams">) {
  const params = Object.fromEntries(
    Object.entries(await searchParams).filter(
      (e): e is [string, string] => typeof e[1] === "string",
    ),
  );
  const origin = siteOrigin(requestOrigin(await headers()));
  const req = parseAuthorize((k) => params[k], origin);
  if (!req)
    return (
      <>
        <h1 className="mb-2 text-2xl font-bold">בקשת החיבור לא תקינה</h1>
        <p>צריך להתחיל את החיבור מחדש מהאפליקציה. לא נמסר שום מידע.</p>
      </>
    );
  const user = await currentUser();
  const app = clientName(req.redirectUri);
  return (
    <>
      <h1 className="mb-2 text-2xl font-bold">{app} מבקש להתחבר לאתר</h1>
      <p className="mb-6 text-sm text-neutral-500">
        אחרי האישור תהיה לו גישה למבחנים, להתקדמות שלך ולתוכנית הלמידה. אפשר
        לנתק בכל רגע בהגדרות. התשובה תישלח אל{" "}
        <span dir="ltr">{new URL(req.redirectUri).host}</span>.
      </p>
      <McpApprove
        params={params}
        user={user && { name: user.displayName, email: user.email }}
        loginHref={`/login?next=${encodeURIComponent(`/oauth/authorize?${new URLSearchParams(params)}`)}`}
      />
    </>
  );
}
