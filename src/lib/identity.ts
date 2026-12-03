import { getSession } from "@/lib/auth/session";
import { getEnv } from "@/lib/env";
import { clientKey } from "@/lib/rate-limit";

export type Identity = { key: string; limit: number; userId: string | null };

/** Who is asking? Signed-in users get their own, higher daily limit; guests share the per-IP limit. */
export async function resolveIdentity(req: Request): Promise<Identity> {
  const env = getEnv();
  const session = await getSession();
  if (session) return { key: `user:${session.user.id}`, limit: env.userDailyQuestionLimit, userId: session.user.id };
  return { key: clientKey(req), limit: env.dailyQuestionLimit, userId: null };
}
