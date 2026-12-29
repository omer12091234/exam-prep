import type { NextRequest } from "next/server";
import { mcpUrl, siteOrigin } from "@/lib/mcp/oauth";

/** RFC 9728: tells an MCP client where to sign in for /api/mcp. */
export async function GET(request: NextRequest) {
  const origin = siteOrigin(request.nextUrl.origin);
  return Response.json({
    resource: mcpUrl(origin),
    authorization_servers: [origin],
    bearer_methods_supported: ["header"],
    resource_name: "תרגול מבחנים",
  });
}
