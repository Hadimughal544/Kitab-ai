# Kitab AI — Master Brief for the Coding Agent

## 1. How to work
- Developer from Pakistan building this as a **portfolio project**; wants to **learn**, not just receive code.
- Work **one phase at a time** (section 12). After each phase: stop, summarise what was built, list files changed, say how to test, and wait for approval.
- Before big code, explain the plan in a few lines. Explain unfamiliar concepts (embeddings, pgvector, HNSW, RAG, rate limiting) briefly in plain English.
- If a requirement is unclear or conflicts, **ask** instead of guessing.
- Never add a paid service, a credit-card-only service, or a new major dependency without asking.
- Small commits, clear messages (e.g. `feat(ingest): detect chapter headings`).

## 2. Product
**Kitab AI**: an AI tutor that answers Pakistani students' questions **from their own textbook**, shows the exact chapter and page, and answers in board-exam format.

Flow:
1. Admin loads textbook PDFs with a CLI script.
2. Student picks **board → class → book**.
3. Student asks in English, Urdu or Roman Urdu.
4. System searches **only that book** (RAG); AI answers **only from matching pages**, citing chapter and page.
5. Not in the book → says so honestly. If "general answer" is on, answers from general knowledge labelled **"Not from your textbook"**.
6. Missing books can be requested; admin sees which are requested most.

Differentiators: visible sources (chapter + page + original text); board-exam modes (short 2 marks, long 5 marks, explain simply); honest "not found"; later Urdu-medium books and past-paper links.

## 3. Goals
Primary: a deployed, documented project showing production-style RAG skills: PDF parsing, chunking, embeddings, pgvector search; anti-hallucination prompts with citations; multi-provider fallback; caching, rate limiting, logging; clean Next.js + TypeScript; tests, CI, deployment.

v1 success: ≥3 real books (e.g. Punjab Class 9 Physics, Chemistry, Biology, English medium); correct page for ≥8 of 10 test questions per book; out-of-book questions return "not found"; live public URL at **PKR 0 / $0 per month**.

## 4. Hard constraints
1. **Zero cost**, free tiers without credit card only: Neon Postgres, Vercel Hobby, Gemini API free tier (embeddings + main chat), Groq free (backup), Mistral Experiment (optional backup), GitHub + Actions.
2. **No paid AI APIs** (no OpenAI, Anthropic API, paid Hugging Face, Replicate).
3. **Fixed stack:** Next.js App Router full-stack + TypeScript + Tailwind + Neon Postgres/pgvector + Drizzle. No separate backend.
4. **No API keys in code or git.** Use `.env.local`; commit `.env.example` with placeholders.
5. **Never commit textbook PDFs** (copyright). Keep them in git-ignored `/books`.
6. Free-tier AI data may be used for training: **never send personal student data** to any AI provider. Questions and textbook text only.
7. **All model names come from env vars.** No hard-coded model without an env override.
8. **Book processing runs locally as a script**, never in a Vercel function.

## 5. Stack
Next.js 16 (App Router), React 19, TypeScript strict · Tailwind v4 · Neon + pgvector · Drizzle ORM + drizzle-kit (`@neondatabase/serverless` HTTP driver) · zod · unpdf · Gemini `gemini-embedding-001` with `outputDimensionality: 768` · chat: Gemini (default `gemini-3.1-flash-lite`), Groq `llama-3.3-70b-versatile`, Mistral `mistral-small-latest` · tsx · vitest · GitHub Actions · Vercel Hobby.

