# Deploying Kitab AI (Vercel Hobby + Neon, $0)

## 0. Before you start
- Code is pushed to a GitHub repository (CI green). **Never push `.env.local` or anything in `/books`.**
- You have: a Neon project, a Gemini API key, and (optional) Groq and Mistral keys.

## 1. Production database
1. In Neon, use the **pooled** connection string (host contains `-pooler`) for the app.
2. Run the schema setup against it from your laptop (re-run it whenever the schema changes, e.g. after adding accounts):
   ```
   # PowerShell
   $env:DATABASE_URL = "postgresql://...-pooler.../neondb?sslmode=require"
   npm run db:setup
   ```
   (Or put it in `.env.local` temporarily. `.env.local` is git-ignored.)

## 2. Load your books (locally, never on Vercel)
Run `npm run ingest -- …` with `DATABASE_URL` pointing at the production database, then `npm run books:list` and check every book is `ready`.

## 3. Create the Vercel project
1. Vercel → **Add New → Project** → import the GitHub repo. Framework preset: Next.js (auto-detected).
2. Add these **Environment Variables** (Production, and Preview if you want previews to work):

| Name | Value |
|---|---|
| `DATABASE_URL` | pooled Neon URL |
| `GEMINI_API_KEY` | your key |
| `GEMINI_CHAT_MODEL` | `gemini-3.1-flash-lite` (or whichever model your key can use) |
| `GEMINI_EMBEDDING_MODEL` | `gemini-embedding-001` |
| `GROQ_API_KEY`, `MISTRAL_API_KEY` | optional backups |
| `AI_PROVIDER_ORDER` | `gemini,groq,mistral` |
| `RAG_TOP_K`, `RAG_MIN_SIMILARITY`, `DAILY_QUESTION_LIMIT` | `6`, `0.55`, `30` (tune later) |
| `IP_HASH_SALT` | a long random string. Keep it stable; changing it resets everyone's daily count |
| `BETTER_AUTH_SECRET` | a long random string (e.g. `openssl rand -base64 32`). Required in production |
| `BETTER_AUTH_URL` | your public URL, e.g. `https://<your-app>.vercel.app` |
| `NEXT_PUBLIC_SITE_URL` | the same public URL (used for links in metadata, sitemap and social previews) |
| `USER_DAILY_QUESTION_LIMIT` | `100` (signed-in users; guests use `DAILY_QUESTION_LIMIT`) |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | optional, for "Continue with Google" |

3. Deploy.

### Google sign-in (optional)
In Google Cloud Console, create an OAuth client (type: Web) and add **both** authorised redirect URIs: `http://localhost:3000/api/auth/callback/google` and `https://<your-app>.vercel.app/api/auth/callback/google`. Put the client ID and secret in the variables above.

### Make yourself an admin
Sign up on the live site, then from your computer with `DATABASE_URL` pointing at the production database:
```
npm run admin:promote -- --email you@example.com
```
Reload the site: **Admin panel** appears in your account menu.

## 4. Smoke test the live site
- `https://<your-app>.vercel.app/api/catalog` lists your books.
- Open the site, pick board → class → book, ask a question from the book (page cited), then one that isn't (shows "not found").
- Refresh and confirm "X questions left today" appears.
- Create an account, ask a question, then check it appears under Account → History. Save it and check Saved answers.
- As admin, open `/admin`, hide a book and confirm it disappears from the book picker for a signed-out visitor.
- Check `/sitemap.xml`, `/robots.txt`, and that sharing the URL shows the Kitab AI preview image.

## Troubleshooting
| Symptom | Likely cause and fix |
|---|---|
| Home page says "We couldn't load your books" | `DATABASE_URL` missing or wrong in Vercel. Check the value and redeploy |
| Every answer is "Our AI tutors are busy" | Model name rejected or free-tier limit hit. Check the Vercel function logs for the provider's HTTP error; fix `GEMINI_CHAT_MODEL` or add a Groq key |
| Good questions return "not found" | Threshold too strict. Use `npm run ask` to view similarity scores, then lower `RAG_MIN_SIMILARITY` |
| Request times out | First call after idle can be slow; `/api/ask` allows 60 s. If it persists, check provider latency in logs |
| New book not visible | The catalog is cached for a few minutes. Wait, or redeploy |
| 429 "question limit" while testing | Raise `DAILY_QUESTION_LIMIT` / `USER_DAILY_QUESTION_LIMIT` temporarily |
| Every public page shows an error, or sign-in fails | `BETTER_AUTH_SECRET` is missing in Vercel (Better Auth refuses to run in production without it). Add it and redeploy |
| Google sign-in says redirect_uri_mismatch | The exact callback URL above isn't in the Google client's authorised redirect URIs |
| Signed in but `/admin` redirects home | The account isn't an admin yet. Run `npm run admin:promote` |
