import pg from "pg";
import { DEFAULT_SOPS, type DefaultSop } from "./corpus";
import {
  embedText,
  getEmbeddingSettings,
  maskSensitiveData,
} from "./providers";

export interface SeedSopsResult {
  inserted: number;
  updated: number;
  unchanged: number;
  total: number;
  embeddingModel: string;
}

const SEED_LOCK_KEY = "rag-sop-seed";

function connectionString(): string {
  const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not set. Add it to the project .env.local file.");
  }
  return url;
}

/** Text that gets embedded for a SOP. PII is masked before it leaves the process. */
export function sopEmbeddingText(sop: DefaultSop): string {
  return maskSensitiveData(`${sop.title}\n${sop.content}`);
}

/**
 * Idempotently seed `sop_documents` from DEFAULT_SOPS.
 * Only rows with a new model id, title or content are re-embedded and written.
 */
export async function seedSopDocuments(
  sops: DefaultSop[] = DEFAULT_SOPS,
): Promise<SeedSopsResult> {
  const settings = getEmbeddingSettings();
  const client = new pg.Client({ connectionString: connectionString() });
  await client.connect();
  const result: SeedSopsResult = {
    inserted: 0,
    updated: 0,
    unchanged: 0,
    total: sops.length,
    embeddingModel: settings.modelId,
  };
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [SEED_LOCK_KEY]);
    const existing = await client.query<{
      sop_id: string;
      title: string;
      content: string;
      embedding_model: string;
    }>("SELECT sop_id, title, content, embedding_model FROM sop_documents");
    const bySopId = new Map(existing.rows.map((row) => [row.sop_id, row]));

    for (const sop of sops) {
      const current = bySopId.get(sop.sopId);
      if (
        current &&
        current.title === sop.title &&
        current.content === sop.content &&
        current.embedding_model === settings.modelId
      ) {
        result.unchanged += 1;
        continue;
      }

      const { vector, modelId } = await embedText(sopEmbeddingText(sop));
      await client.query(
        `INSERT INTO sop_documents (sop_id, title, content, embedding, embedding_model)
         VALUES ($1, $2, $3, $4::vector, $5)
         ON CONFLICT (sop_id) DO UPDATE SET
           title = EXCLUDED.title,
           content = EXCLUDED.content,
           embedding = EXCLUDED.embedding,
           embedding_model = EXCLUDED.embedding_model`,
        [sop.sopId, sop.title, sop.content, `[${vector.join(",")}]`, modelId],
      );
      if (current) result.updated += 1;
      else result.inserted += 1;
    }

    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    await client.end();
  }
}