Gotchas:
- Next 16 has breaking changes. Read `node_modules/next/dist/docs/` (Route Handlers, Cache Components) before writing routes. `cacheComponents` is on.
- Use `@types/node@^22` (Vitest peer conflict with v20).
- Create the DB connection lazily so `next build` works without `DATABASE_URL`.
- `.gitignore` must contain `!.env.example`.
- Run `npm run typecheck` (it regenerates Next route types first); a bare `tsc` can fail on stale `.next/types`.
- shadcn's generator emits `import { cn } from "cn"`; this repo uses `@/lib/utils` (clsx + tailwind-merge) instead. Re-fix after `shadcn add --overwrite`, and don't keep the `cn` package.
- UI rules: no hard-coded colours in components; use the tokens in `src/app/globals.css` (`primary`, `success`/`warning`/`destructive` and their `*-soft` pairs, `amber`). All pairs were checked for WCAG AA in light and dark. Tap targets: shadcn primitives use `pointer-coarse:` sizes and plain links/buttons use the `touch-target` utility (44px on touch screens only). Urdu text gets `lang="ur"` via `textAttrs()` in `src/components/script-lang.ts` (Nastaliq font, taller line-height).
- Don't export arrays/constants from a `"use client"` file and import them in a server component: they arrive as client references, not values (this broke `SITE_LINKS` once; it now lives in `components/site-links.ts`).
- The React "script tag" console warning from `next-themes` appears only when React re-renders after a render error. Fix the underlying error rather than the theme provider.
- Better Auth throws in production if `BETTER_AUTH_SECRET` is missing. Pages that merely *show* session state (header, home) catch this and fall back to signed-out.
- Windows: run vitest/npm scripts from PowerShell; under Git Bash vitest fails with "Cannot read properties of undefined (reading 'config')".

## 6. Data model
Run `CREATE EXTENSION IF NOT EXISTS vector;` first.

| Table | Columns | Notes |
|---|---|---|
| `books` | id, board, class_level (1–12), subject, title, medium (`english`/`urdu`), total_pages, status (`processing`/`ready`/`failed`), created_at | unique (board, class_level, subject, medium) |
| `chunks` | id, book_id (FK cascade), chapter, page_number, content, embedding `vector(768)` | index on book_id; **HNSW** `vector_cosine_ops` |
| `answer_cache` | key (sha256 PK), book_id, question, answer, sources (jsonb), provider, hits, created_at | |
| `questions` | id, book_id, question, outcome (`in_book`/`general`/`not_found`), provider, cached, latency_ms, created_at | analytics |
| `usage` | ip_hash, day, count | PK (ip_hash, day); **salted hash** of IP only |
| `book_requests` | id, board, class_level, subject, medium, count, updated_at | unique (board, class_level, subject, medium); upsert increments |

Boards: punjab, federal, sindh, kpk, balochistan, aku-eb (labels like "Punjab (PCTB)").

## 7. Features

### 7.1 Ingest script (`scripts/ingest.ts`)
```
npm run ingest -- --file books/punjab-9-physics.pdf --board punjab --class 9 --subject Physics --title "Physics 9" --medium english --page-offset 0 [--replace]
```
1. Read PDF **page by page** with unpdf.
2. **Check extraction.** Average page < ~150 chars, or mostly non-letters → stop and warn (scanned / broken Urdu fonts) unless `--force`.
3. **Detect chapters** from headings near page top ("Chapter 3: Kinematics", "Unit 5", "باب 2"); carry forward. Pages mentioning ≥3 chapters are tables of contents and must not change the current chapter.
4. **Chunk** each page ~1,200 chars, ~200 overlap, splitting on paragraphs/sentences (incl. Urdu "۔"). **Never cross a page boundary.** Printed page = PDF page index + 1 + `--page-offset`.
5. **Embed** with `batchEmbedContents` (`RETRIEVAL_DOCUMENT`), batches ≤100, pause between, on 429 wait + backoff.
6. Insert chunks, set `status = ready`. Existing book → refuse unless `--replace` (delete old chunks first).
7. Print progress and summary (pages, chunks, chapters, time).

Also `npm run books:list`: books with status and chunk counts.

### 7.2 `POST /api/ask`
Request: `{ bookId, question (3–500 chars), mode: short|long|simple, language: english|urdu|roman-urdu, allowGeneral }`

