import type { NextRequest } from "next/server";
import {
  exchangeCode,
  refreshSession,
  resourceMatches,
  siteOrigin,
} from "@/lib/mcp/oauth";

const headers = { "Cache-Control": "no-store" };
const fail = (error: string) =>
  Response.json({ error }, { status: 400, headers });

/** OAuth token endpoint: authorization_code (with PKCE) and refresh_token. */
export async function POST(request: NextRequest) {
  const form = await request.formData().catch(() => null);
  if (!form) return fail("invalid_request");
  const get = (k: string) => {
    const v = form.get(k);
    return typeof v === "string" ? v : "";
  };
  const resource = get("resource");
  if (
    resource &&
    !resourceMatches(resource, siteOrigin(request.nextUrl.origin))
  )
    return fail("invalid_target");

  let tokens;
  if (get("grant_type") === "authorization_code")
    tokens = await exchangeCode({
      code: get("code"),
      clientId: get("client_id"),
      redirectUri: get("redirect_uri"),
      verifier: get("code_verifier"),
    });
  else if (get("grant_type") === "refresh_token")
    tokens = await refreshSession(get("refresh_token"), get("client_id"));
  else return fail("unsupported_grant_type");
  return tokens ? Response.json(tokens, { headers }) : fail("invalid_grant");
}
