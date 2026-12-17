export type AiRuntimeConfig = {
  configured: boolean;
  apiKey: string | null;
  baseUrl: string;
  model: string;
  contextChars: number;
  timeoutMs: number;
  maxQuestionChars: number;
};

export type AiPublicConfig = {
  configured: boolean;
  mode: "online" | "offline";
  contextChars: number;
  maxQuestionChars: number;
  model: string | null;
};

export type ChatMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

export class AiProviderError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AiProviderError";
  }
}

function readInt(value: string | undefined, fallback: number, min: number, max: number): number {
  const parsed = Number.parseInt(value ?? "", 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}

export function getAiConfig(): AiRuntimeConfig {
  const apiKey =
    process.env.AI_API_KEY?.trim() ||
    process.env.DEEPSEEK_API_KEY?.trim() ||
    null;
  const baseUrl =
    process.env.AI_BASE_URL?.trim() || "https://api.deepseek.com";
  const model = process.env.AI_MODEL?.trim() || "deepseek-chat";
  return {
    configured: Boolean(apiKey),
    apiKey,
    baseUrl,
    model,
    contextChars: readInt(process.env.AI_CONTEXT_CHARS, 4000, 500, 16000),
    timeoutMs: readInt(process.env.AI_TIMEOUT_MS, 20000, 1000, 120000),
    maxQuestionChars: readInt(process.env.AI_MAX_QUESTION_CHARS, 500, 50, 2000),
  };
}

export function getPublicAiConfig(): AiPublicConfig {
  const config = getAiConfig();
  return {
    configured: config.configured,
    mode: config.configured ? "online" : "offline",
    contextChars: config.contextChars,
    maxQuestionChars: config.maxQuestionChars,
    model: config.configured ? config.model : null,
  };
}

/**
 * 调用 OpenAI 兼容的 Chat Completions 接口。
 * 不记录 API Key；调用失败时抛出归一化的 AiProviderError，由上层决定降级策略。
 */
export async function requestChatCompletion(
  messages: ChatMessage[],
  options: { config?: AiRuntimeConfig; temperature?: number } = {},
): Promise<string> {
  const config = options.config ?? getAiConfig();
  if (!config.configured || !config.apiKey) {
    throw new AiProviderError("未配置 AI API Key");
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), config.timeoutMs);
  const endpoint = `${config.baseUrl.replace(/\/+$/, "")}/chat/completions`;

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model: config.model,
        messages,
        temperature: options.temperature ?? 0.2,
        stream: false,
      }),
      signal: controller.signal,
      cache: "no-store",
    });

    if (!response.ok) {
      console.warn(`[ai] provider responded with status ${response.status}`);
      throw new AiProviderError(`AI 服务返回错误（${response.status}）`);
    }

    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: unknown } }>;
    };
    const content = data.choices?.[0]?.message?.content;
    let text = "";
    if (typeof content === "string") {
      text = content;
    } else if (Array.isArray(content)) {
      text = content
        .map((part) => {
          if (typeof part === "string") return part;
          if (
            typeof part === "object" &&
            part !== null &&
            "text" in part &&
            typeof (part as { text?: unknown }).text === "string"
          ) {
            return (part as { text: string }).text;
          }
          return "";
        })
        .join("");
    }

    const trimmed = text.trim();
    if (!trimmed) {
      throw new AiProviderError("AI 服务返回了空内容");
    }
    return trimmed;
  } catch (error) {
    if (error instanceof AiProviderError) throw error;
    if (error instanceof Error && error.name === "AbortError") {
      throw new AiProviderError("AI 服务请求超时");
    }
    console.warn("[ai] provider request failed");
    throw new AiProviderError("AI 服务暂时不可用");
  } finally {
    clearTimeout(timeout);
  }
}
