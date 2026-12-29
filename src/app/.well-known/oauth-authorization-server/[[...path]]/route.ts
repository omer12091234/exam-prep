import type { NextRequest } from "next/server";
import { siteOrigin } from "@/lib/mcp/oauth";

/** RFC 8414: the site's OAuth endpoints. */
export async function GET(request: NextRequest) {
  const origin = siteOrigin(request.nextUrl.origin);
  return Response.json({
    issuer: origin,
    authorization_endpoint: `${origin}/oauth/authorize`,
    token_endpoint: `${origin}/api/oauth/token`,
    registration_endpoint: `${origin}/api/oauth/register`,
    response_types_supported: ["code"],
    grant_types_supported: ["authorization_code", "refresh_token"],
    token_endpoint_auth_methods_supported: ["none"],
    code_challenge_methods_supported: ["S256"],
    authorization_response_iss_parameter_supported: true,
  });
}
