import { and, eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { usage } from "@/db/schema";
import { getEnv } from "@/lib/env";
import { hashIp } from "@/lib/hash";

export const quotaRemaining = (count: number, limit: number) => Math.max(0, limit - count);

const today = () => new Date().toISOString().slice(0, 10); // UTC day

/** Only a salted hash of the IP is ever stored or logged. (Signed-in users are keyed by "user:<id>" instead; the column name is historical.) */
export function clientKey(req: Request): string {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  return hashIp(ip, getEnv().ipHashSalt);
}

/** One atomic statement: no read-then-write race between concurrent requests. */
export async function consumeQuota(key: string, limit: number): Promise<{ count: number; remaining: number; allowed: boolean }> {
  const [row] = await getDb()
    .insert(usage)
    .values({ ipHash: key, day: today(), count: 1 })
    .onConflictDoUpdate({ target: [usage.ipHash, usage.day], set: { count: sql`${usage.count} + 1` } })
    .returning({ count: usage.count });
  return { count: row.count, remaining: quotaRemaining(row.count, limit), allowed: row.count <= limit };
}

export async function peekRemaining(key: string, limit: number): Promise<number> {
  const [row] = await getDb()
    .select({ count: usage.count })
    .from(usage)
    .where(and(eq(usage.ipHash, key), eq(usage.day, today())));
  return quotaRemaining(row?.count ?? 0, limit);
}
