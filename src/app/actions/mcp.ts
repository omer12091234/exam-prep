"use server";

import { refresh } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { issueMcpToken } from "@/lib/mcp/token";

/** Creates the user's Claude link (an earlier link stops working). Returned once, never stored. */
export async function createMcpLink() {
  const user = await requireUser();
  const token = await issueMcpToken(user.id);
  refresh();
  return token;
}

export async function revokeMcpLink() {
  const user = await requireUser();
  await db.mcpToken.deleteMany({ where: { userId: user.id } });
  refresh();
}

/** May Claude save statuses and done tasks, or only read. */
export async function setMcpCanWrite(canWrite: boolean) {
  const user = await requireUser();
  await db.mcpToken.updateMany({
    where: { userId: user.id },
    data: { canWrite: canWrite === true },
  });
  refresh();
}
