import postgres from "postgres";
import {
  EMBEDDING_DIMENSIONS,
  embedText,
} from "@Cash-Liquidity/db/rag/providers";

/**
 * pgvector vector store backed by the application Postgres database with the
 * `vector` extension. Uses PGVECTOR_DATABASE_URL when set, otherwise
 * DATABASE_URL. Embeddings use the shared RAG provider with 384 dimensions,
 * the same dimensions as `sop_documents`.
 *
 * @see https://github.com/pgvector/pgvector
 */
export const sql = postgres(process.env.PGVECTOR_DATABASE_URL ?? process.env.DATABASE_URL!);

export { EMBEDDING_DIMENSIONS };

export interface EmbeddingRecord {
  id: string;
  content: string;
  metadata?: Record<string, unknown>;
}

export interface SimilarityResult extends EmbeddingRecord {
  similarity: number;
}

function serializeVector(values: number[]): string {
  return `[${values.join(",")}]`;
}

/**
 * The embeddings table and pgvector extension are created by SQL migrations
 * in packages/db/src/migrations. Fail loudly when the migration is missing.
 */
export async function initVectorStore(): Promise<void> {
  const rows = await sql<{ reg: string | null }[]>`
    SELECT to_regclass('public.embeddings') AS reg
  `;
  if (!rows[0]?.reg) {
    throw new Error(
      "Database schema is not migrated. Missing table: embeddings. Run `pnpm db:migrate`.",
    );
  }
}

/**
 * Insert or update an embedding. The embedding is computed with the shared RAG
 * provider unless one is passed in.
 */
export async function upsertEmbedding(
  record: EmbeddingRecord & { embedding?: number[] },
): Promise<void> {
  const embedded = record.embedding
    ? { vector: record.embedding, modelId: "caller" }
    : await embedText(record.content);
  const vector = serializeVector(embedded.vector);
  await sql`
    INSERT INTO embeddings (id, content, embedding, metadata, embedding_model)
    VALUES (${record.id}, ${record.content}, ${vector}::vector, ${JSON.stringify(record.metadata ?? {})}::jsonb, ${embedded.modelId})
    ON CONFLICT (id) DO UPDATE
    SET content = EXCLUDED.content,
        embedding = EXCLUDED.embedding,
        embedding_model = EXCLUDED.embedding_model,
        metadata = EXCLUDED.metadata
  `;
}

/**
 * Find the most similar embeddings by cosine distance.
 */
export async function searchSimilar(
  embedding: number[],
  limit = 5,
): Promise<SimilarityResult[]> {
  const vector = serializeVector(embedding);
  const rows = await sql<SimilarityResult[]>`
    SELECT id, content, metadata, 1 - (embedding <=> ${vector}::vector) AS similarity
    FROM embeddings
    ORDER BY embedding <=> ${vector}::vector
    LIMIT ${limit}
  `;
  return [...rows];
}

/**
 * Delete an embedding by id.
 */
export async function deleteEmbedding(id: string): Promise<void> {
  await sql`DELETE FROM embeddings WHERE id = ${id}`;
}
