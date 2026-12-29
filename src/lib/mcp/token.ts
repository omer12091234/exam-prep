import { createHash, randomBytes } from "node:crypto";
import { db } from "@/lib/db";

export const newSecret = () => randomBytes(32).toString("base64url");
export const hashSecret = (secret: string) =>
  createHash("sha256").update(secret).digest("hex");

/** Ends the connections that were approved with the personal key. */
const dropKeyGrants = (userId: string) => [
  db.mcpCode.deleteMany({ where: { userId, viaKey: true } }),
  db.mcpSession.deleteMany({ where: { userId, viaKey: true } }),
];

/** Creates the user's personal key; an earlier key and what it connected stop working. */
export async function issueMcpKey(userId: string) {
  const key = newSecret();
  const tokenHash = hashSecret(key);
  await db.$transaction([
    ...dropKeyGrants(userId),
    db.mcpToken.upsert({
      where: { userId },
      update: { tokenHash, createdAt: new Date(), lastUsedAt: null },
      create: { userId, tokenHash },
    }),
  ]);
  return key;
}

export async function revokeMcpKey(userId: string) {
  await db.$transaction([
    db.mcpToken.deleteMany({ where: { userId } }),
    ...dropKeyGrants(userId),
  ]);
}

/** Owner of a personal key, or null. */
export const keyOwner = (key: string) =>
  db.mcpToken.findUnique({
    where: { tokenHash: hashSecret(key) },
    select: { userId: true, canWrite: true },
  });

const role = { user: { select: { role: true } } } as const;
/** Minute resolution is enough for "last used" and saves a write per call. */
const stale = (d: Date | null) => !d || Date.now() - d.getTime() > 60_000;

/**
 * Who a bearer token belongs to: a personal key or an OAuth access token. Read from the
 * database on every call, so revoking access or an admin role takes effect at once.
 */
export async function mcpAccess(bearer: string) {
  const hash = hashSecret(bearer);
  const lastUsedAt = new Date();
  const key = await db.mcpToken.findUnique({
    where: { tokenHash: hash },
    include: role,
  });
  if (key) {
    if (stale(key.lastUsedAt))
      await db.mcpToken.updateMany({
        where: { tokenHash: hash },
        data: { lastUsedAt },
      });
    return access(key);
  }
  const session = await db.mcpSession.findUnique({
    where: { accessHash: hash },
    include: role,
  });
  if (!session || session.accessExpiresAt < new Date()) return null;
  if (stale(session.lastUsedAt))
    await db.mcpSession.updateMany({
      where: { id: session.id },
      data: { lastUsedAt },
    });
  return access(session);
}

const access = (row: {
  userId: string;
  canWrite: boolean;
  user: { role: string };
}) => ({
  userId: row.userId,
  canWrite: row.canWrite,
  isAdmin: row.user.role === "ADMIN",
});
