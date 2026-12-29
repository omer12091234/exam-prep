import type { NextRequest } from "next/server";
import { z } from "zod";
import { clientIdFor, redirectAllowed } from "@/lib/mcp/oauth";

const Body = z.object({
  redirect_uris: z
    .array(z.string().max(300).refine(redirectAllowed))
    .min(1)
    .max(5),
  client_name: z.string().max(200).optional(),
});

/** Dynamic client registration (RFC 7591). Nothing is stored, see clientIdFor. */
export async function POST(request: NextRequest) {
  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success)
    return Response.json(
      {
        error: "invalid_redirect_uri",
        error_description: "Only Claude and apps on the user's computer.",
      },
      { status: 400 },
    );
  const { redirect_uris, client_name } = body.data;
  return Response.json(
    {
      client_id: clientIdFor(redirect_uris),
      client_id_issued_at: Math.floor(Date.now() / 1000),
      client_name,
      redirect_uris,
      grant_types: ["authorization_code", "refresh_token"],
      response_types: ["code"],
      token_endpoint_auth_method: "none",
    },
    { status: 201, headers: { "Cache-Control": "no-store" } },
  );
}
