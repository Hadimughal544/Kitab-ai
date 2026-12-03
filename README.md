# Kitab AI

An AI tutor that answers Pakistani students' questions **from their own textbook**, cites the exact chapter and page, and answers in board-exam format. If the answer isn't in the book, it says so instead of making something up.

> **Copyright note.** Textbooks belong to their respective boards. They are used here only for a non-commercial portfolio demo and are never committed to this repository (`/books` is git-ignored).

## How it works

```mermaid
flowchart LR
  subgraph Offline["Offline (your laptop)"]
    PDF[Textbook PDF] --> Ingest["npm run ingest<br/>parse → chapters → chunks"]
    Ingest --> Embed1[Gemini embeddings<br/>768-dim]
  end
  Embed1 --> DB[(Neon Postgres<br/>pgvector + HNSW)]

  subgraph Online["Online (Vercel)"]
    UI[Next.js UI] --> API["POST /api/ask"]
    API --> Limit[Daily limit<br/>+ answer cache]
    Limit --> Retrieve[Embed question →<br/>vector search in ONE book]
    Retrieve --> DB
    Retrieve --> Gateway["AI gateway<br/>Gemini → Groq → Mistral"]
    Gateway --> API
  end
```

1. **Ingest (local script):** read the PDF page by page, detect chapters, split into ~1,200-character chunks that never cross a page, embed them, store them in Postgres with `pgvector`.
2. **Ask:** the question is embedded and compared only against chunks from the chosen book (cosine similarity, HNSW index). The best chunks go to the model with a strict prompt: answer only from these excerpts and cite `[S1]`, `[S2]`, or reply `NOT_IN_BOOK`.
3. **Honest fallbacks:** `NOT_IN_BOOK` returns "not found". With the *general answer* switch on, it answers from general knowledge and labels the answer clearly.
4. **Free-tier safety:** if Gemini hits a rate limit, the gateway tries Groq, then Mistral. Repeated questions come from a cache, and each visitor has a daily question limit.

## Stack
Next.js 16 (App Router) · TypeScript · Tailwind v4 · shadcn/ui · Neon Postgres + pgvector · Drizzle ORM · Gemini · Groq · Mistral · vitest · GitHub Actions · Vercel. Everything runs on free tiers.

## Accounts and roles
Guests can ask questions (with a per-IP daily limit). Signed-in users get a higher limit, a **profile**, **question history**, **saved answers** and **book request tracking**. There are two roles, `user` and `admin`; admins get the **admin panel** at `/admin` (users, books, book requests, analytics).

