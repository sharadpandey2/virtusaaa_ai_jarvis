import { createHash } from "node:crypto";

export const EMBEDDING_DIMENSIONS = 384;
export const LOCAL_EMBEDDING_MODEL = "local-hash-v1";

export const HUGGINGFACE_BASE_URL = "https://router.huggingface.co/v1";
export const HUGGINGFACE_DEFAULT_EMBEDDING_MODEL = "sentence-transformers/all-MiniLM-L6-v2";
export const HUGGINGFACE_DEFAULT_LLM_MODEL = "meta-llama/Llama-3.1-8B-Instruct";

export interface EmbeddingSettings {
  apiKey: string;
  baseUrl: string;
  model: string;
  modelId: string;
  provider: boolean;
  providerName: "local" | "huggingface" | "openai-compatible";
}

export interface LlmSettings {
  apiKey: string;
  baseUrl: string;
  model: string;
}

function trimBaseUrl(value: string): string {
  return value.trim().replace(/\/+$/, "");
}

function firstEnv(...names: string[]): string {
  for (const name of names) {
    const value = process.env[name];
    if (typeof value === "string" && value.trim().length > 0) {
      return value.trim();
    }
  }
  return "";
}

/**
 * True when the Hugging Face provider should be used for embeddings.
 * `EMBEDDING_PROVIDER=huggingface` forces it; `EMBEDDING_PROVIDER=local` disables it.
 * Without `EMBEDDING_PROVIDER`, Hugging Face is used when `HF_TOKEN` is set and no
 * OpenAI/LLM key is set.
 */
export function useHuggingFaceEmbeddings(): boolean {
  const provider = firstEnv("EMBEDDING_PROVIDER", "EMBEDDING_PROVIDER_NAME").toLowerCase();
  if (provider === "huggingface" || provider === "hf") return true;
  if (provider === "local" || provider === "openai" || provider === "compatible") return false;
  const hfToken = firstEnv("HF_TOKEN", "HUGGINGFACE_API_KEY", "HUGGINGFACE_HUB_TOKEN");
  const otherKey = firstEnv("EMBEDDING_API_KEY", "LLM_API_KEY", "OPENAI_API_KEY");
  return hfToken.length > 0 && otherKey.length === 0;
}

export function getEmbeddingSettings(): EmbeddingSettings {
  if (useHuggingFaceEmbeddings()) {
    const apiKey = firstEnv("HF_TOKEN", "HUGGINGFACE_API_KEY", "HUGGINGFACE_HUB_TOKEN");
    const baseUrl = trimBaseUrl(
      firstEnv("HUGGINGFACE_BASE_URL", "HF_BASE_URL") || HUGGINGFACE_BASE_URL,
    );
    const model = firstEnv("HUGGINGFACE_EMBEDDING_MODEL", "HF_EMBEDDING_MODEL") || HUGGINGFACE_DEFAULT_EMBEDDING_MODEL;
    if (!apiKey) {
      return {
        apiKey: "",
        baseUrl,
        model: LOCAL_EMBEDDING_MODEL,
        modelId: `${LOCAL_EMBEDDING_MODEL}:${EMBEDDING_DIMENSIONS}`,
        provider: false,
        providerName: "local",
      };
    }
    return {
      apiKey,
      baseUrl: baseUrl || HUGGINGFACE_BASE_URL,
      model,
      modelId: `huggingface:${model}:${EMBEDDING_DIMENSIONS}`,
      provider: true,
      providerName: "huggingface",
    };
  }

  const apiKey = firstEnv("EMBEDDING_API_KEY", "LLM_API_KEY", "OPENAI_API_KEY");
  const defaultBase = "https://api.openai.com/v1";
  const baseUrl = trimBaseUrl(
    firstEnv("EMBEDDING_BASE_URL", "LLM_BASE_URL") || defaultBase,
  );
  const model = firstEnv("EMBEDDING_MODEL") || "text-embedding-3-small";

  if (!apiKey) {
    return {
      apiKey: "",
      baseUrl,
      model: LOCAL_EMBEDDING_MODEL,
      modelId: `${LOCAL_EMBEDDING_MODEL}:${EMBEDDING_DIMENSIONS}`,
      provider: false,
      providerName: "local",
    };
  }

  let host = baseUrl;
  try {
    host = new URL(baseUrl).hostname;
  } catch {
    // Keep the raw base URL as part of the model id.
  }

  return {
    apiKey,
    baseUrl: baseUrl || defaultBase,
    model,
    modelId: `${host}:${model}:${EMBEDDING_DIMENSIONS}`,
    provider: true,
    providerName: "openai-compatible",
  };
}

