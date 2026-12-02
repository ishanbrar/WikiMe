const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
export const DEFAULT_OPENROUTER_MODEL = "deepseek/deepseek-v4.1-flash-1017";
const BACKUP_OPENROUTER_MODELS = [
  "google/gemini-3.1-flash-lite",
  "openai/gpt-4.1-mini",
];
const DEEPSEEK_MAX_PRICE = { prompt: 0.1, completion: 0.4 };

const MAX_RETRIES_PER_MODEL = 3;
const INITIAL_RETRY_MS = 2000;

export function openRouterReferer(): string {
  return (
    process.env.NEXT_PUBLIC_APP_URL ??
    (process.env.VERCEL === "1" ? "https://wikime.online" : "http://localhost:3003")
  );
}

/** The built-in models both support text, images, and JSON responses. */
export function textModelFallbackChain(preferred: string): string[] {
  const extra = process.env.OPENROUTER_FALLBACK_MODELS?.split(",") ?? [];
  return [...new Set(
    [preferred, DEFAULT_OPENROUTER_MODEL, ...BACKUP_OPENROUTER_MODELS, ...extra]
      .map((model) => model.trim())
      .filter(Boolean),
  )];
}

function isRetryableStatus(status: number): boolean {
  return (
    status === 408 ||
    status === 425 ||
    status === 429 ||
    status === 500 ||
    status === 502 ||
    status === 503 ||
    status === 504 ||
    status === 524 ||
    status === 529
  );
}

function parseRateLimitMessage(status: number, body: string): string {
  if (status !== 429) {
    return `OpenRouter error (${status}). Please try again in a moment.`;
  }
  try {
    const data = JSON.parse(body) as {
      error?: { metadata?: { raw?: string }; message?: string };
    };
    const raw = data.error?.metadata?.raw ?? data.error?.message ?? "";
    if (/rate-limit/i.test(raw)) {
      return "AI is temporarily busy (rate limit). We retried automatically — please wait a minute and try again. You can also add your own Google API key at https://openrouter.ai/settings/integrations or set GEMINI_API_KEY on the server.";
    }
  } catch {
    /* ignore */
  }
  return "AI rate limit reached. Please try again in a minute.";
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function openRouterChatCompletion(
  apiKey: string,
  body: Record<string, unknown>,
  options: {
    models: string[];
    signal?: AbortSignal;
    label?: string;
    imageInput?: boolean;
  },
): Promise<string> {
  const models = options.models.filter(Boolean);
  if (!models.length) throw new Error("No OpenRouter model configured");

  let lastError = "OpenRouter request failed";

  for (const model of models) {
    const useDeepSeekRouting = model === DEFAULT_OPENROUTER_MODEL;
    const payload = JSON.stringify({
      ...body,
      model,
      ...(useDeepSeekRouting && {
        provider: {
          sort: options.imageInput ? "latency" : "throughput",
          require_parameters: true,
          max_price: DEEPSEEK_MAX_PRICE,
        },
        reasoning: { enabled: false },
      }),
    });
    for (let attempt = 0; attempt < MAX_RETRIES_PER_MODEL; attempt++) {
      const res = await fetch(OPENROUTER_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "HTTP-Referer": openRouterReferer(),
          "X-Title": "WikiMe",
        },
        body: payload,
        signal: options.signal,
      });

      if (res.ok) {
        const data = (await res.json()) as {
          choices?: { message?: { content?: string } }[];
        };
        const text = data.choices?.[0]?.message?.content ?? "";
        if (!text.trim()) {
          lastError = "OpenRouter returned empty model output";
          if (options.label) {
            console.warn(
              `[WikiMe] OpenRouter empty content (${model}, ${options.label}) — will retry`,
            );
          }
          if (attempt < MAX_RETRIES_PER_MODEL - 1) {
            await sleep(INITIAL_RETRY_MS * 2 ** attempt);
            continue;
          }
          break;
        }
        if (models[0] !== model) {
          console.info(`[WikiMe] OpenRouter used fallback model: ${model}`);
        } else if (useDeepSeekRouting) {
          console.info(`[WikiMe] OpenRouter completed ${options.label ?? "request"} with ${model}`);
        }
        return text;
      }

      const errBody = await res.text();
      if (res.status === 404 || res.status === 410) {
        lastError = "The configured AI models are currently unavailable. Try again shortly.";
        console.warn(`[WikiMe] OpenRouter model unavailable (${model}, HTTP ${res.status})`);
        break;
      }
      lastError = parseRateLimitMessage(res.status, errBody);

      if (!isRetryableStatus(res.status)) {
        console.warn(`[WikiMe] OpenRouter rejected ${model} (HTTP ${res.status})`);
        throw new Error(lastError);
      }

      if (attempt < MAX_RETRIES_PER_MODEL - 1) {
        await sleep(INITIAL_RETRY_MS * 2 ** attempt);
        continue;
      }

      console.warn(
        `[WikiMe] OpenRouter ${res.status} on ${model}, trying next model…`,
      );
      break;
    }
  }

  throw new Error(lastError);
}
