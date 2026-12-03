import { after } from "next/server";
import { parseBody, route } from "@/lib/api/handler";
import { processAsk } from "@/lib/ask-service";
import { resolveIdentity } from "@/lib/identity";
import { askSchema } from "@/lib/schemas";

export const maxDuration = 60; // retrieval + a slow provider + fallback can exceed the default

export const POST = route(async (req) => {
  const input = await parseBody(req, askSchema);
  const { response, log } = await processAsk(input, await resolveIdentity(req));
  after(() => log().catch((err) => console.error("[api] question log failed", err)));
  return Response.json(response);
});