export function getLlmSettings(): LlmSettings | null {
  const explicitKey = firstEnv("LLM_API_KEY", "OPENAI_API_KEY");
  const hfKey = firstEnv("HF_TOKEN", "HUGGINGFACE_API_KEY");
  const apiKey = explicitKey || hfKey;
  if (!apiKey) return null;
  const isHfKey = explicitKey.length === 0 && hfKey.length > 0;
  const baseUrl = trimBaseUrl(
    firstEnv("LLM_BASE_URL", "EMBEDDING_BASE_URL") ||
      (isHfKey ? HUGGINGFACE_BASE_URL : "https://api.openai.com/v1"),
  );
  const model =
    firstEnv("LLM_MODEL") ||
    (isHfKey
      ? firstEnv("HUGGINGFACE_LLM_MODEL", "HF_LLM_MODEL") || HUGGINGFACE_DEFAULT_LLM_MODEL
      : "gpt-4o-mini");
  return { apiKey, baseUrl: baseUrl || "https://api.openai.com/v1", model };
}

/** Deterministic lexical embedding used when no embedding provider is configured. */
export function hashEmbedding(text: string, dims = EMBEDDING_DIMENSIONS): number[] {
  const vector = new Array<number>(dims).fill(0);
  const tokens = text.toLowerCase().match(/[a-z0-9]+/g) ?? [];
  for (const token of tokens) {
    const digest = createHash("sha256").update(token, "utf8").digest();
    const index = digest.readUInt32BE(0) % dims;
    const sign = digest[4]! % 2 === 0 ? 1 : -1;
    vector[index] = (vector[index] ?? 0) + sign;
  }
  let norm = 0;
  for (const value of vector) norm += value * value;
  norm = Math.sqrt(norm) || 1;
  return vector.map((value) => Number((value / norm).toFixed(6)));
}

export async function embedText(text: string): Promise<{ vector: number[]; modelId: string }> {
  const settings = getEmbeddingSettings();
  if (!settings.provider) {
    return { vector: hashEmbedding(text), modelId: settings.modelId };
  }

  let response: Response;
  try {
    response = await fetch(`${settings.baseUrl}/embeddings`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${settings.apiKey}`,
      },
      body: JSON.stringify({
        model: settings.model,
        input: text,
        // Only OpenAI-compatible endpoints accept the `dimensions` field.
        ...(settings.providerName === "openai-compatible" ? { dimensions: EMBEDDING_DIMENSIONS } : {}),
      }),
      signal: AbortSignal.timeout(20_000),
    });
  } catch (error) {
    throw new Error(
      `Embedding request failed: ${error instanceof Error ? error.message : "network error"}`,
    );
  }

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(
      `Embedding provider returned ${response.status}${detail ? `: ${detail.slice(0, 200)}` : ""}`,
    );
  }

  const payload = (await response.json()) as {
    data?: Array<{ embedding?: number[] }>;
  };
  const vector = payload.data?.[0]?.embedding;
  if (!Array.isArray(vector) || vector.length !== EMBEDDING_DIMENSIONS) {
    throw new Error(
      `Embedding provider returned ${Array.isArray(vector) ? vector.length : "no"} values; expected ${EMBEDDING_DIMENSIONS}.`,
    );
  }
  return { vector, modelId: settings.modelId };
}

export async function chatCompletion(
  systemPrompt: string,
  userPrompt: string,
  settings: LlmSettings,
): Promise<string> {
  let response: Response;
  try {
    response = await fetch(`${settings.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${settings.apiKey}`,
      },
      body: JSON.stringify({
        model: settings.model,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        temperature: 0.1,
        max_tokens: 500,
      }),
      signal: AbortSignal.timeout(30_000),
    });
  } catch (error) {
    throw new Error(
      `LLM request failed: ${error instanceof Error ? error.message : "network error"}`,
    );
  }

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(
      `LLM provider returned ${response.status}${detail ? `: ${detail.slice(0, 200)}` : ""}`,
    );
  }

  const payload = (await response.json()) as {
    choices?: Array<{ message?: { content?: string | null } }>;
  };
  const content = payload.choices?.[0]?.message?.content?.trim();
  if (!content) {
    throw new Error("LLM provider returned an empty answer.");
  }
  return content;
}

/** Masks account numbers, IBANs, emails and phone numbers before embedding or LLM calls. */
export function maskSensitiveData(input: string): string {
  const tokenize = (value: string) =>
    `ACCT_TOK_${createHash("sha256").update(value, "utf8").digest("hex").slice(0, 12)}`;
  return input
    .replace(/\b[A-Z]{2}\d{2}[A-Z0-9]{11,30}\b/g, (iban) => tokenize(iban))
    .replace(/\b\d{8,18}\b/g, (acct) => tokenize(acct))
    .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, "[REDACTED_EMAIL]")
    .replace(/\+?\d[\d\s()-]{7,}\d/g, "[REDACTED_PHONE]");
}
