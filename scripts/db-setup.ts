import { spawnSync } from "node:child_process";
import { config } from "dotenv";
import { neon } from "@neondatabase/serverless";

config({ path: ".env.local" });

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error("DATABASE_URL is missing. Put it in .env.local first.");
    process.exit(1);
  }

  // pgvector must exist before drizzle-kit creates the vector(768) column.
  await neon(url)`CREATE EXTENSION IF NOT EXISTS vector`;
  console.log("pgvector extension ready.");

  const push = spawnSync("npx", ["drizzle-kit", "push", "--force"], { stdio: "inherit", shell: true });
  process.exit(push.status ?? 1);
}

main().catch((err) => {
  console.error("db:setup failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