In order:
1. zod validate → 400 with helpful message.
2. **Daily limit:** one atomic upsert on `usage`; over `DAILY_QUESTION_LIMIT` (30) → 429, friendly message.
3. Load book; missing or not `ready` → 404.
4. **Cache:** key = sha256(bookId | normalised question | mode | language). Hit → return with `cached: true`, increment `hits`.
5. Embed question (`RETRIEVAL_QUERY`).
6. Vector search in this book only: top `RAG_TOP_K` (6), similarity ≥ `RAG_MIN_SIMILARITY` (0.55), similarity = 1 − cosine distance.
7. If chunks found, build RAG prompt (section 8), call gateway (7.3).
8. Model says `NOT_IN_BOOK` or no chunks: `allowGeneral=false` → outcome `not_found` with helpful message; `true` → general prompt, outcome `general`.
9. Parse cited `[S#]`; return only those sources (all if none cited): chapter, page, ~280-char snippet.
10. Cache only `in_book`. Log every question to `questions`.

Response: `{ outcome, answer, sources: [{ n, chapter, page, snippet }], provider, cached }`. Set `maxDuration` (~60s).

### 7.3 AI gateway
- `chatWithFallback({ system, prompt, maxTokens, temperature })`.
- Providers in `AI_PROVIDER_ORDER` (default `gemini,groq,mistral`); skip those without keys.
- On 429, 5xx, timeout, network error: warn, try next. All fail → throw error listing each failure.
- Gemini via REST `generateContent`, header `x-goog-api-key`; ignore "thought" parts. Groq and Mistral share one OpenAI-compatible function.
- `fetch` with 30s timeout; no heavy SDKs.
- Returns `{ text, provider }` e.g. `"gemini:gemini-3.1-flash-lite"`.

### 7.4 Other routes
- `GET /api/catalog` → `ready` books: id, board, class_level, subject, title, medium.
- `POST /api/book-requests` → `{ board, classLevel, subject, medium }`, validated, upsert + increment.

### 7.5 UI
- **Step 1:** board dropdown → class dropdown → book cards. None → "Book not available yet" + **Request this book** form.
- **Step 2, chat:** question box (Enter sends, Shift+Enter newline); mode selector Short (2 marks) / Long (5 marks) / Explain simply; language English / اردو / Roman Urdu; switch "If it's not in my book, give a general answer"; badges ✅ From your book / ⚠️ General answer – not from your textbook / ❌ Not found in your book; source chips "Ch. 3 · p. 47" that reveal original text; `dir="auto"` on questions and answers; loading, error states, "X questions left today".
- Footer: "AI can make mistakes. Check important answers with your teacher or textbook."
- Mobile-first; accessible (labels, keyboard, contrast).

## 8. Prompt rules
RAG system prompt must say:
- Patient tutor for a Pakistani student studying `<title>`, Class `<n>`, `<subject>`, `<board>` board.
- Answer **only** from the excerpts; no outside facts.
- Cite as `[S1]`, `[S2]`…
- If excerpts lack the answer, reply exactly `NOT_IN_BOOK`.
- Formulas in plain text (`v = u + at`).
- Mode: short → 2–4 sentences, 2-mark answer with key definition/formula; long → 5-mark answer: one-line intro, numbered points/steps, one-line conclusion; simple → plain words + one everyday example from life in Pakistan.
- Language: English / Urdu script (scientific terms stay English as in the book) / Roman Urdu.

Excerpt format: `[S1] (Chapter 3: Kinematics, page 47)\n<text>`, separated by `---`.

General prompt (only if `allowGeneral`): answer at the student's class level from general knowledge; politely refuse non-school topics.

Temperature: 0.2 RAG, 0.4 general.

## 9. Non-functional
- Security: zod on all input; never send stack traces to client; keys server-side only.
- Privacy: salted IP hashes for guests. Accounts (Better Auth) were added after v1: name/email/history live only in our database and are never sent to AI providers.
- Performance: HNSW; cache; typical answer < ~6s.
- Reliability: provider fallback; friendly errors when all fail.
- Cost: stay inside free limits; keep 768-dim embeddings.
- Copyright: textbooks belong to their boards; non-commercial portfolio demo only; README must say so.