- Sign-in: email + password, plus "Continue with Google" when Google keys are set. Built on [Better Auth](https://www.better-auth.com), running in this app and your own Neon database.
- Nobody can make themselves an admin. Sign up normally, then promote yourself from your computer: `npm run admin:promote -- --email you@example.com` (add `--demote` to reverse it).
- Authorisation is enforced on the server for every page, query and action; `src/proxy.ts` only redirects signed-out visitors.
- Admins can't change their own account, and the last admin can't be removed.
- Known gap: there is no email verification or "forgot password" yet (both need an email sender). Signed-in users can change their password; admins can ban or delete accounts.

## Setup
1. `npm install`
2. Create a free [Neon](https://neon.tech) project and copy its connection string.
3. Get a free [Gemini API key](https://aistudio.google.com/apikey). Groq and Mistral keys are optional backups.
4. `copy .env.example .env.local` and fill in `DATABASE_URL`, `GEMINI_API_KEY`, `IP_HASH_SALT` and `BETTER_AUTH_SECRET` (any long random strings), and `BETTER_AUTH_URL` (`http://localhost:3000` locally).
   - Optional Google sign-in: create an OAuth client in Google Cloud Console with the redirect URI `http://localhost:3000/api/auth/callback/google`, then set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.
5. `npm run db:setup` enables pgvector and creates (or updates) the tables.
6. Put a textbook PDF in `books/` and ingest it:
   ```
   npm run ingest -- --file books/punjab-9-physics.pdf --board punjab --class 9 --subject Physics --title "Physics 9" --medium english
   ```
   Use `--page-offset N` if printed page numbers differ from PDF page numbers, and `--replace` to re-ingest.
   **Scanned PDFs** (no selectable text, the script says "probably scanned"): add `--ocr`. Each page is rendered to an image and read by Gemini (free tier). It takes about 13 seconds per page, and each finished page is saved in `books/.ocr/`, so if you stop or hit a rate limit, run the same command again and it continues where it left off. Set `GEMINI_OCR_MODEL` to use a different model for this.
7. `npm run books:list` to confirm it is `ready`, then `npm run dev`.

> On Windows, run the scripts and tests from PowerShell or the VS Code terminal. Vitest fails under Git Bash.

## Scripts
| Command | What it does |
|---|---|
| `npm run dev` / `build` / `start` | Next.js |
| `npm run lint` / `typecheck` / `test` | Quality checks |
| `npm run db:setup` | Enable pgvector and push the schema |
| `npm run ingest -- …` | Load a textbook PDF |
| `npm run books:list` | List books, status and chunk counts |
| `npm run admin:promote -- --email …` | Make an existing account an admin |
| `npm run ask -- --book 1 "question"` | Ask from the terminal; prints similarity scores |
| `npm run eval -- --book 1` | Score answers against your own question list |

## Evaluating quality
Create `evals/book-<id>.json` (see `evals/example.json`):

```json
[
  { "question": "Define velocity.", "expectedPage": 42 },
  { "question": "Who won the 1992 cricket world cup?", "expectedPage": null }
]
```
`expectedPage` is the printed page the answer should cite; `null` means the book does not cover it and the correct result is "not found". `npm run eval -- --book 1` prints PASS/FAIL per question and a total. The v1 target is at least 8 of 10 per book.

If good questions keep coming back "not found", look at the similarity scores from `npm run ask` and tune `RAG_MIN_SIMILARITY` in `.env.local`.

## UI notes
- Design tokens (light and dark) live only in `src/app/globals.css`; components use token classes such as `bg-primary`, `text-success`, `bg-warning-soft`. Light/dark follows the system by default, with a toggle in the header.
- Fonts: Geist for Latin text and Noto Nastaliq Urdu (loaded only when Urdu text is shown). Urdu answers automatically get the Nastaliq font and a taller line-height.
- Answers are rendered as Markdown with KaTeX formulas (lazy-loaded). Source chips open the original book text in a dialog (desktop) or bottom sheet (phones).
- Optional: set `NEXT_PUBLIC_GITHUB_URL` to show a GitHub link in the footer.
- Checked at 360, 390, 768, 1024, 1280 and 1536 px in both themes. Lighthouse on the home page: accessibility 100, best practices 100, SEO 100.

## Project layout
```
src/app/          (site)/ public pages + /account, (auth)/ sign-in and sign-up, admin/, api/
src/components/   app components (book-picker, chat-window, chat-message, site-header, ...), account/, admin/, site/, brand/, ui/ (shadcn)
src/hooks/        use-ask (state machine), use-preferences, use-url-state, use-run-action
src/db/           schema + lazy connection
src/lib/ai/       Gemini, OpenAI-compatible client, fallback gateway
src/lib/rag/      chapters, chunking, prompts, retrieval, ask core, eval
src/lib/auth/     Better Auth config, session helpers, permission rules
src/lib/admin/    admin queries (each re-checks the role) and server actions
src/lib/user/     signed-in user queries and server actions
src/lib/          schemas, catalog, rate limit, hashing, API helpers
scripts/          ingest, list-books, ask, eval, db-setup
tests/            vitest tests for all pure logic
docs/DEPLOY.md   Vercel deployment guide
```

## Screenshots
_Add screenshots here after your first run (book picker, an answer with sources, "not found")._

## Privacy
Guests are anonymous; their IP is only stored as a salted hash for the daily limit. Signed-in users' name, email, history and saved answers are stored in your own database and can be deleted by the user. Only the question and textbook text are sent to AI providers, never account details. See `/privacy` in the app.

## Authorisation matrix (manual check)
| Actor | Ask a question | `/account` | `/admin` and admin actions |
|---|---|---|---|
| Guest | yes, IP limit | redirected to sign in | redirected to sign in; direct action returns 401 |
| User | yes, higher limit, history saved | own data only | redirected; direct action returns 403 |
| Admin | yes | yes | yes, but not on their own account, and never removing the last admin |
| Banned user | treated as signed out | redirected | redirected |
