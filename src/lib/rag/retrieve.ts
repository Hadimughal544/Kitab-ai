import { sql } from "drizzle-orm";
import { getDb } from "@/db";
import { embedQuery, toVectorLiteral } from "@/lib/ai/gemini";
import { getEnv } from "@/lib/env";
import type { Excerpt } from "./prompt";

export type RetrievedChunk = Excerpt & { similarity: number };

/** Top-K chunks from ONE book. similarity = 1 - cosine distance, so higher is closer. */
export async function retrieveChunks(bookId: number, question: string): Promise<RetrievedChunk[]> {
  const { ragTopK, ragMinSimilarity } = getEnv();
  const vector = toVectorLiteral(await embedQuery(question));

  const result = await getDb().execute(sql`
    SELECT chapter, page_number AS "pageNumber", content,
           1 - (embedding <=> ${vector}::vector) AS similarity
    FROM chunks
    WHERE book_id = ${bookId}
    ORDER BY embedding <=> ${vector}::vector
    LIMIT ${ragTopK}
  `);

  return (result.rows as (Omit<RetrievedChunk, "similarity"> & { similarity: number | string })[])
    .map((r) => ({ ...r, similarity: Number(r.similarity) }))
    .filter((r) => r.similarity >= ragMinSimilarity);
}