## 10. Code quality
- TypeScript strict, no `any` without a justifying comment.
- Structure:
  ```
  src/app/            pages + API routes
  src/components/     React components
  src/db/             schema.ts, index.ts
  src/lib/ai/         gemini.ts, openai-compatible.ts, gateway.ts, errors.ts
  src/lib/rag/        chunk.ts, prompt.ts, retrieve.ts, ask.ts
  src/lib/            catalog.ts, hash.ts, rate-limit.ts
  scripts/            ingest.ts, list-books.ts
  tests/              vitest tests
  ```
- Keep pure logic (chunking, chapter detection, prompts, cache keys) separate from DB/AI calls for unit testing.
- Short comments explaining **why**.
- ESLint with no warnings.

## 11. Testing and CI
- Vitest: chapter detection (incl. TOC and Urdu headings), chunking (size, overlap, no page crossing, page offset), broken-extraction check, `NOT_IN_BOOK` detection, citation parsing, question normalisation, cache keys.
- `npm run eval -- --book <id>` reads `evals/<book>.json` (question + expected page), prints how many cited the correct page. The developer writes the question lists.
- GitHub Actions on push/PR: `npm ci`, lint, `tsc --noEmit`, tests, `next build` (dummy env vars).

## 12. Phases (stop after each for review)
| Phase | Deliverable |
|---|---|
| 1. Setup | Next.js project, packages, `.env.example`, Drizzle schema, `db:setup`, README skeleton |
| 2. Ingestion | `ingest.ts` + `books:list`, chunking/chapter code with tests; developer loads one book and checks Neon |
| 3. Retrieval + AI | Gemini client, fallback gateway, retrieval, prompts, CLI `npm run ask -- --book 1 "question"` |
| 4. API | `/api/ask`, `/api/catalog`, `/api/book-requests` with validation, cache, daily limit, logging |
| 5. UI | Book picker, chat, badges, source chips, request form, mobile layout |
| 6. Quality | Eval script, CI, error-handling pass, README with screenshots and architecture diagram |
| 7. Deploy | Vercel guide; developer deploys, agent helps debug |

Added after the phases above: roles (`admin`, `user`), sign-in (email + password, Google), user area (`/account`: profile, history, saved answers, book requests), admin panel (`/admin`: users, books, requests, analytics), logo/metadata/legal pages. Rules: authorise on the server in every query/action (`requireUser`/`requireAdmin`), never rely on the layout or `proxy.ts`; use Server Actions + `defineAction` for authenticated mutations.

Scanned books are supported with `npm run ingest -- ... --ocr` (Gemini reads page images, cached per page in `books/.ocr/`).

Later (don't build yet): v2 Urdu-medium books,  streaming, Groq Whisper voice, hybrid search; v3 quiz generator, past-paper links, email verification and password reset (needs an email sender), Expo app.

## 13. Environment variables
```
DATABASE_URL=
GEMINI_API_KEY=
GEMINI_CHAT_MODEL=gemini-3.1-flash-lite
GEMINI_EMBEDDING_MODEL=gemini-embedding-001
GROQ_API_KEY=
GROQ_MODEL=llama-3.3-70b-versatile
MISTRAL_API_KEY=
MISTRAL_MODEL=mistral-small-latest
AI_PROVIDER_ORDER=gemini,groq,mistral
RAG_TOP_K=6
RAG_MIN_SIMILARITY=0.55
DAILY_QUESTION_LIMIT=30
IP_HASH_SALT=
```

## 14. Definition of done (every phase)
- [ ] `tsc --noEmit`, lint, tests pass
- [ ] `next build` succeeds
- [ ] No secrets or PDFs committed
- [ ] README updated for anything new to run/configure
- [ ] Report: what was built, files changed, how to test, what's next
