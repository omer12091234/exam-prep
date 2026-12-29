/**
 * Minimal OAuth 2.1 server for the MCP endpoint: public clients, authorization code with PKCE
 * (S256) and rotating refresh tokens. Its tokens open /api/mcp only.
 */
import { createHash } from "node:crypto";
import { db } from "@/lib/db";
import { hashSecret, newSecret } from "@/lib/mcp/token";

const CODE_MS = 5 * 60_000;
export const ACCESS_SECONDS = 7 * 86_400;
const REFRESH_MS = 90 * 86_400_000;

/** Public origin of the site: fixed in production, the request's own elsewhere. */
export const siteOrigin = (requestOrigin: string) =>
  process.env.VERCEL_ENV === "production" &&
  process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : requestOrigin;

export const mcpUrl = (origin: string) => `${origin}/api/mcp`;

const isLoopback = (u: URL) =>
  u.protocol === "http:" &&
  ["localhost", "127.0.0.1", "[::1]"].includes(u.hostname);

/** Codes are only ever sent to Claude or to an app on the user's own computer. */
export function redirectAllowed(uri: string) {
  if (!URL.canParse(uri)) return false;
  const u = new URL(uri);
  if (u.username || u.password || u.hash) return false;
  return (
    isLoopback(u) ||
    (u.protocol === "https:" &&
      !u.port &&
      ["claude.ai", "claude.com"].includes(u.hostname))
  );
}

/**
 * Registration keeps no state: the client id is the list of its redirect URIs. That is safe
 * because clients are public and redirectAllowed() applies to every URI again on use.
 */
export const clientIdFor = (redirectUris: string[]) =>
  Buffer.from(JSON.stringify(redirectUris)).toString("base64url");

function clientRedirects(clientId: string): string[] {
  try {
    const list: unknown = JSON.parse(
      Buffer.from(clientId, "base64url").toString(),
    );
    return Array.isArray(list)
      ? list.filter((u): u is string => typeof u === "string")
      : [];
  } catch {
    return [];
  }
}

/** "Claude" or "אפליקציה במחשב שלך", for the screens. */
export const clientName = (redirectUri: string | undefined) =>
  redirectUri &&
  redirectAllowed(redirectUri) &&
  !isLoopback(new URL(redirectUri))
    ? "Claude"
    : "אפליקציה במחשב שלך";
export const clientNameOf = (clientId: string) =>
  clientName(clientRedirects(clientId)[0]);

export type AuthorizeRequest = {
  clientId: string;
  redirectUri: string;
  codeChallenge: string;
  state: string | null;
};

/** Checks the /oauth/authorize parameters. Null = refuse on our page, never redirect. */
export function parseAuthorize(
  get: (key: string) => string | null | undefined,
  origin: string,
): AuthorizeRequest | null {
  const clientId = get("client_id") ?? "";
  const redirectUri = get("redirect_uri") ?? "";
  const codeChallenge = get("code_challenge") ?? "";
  const resource = get("resource");
  if (
    get("response_type") !== "code" ||
    get("code_challenge_method") !== "S256" ||
    !/^[\w-]{43}$/.test(codeChallenge) ||
    !redirectAllowed(redirectUri) ||
    !redirectMatches(clientId, redirectUri) ||
    (resource && !resourceMatches(resource, origin))
  )
    return null;
  return { clientId, redirectUri, codeChallenge, state: get("state") ?? null };
}

/** Exact match; a loopback app may use another port than it registered (RFC 8252 §7.3). */
function redirectMatches(clientId: string, uri: string) {
  const u = new URL(uri);
  return clientRedirects(clientId).some((r) => {
    if (r === uri) return true;
    if (!URL.canParse(r)) return false;
    const reg = new URL(r);
    return (
      isLoopback(u) &&
      isLoopback(reg) &&
      reg.hostname === u.hostname &&
      reg.pathname === u.pathname &&
      reg.search === u.search
    );
  });
}

export const resourceMatches = (resource: string, origin: string) =>
  resource.replace(/\/$/, "") === mcpUrl(origin);

/** The address that returns the user to the app, with the result. */
export function returnUrl(
  req: AuthorizeRequest,
  origin: string,
  result: { code: string } | { error: string },
) {
  const url = new URL(req.redirectUri);
  for (const [k, v] of Object.entries(result)) url.searchParams.set(k, v);
  if (req.state !== null) url.searchParams.set("state", req.state);
  url.searchParams.set("iss", origin);
  return url.toString();
}

export async function issueCode(
  req: AuthorizeRequest,
  grant: { userId: string; canWrite: boolean; viaKey: boolean },
) {
  const code = newSecret();
  await db.mcpCode.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  await db.mcpCode.create({
    data: {
      ...grant,
      codeHash: hashSecret(code),
      clientId: req.clientId,
      redirectUri: req.redirectUri,
      codeChallenge: req.codeChallenge,
      expiresAt: new Date(Date.now() + CODE_MS),
    },
  });
  return code;
}

function newTokens() {
  const access = newSecret();
  const refresh = newSecret();
  const now = Date.now();
  return {
    row: {
      accessHash: hashSecret(access),
      refreshHash: hashSecret(refresh),
      accessExpiresAt: new Date(now + ACCESS_SECONDS * 1000),
      refreshExpiresAt: new Date(now + REFRESH_MS),
    },
    response: {
      access_token: access,
      token_type: "Bearer",
      expires_in: ACCESS_SECONDS,
      refresh_token: refresh,
    },
  };
}

/** Code → tokens, or null (invalid_grant). A code works once, also when the check fails. */
export async function exchangeCode(p: {
  code: string;
  clientId: string;
  redirectUri: string;
  verifier: string;
}) {
  const codeHash = hashSecret(p.code);
  const row = await db.mcpCode.findUnique({ where: { codeHash } });
  if (!row) return null;
  const { count } = await db.mcpCode.deleteMany({ where: { codeHash } });
  if (
    count !== 1 ||
    row.expiresAt < new Date() ||
    row.clientId !== p.clientId ||
    row.redirectUri !== p.redirectUri ||
    createHash("sha256").update(p.verifier).digest("base64url") !==
      row.codeChallenge
  )
    return null;
  // The key may have been revoked between the approval and this exchange.
  if (
    row.viaKey &&
    !(await db.mcpToken.findUnique({ where: { userId: row.userId } }))
  )
    return null;
  const { row: tokens, response } = newTokens();
  await db.mcpSession.deleteMany({
    where: { userId: row.userId, refreshExpiresAt: { lt: new Date() } },
  });
  await db.mcpSession.create({
    data: {
      ...tokens,
      userId: row.userId,
      clientId: row.clientId,
      canWrite: row.canWrite,
      viaKey: row.viaKey,
    },
  });
  return response;
}

/** Refresh token → new tokens; the old pair stops working. */
export async function refreshSession(refresh: string, clientId: string) {
  const { row, response } = newTokens();
  const { count } = await db.mcpSession.updateMany({
    where: {
      refreshHash: hashSecret(refresh),
      clientId,
      refreshExpiresAt: { gt: new Date() },
    },
    data: row,
  });
  return count === 1 ? response : null;
}
