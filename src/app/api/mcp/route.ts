import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import type { NextRequest } from "next/server";
import { siteOrigin } from "@/lib/mcp/oauth";
import { createMcpServer } from "@/lib/mcp/server";
import { mcpAccess } from "@/lib/mcp/token";

export const maxDuration = 60;

/**
 * MCP server (Streamable HTTP, stateless), one address for everyone. The bearer token – from
 * the OAuth sign-in or a personal key – says who the user is. Without one the 401 points the
 * client to the sign-in.
 */
export async function POST(request: NextRequest) {
  const origin = siteOrigin(request.nextUrl.origin);
  const bearer = /^Bearer\s+(\S+)$/i.exec(
    request.headers.get("authorization") ?? "",
  )?.[1];
  const access = bearer ? await mcpAccess(bearer) : null;
  if (!access)
    return Response.json(
      { error: bearer ? "invalid_token" : "unauthorized" },
      {
        status: 401,
        headers: {
          "WWW-Authenticate": `Bearer ${bearer ? 'error="invalid_token", ' : ""}resource_metadata="${origin}/.well-known/oauth-protected-resource/api/mcp"`,
        },
      },
    );

  const server = createMcpServer({ ...access, origin });
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });
  await server.connect(transport);
  return transport.handleRequest(request);
}
// GET (server-initiated stream) and DELETE (end session) do not apply to a stateless server;
// Next.js answers them with 405, as the MCP spec asks.
