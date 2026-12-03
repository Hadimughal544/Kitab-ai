import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { admin } from "better-auth/plugins";
import { getDb } from "@/db";
import { account, rateLimit, session, user, verification } from "@/db/schema";
import { getEnv } from "@/lib/env";

// Lazy, like getDb(): creating it at import time would break `next build` when env vars are absent.
function create() {
  const env = getEnv();
  const hasGoogle = !!(env.googleClientId && env.googleClientSecret);

  return betterAuth({
    appName: "Kitab AI",
    secret: env.authSecret || undefined,
    baseURL: env.authUrl || undefined,
    database: drizzleAdapter(getDb(), {
      provider: "pg",
      schema: { user, session, account, verification, rateLimit },
    }),
    emailAndPassword: { enabled: true, minPasswordLength: 8, maxPasswordLength: 128 },
    socialProviders: hasGoogle ? { google: { clientId: env.googleClientId, clientSecret: env.googleClientSecret } } : {},
    plugins: [admin({ defaultRole: "user", adminRoles: ["admin"] })],
    // Stored in Postgres so the limits hold across serverless instances. Tighter on credential endpoints.
    rateLimit: {
      enabled: true,
      storage: "database",
      window: 60,
      max: 100,
      customRules: {
        "/sign-in/email": { window: 60, max: 8 },
        "/sign-up/email": { window: 60, max: 5 },
      },
    },
  });
}

let cached: ReturnType<typeof create> | undefined;
export function getAuth() {
  return (cached ??= create());
}

export type AppSession = NonNullable<Awaited<ReturnType<ReturnType<typeof getAuth>["api"]["getSession"]>>>;
