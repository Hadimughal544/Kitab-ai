import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

// Lazy on purpose: reading DATABASE_URL at import time would break `next build` when it's unset.
let cached: ReturnType<typeof create> | undefined;

function create() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set. Copy .env.example to .env.local and fill it in.");
  return drizzle(neon(url), { schema });
}

export function getDb() {
  return (cached ??= create());
}
