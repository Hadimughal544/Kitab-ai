import { route } from "@/lib/api/handler";
import { resolveIdentity } from "@/lib/identity";
import { peekRemaining } from "@/lib/rate-limit";

export const GET = route(async (req) => {
  const { key, limit } = await resolveIdentity(req);
  return Response.json({ remaining: await peekRemaining(key, limit) });
});
