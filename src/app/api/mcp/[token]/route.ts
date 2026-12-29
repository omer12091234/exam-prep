import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import type { NextRequest } from "next/server";
import { createMcpServer } from "@/lib/mcp/server";
import { mcpAccess } from "@/lib/mcp/token";

export const maxDuration = 60;

/**
 * MCP server (Streamable HTTP, stateless) for a custom connector in claude.ai. The secret in
 * the path identifies the user. An unknown secret is a 404, not a 401: a 401 would make the
 * client start an OAuth sign-in that does not exist.
 */
export async function POST(
  request: NextRequest,
  ctx: RouteContext<"/api/mcp/[token]">,
) {
  const { token } = await ctx.params;
  const access = await mcpAccess(token);
  if (!access) return new Response("Not found", { status: 404 });

  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const server = createMcpServer({
    ...access,
    origin: host ? `https://${host}` : request.nextUrl.origin,
  });
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });
  await server.connect(transport);
  return transport.handleRequest(request);
}
// GET (server-initiated stream) and DELETE (end session) do not apply to a stateless server;
// Next.js answers them with 405, as the MCP spec asks.
