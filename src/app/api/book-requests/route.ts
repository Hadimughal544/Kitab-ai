import { parseBody, route } from "@/lib/api/handler";
import { getSession } from "@/lib/auth/session";
import { recordBookRequest } from "@/lib/book-requests";
import { bookRequestSchema } from "@/lib/schemas";

export const POST = route(async (req) => {
  const body = await parseBody(req, bookRequestSchema);
  const session = await getSession();
  await recordBookRequest(body, session?.user.id ?? null);
  return Response.json({ ok: true }, { status: 201 });
});
