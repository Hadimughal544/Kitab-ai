import { parseArgs } from "node:util";
import { config } from "dotenv";
import { eq } from "drizzle-orm";
import { getDb } from "../src/db";
import { user } from "../src/db/schema";

config({ path: ".env.local" });

async function main() {
  const { values } = parseArgs({ options: { email: { type: "string" }, demote: { type: "boolean", default: false } } });
  if (!values.email) {
    console.error("Usage: npm run admin:promote -- --email you@example.com [--demote]");
    process.exit(1);
  }
  const role = values.demote ? "user" : "admin";
  const email = values.email.trim().toLowerCase();

  const [updated] = await getDb().update(user).set({ role }).where(eq(user.email, email)).returning({ id: user.id, email: user.email });
  if (!updated) {
    console.error(`No account with email ${email}. Sign up on the site first, then run this again.`);
    process.exit(1);
  }
  console.log(`${updated.email} is now ${role === "admin" ? "an admin" : "a regular user"}.`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
