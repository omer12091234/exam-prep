import { createHash, randomBytes } from "node:crypto";
import { db } from "@/lib/db";

const hash = (token: string) =>
  createHash("sha256").update(token).digest("hex");

/** Creates the user's link secret, replacing (and so revoking) an earlier one. */
export async function issueMcpToken(userId: string) {
  const token = randomBytes(32).toString("base64url");
  await db.mcpToken.upsert({
    where: { userId },
    update: { tokenHash: hash(token), createdAt: new Date(), lastUsedAt: null },
    create: { userId, tokenHash: hash(token) },
  });
  return token;
}

/** The owner of a link secret, or null when it is unknown or revoked. */
export async function mcpAccess(token: string) {
  if (!/^[\w-]{43}$/.test(token)) return null;
  const row = await db.mcpToken.findUnique({
    where: { tokenHash: hash(token) },
    include: { user: { select: { role: true } } },
  });
  if (!row) return null;
  // Minute resolution is enough for "last used" and saves a write per call.
  if (!row.lastUsedAt || Date.now() - row.lastUsedAt.getTime() > 60_000)
    await db.mcpToken.updateMany({
      where: { tokenHash: row.tokenHash },
      data: { lastUsedAt: new Date() },
    });
  // The role is read on every call, so a demoted admin loses the admin tools at once.
  return {
    userId: row.userId,
    canWrite: row.canWrite,
    isAdmin: row.user.role === "ADMIN",
  };
}
