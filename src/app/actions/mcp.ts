"use server";

import { refresh } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { currentUser, requireUser } from "@/lib/auth";
import {
  issueCode,
  parseAuthorize,
  returnUrl,
  siteOrigin,
} from "@/lib/mcp/oauth";
import { issueMcpKey, keyOwner, revokeMcpKey } from "@/lib/mcp/token";
import { requestOrigin } from "@/lib/requestOrigin";

/** Creates the user's personal key (an earlier one stops working). Returned once, never stored. */
export async function createMcpKey() {
  const user = await requireUser();
  const key = await issueMcpKey(user.id);
  refresh();
  return key;
}

export async function deleteMcpKey() {
  const user = await requireUser();
  await revokeMcpKey(user.id);
  refresh();
}

/** May apps that use the key also save statuses and done tasks, or only read. */
export async function setMcpKeyCanWrite(canWrite: boolean) {
  const user = await requireUser();
  await db.mcpToken.updateMany({
    where: { userId: user.id },
    data: { canWrite: canWrite === true },
  });
  // Connections approved with the key never have more access than the key.
  if (canWrite !== true) {
    const viaKey = {
      where: { userId: user.id, viaKey: true },
      data: { canWrite: false },
    };
    await db.mcpCode.updateMany(viaKey);
    await db.mcpSession.updateMany(viaKey);
  }
  refresh();
}

export async function disconnectMcp(id: string) {
  const user = await requireUser();
  await db.mcpSession.deleteMany({ where: { id, userId: user.id } });
  refresh();
}

/** The approval screen: back to the app with a one-time code, or with a refusal. */
export async function decideMcpAccess(
  _prev: string | null,
  form: FormData,
): Promise<string | null> {
  const str = (k: string) => {
    const v = form.get(k);
    return typeof v === "string" ? v : null;
  };
  const origin = siteOrigin(requestOrigin(await headers()));
  // Checked again: the hidden fields come from the browser.
  const req = parseAuthorize(str, origin);
  if (!req) return "הבקשה לא תקינה. צריך להתחיל את החיבור מחדש מהאפליקציה.";
  if (str("decision") === "deny")
    redirect(returnUrl(req, origin, { error: "access_denied" }));

  const wantsWrite = str("write") === "on";
  let grant;
  if (str("decision") === "key") {
    const owner = await keyOwner((str("key") ?? "").trim());
    if (!owner) return "המפתח לא נכון או שבוטל.";
    grant = {
      userId: owner.userId,
      canWrite: wantsWrite && owner.canWrite,
      viaKey: true,
    };
  } else {
    const user = await currentUser();
    if (!user) return "החיבור לאתר פג. צריך להיכנס שוב.";
    grant = { userId: user.id, canWrite: wantsWrite, viaKey: false };
  }
  const code = await issueCode(req, grant);
  redirect(returnUrl(req, origin, { code }));
}
