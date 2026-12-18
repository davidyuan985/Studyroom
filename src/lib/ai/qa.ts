import { generateOfflineAnswer } from "./offline";
import { acquireOnlineAiSlot } from "./rate-limit";
import {
  AiProviderError,
  getAiConfig,
  requestChatCompletion,
  type ChatMessage,
  type AiRuntimeConfig,
} from "./provider";
import {
  buildFollowUpQuestions,
  chunkText,
  normalizeText,
  pickRelevantSentence,
  retrieveChunks,
  truncateText,
  type ScoredChunk,
} from "./text";

export type QaCitation = {
  index: number;
  chunkIndex: number;
  snippet: string;
  position: number;
};

export type QaHistoryItem = {
  role: "user" | "assistant";
  content: string;
};

export type QaResult = {
  answer: string;
  citations: QaCitation[];
  mode: "online" | "offline";
  notice?: string;
  followUps: string[];
};

const NO_MATCH_ANSWER =
  "在当前资料中未找到与问题直接相关的内容，请尝试换一种问法，或查看资料原文。";

const OFFLINE_NOTICE = "未配置 AI API Key，当前使用本地离线演示回答。";

function isSummaryQuestion(question: string): boolean {
  return /核心|要点|概要|概括|总结|梳理|讲了什么|讲什么|主要内容|关键概念|全文|整体|主要讲/.test(
    question,
  );
}

const INSUFFICIENT_EVIDENCE_PATTERNS = [
  /当前资料中未找到/,
  /未找到与问题直接相关/,
  /资料(?:中|里)?(?:未|没有|无法)(?:找到|覆盖|提及|涉及|包含|提供|说明)/,
  /没有(?:直接)?相关(?:的)?(?:内容|信息|依据)/,
  /无法(?:从|根据)(?:当前)?资料/,
];

function isInsufficientEvidenceAnswer(answer: string): boolean {
  const compact = answer.replace(/\s+/g, "");
  if (!compact) return false;
  return INSUFFICIENT_EVIDENCE_PATTERNS.some((pattern) => pattern.test(compact));
}

function toHistoryMessages(history: QaHistoryItem[] | undefined): ChatMessage[] {
  if (!history || history.length === 0) return [];
  return history
    .filter(
      (item) =>
        (item.role === "user" || item.role === "assistant") &&
        typeof item.content === "string" &&
        item.content.trim().length > 0,
    )
    .slice(-6)
    .map((item) => ({
      role: item.role,
      content: truncateText(item.content, 1500),
    }));
}

function selectChunksWithinBudget(
  matches: ScoredChunk[],
  contextChars: number,
): Array<{ match: ScoredChunk; excerpt: string }> {
  const selected: Array<{ match: ScoredChunk; excerpt: string }> = [];
  let remaining = contextChars;

  for (const match of matches) {
    if (selected.length >= 4) break;
    if (remaining < 80 && selected.length > 0) break;
    const raw = match.chunk.text.trim();
    if (!raw) continue;
    const excerpt = raw.length > remaining ? raw.slice(0, remaining).trim() : raw;
    if (!excerpt) continue;
    selected.push({ match, excerpt });
    remaining -= excerpt.length;
    if (remaining <= 0) break;
  }
  return selected;
}

function offlineResult(
  question: string,
  matches: ScoredChunk[],
  mode: "online" | "offline",
  notice: string,
  followUps: string[],
): QaResult {
  const offline = generateOfflineAnswer({ question, matches });
  return {
    answer: offline.answer,
    citations: offline.citations.map((citation, index) => ({
      index: index + 1,
      chunkIndex: citation.chunkIndex,
      snippet: citation.snippet,
      position: citation.position,
    })),
    mode,
    notice,
    followUps,
  };
}

function buildSystemPrompt(input: {
  resourceTitle: string;
  selected: Array<{ match: ScoredChunk; excerpt: string }>;
}): string {
  const context = input.selected
    .map((item, index) => `[片段 ${index + 1}]\n${item.excerpt}`)
    .join("\n\n");
  return [
    "你是书房社区的学习助教。请仅依据下面提供的资料片段回答用户问题。",
    "规则：",
    "1. 只能使用给定片段中的信息，不得使用片段之外的知识，不得编造内容；",
    "2. 回答中每个关键结论后使用 [1]、[2] 标注引用来源片段编号；",
    "3. 如果片段中没有足够信息，请直接回答“当前资料中未找到与问题直接相关的内容”，不要输出任何引用编号；",
    "4. 使用简洁清晰的中文作答，可使用 Markdown（分点列表、加粗、代码块、标题等）排版，不要输出 HTML；数学/物理公式使用标准 LaTeX，行内公式用 $...$，块级公式用 $$...$$，需要时给出简洁的推导步骤。",
    "",
    `资料标题：${truncateText(input.resourceTitle, 100)}`,
    "",
    "资料片段：",
    context,
  ].join("\n");
}

export async function answerQuestion(input: {
  resourceTitle: string;
  text: string;
  question: string;
  history?: QaHistoryItem[];
  config?: AiRuntimeConfig;
  userId?: string;
  currentPage?: number;
  pageCount?: number;
}): Promise<QaResult> {
  const config = input.config ?? getAiConfig();
  const question = input.question.trim();
  const baseMode: "online" | "offline" = config.configured ? "online" : "offline";
  const pageCount =
    typeof input.pageCount === "number" &&
    Number.isInteger(input.pageCount) &&
    input.pageCount >= 1
      ? input.pageCount
      : undefined;
  const currentPage =
    typeof input.currentPage === "number" &&
    Number.isInteger(input.currentPage) &&
    input.currentPage >= 1 &&
    pageCount !== undefined
      ? Math.min(input.currentPage, pageCount)
      : undefined;
  const normalizedText = normalizeText(input.text);
  if (!normalizedText) {
    return {
      answer: NO_MATCH_ANSWER,
      citations: [],
      mode: "offline",
      notice: "该资料暂无可用于问答的正文内容。",
      followUps: [],
    };
  }
  if (!question) {
    return { answer: "请输入你想问的问题。", citations: [], mode: baseMode, followUps: [] };
  }

  const chunks = chunkText(normalizedText);
  let matches = retrieveChunks(chunks, question, 5, { currentPage, pageCount });
  if (matches.length === 0 && isSummaryQuestion(question)) {
    matches = chunks.slice(0, 4).map((chunk) => ({ chunk, score: 0 }));
  }
  if (matches.length === 0) {
    return {
      answer: NO_MATCH_ANSWER,
      citations: [],
      mode: baseMode,
      notice: "当前资料中未找到与问题直接相关的片段，未调用 AI 模型。",
      followUps: [],
    };
  }

  const selected = selectChunksWithinBudget(matches, config.contextChars);
  if (selected.length === 0) {
    return {
      answer: NO_MATCH_ANSWER,
      citations: [],
      mode: baseMode,
      notice: "当前资料中未找到与问题直接相关的片段，未调用 AI 模型。",
      followUps: [],
    };
  }

  const followUps = buildFollowUpQuestions({
    title: input.resourceTitle,
    question,
    excerpts: selected.map((item) => item.excerpt),
    currentPage,
    pageCount,
  });

  if (!config.configured) {
    return offlineResult(
      question,
      selected.map((item) => item.match),
      "offline",
      OFFLINE_NOTICE,
      followUps,
    );
  }

  const messages: ChatMessage[] = [
    {
      role: "system",
      content: buildSystemPrompt({
        resourceTitle: input.resourceTitle,
        selected,
      }),
    },
    ...toHistoryMessages(input.history),
    { role: "user", content: question },
  ];

  const gate = acquireOnlineAiSlot(input.userId);
  if (!gate.allowed) {
    return offlineResult(
      question,
      selected.map((item) => item.match),
      "offline",
      gate.notice,
      followUps,
    );
  }

  try {
    const rawAnswer = await requestChatCompletion(messages, { config });
    const maxRef = selected.length;

    // 清除越界引用编号，保留有效引用
    const cleaned = rawAnswer
      .replace(/\[(\d+)\]/g, (matched, digits: string) => {
        const index = Number(digits);
        return index >= 1 && index <= maxRef ? matched : "";
      })
      .replace(/[ \t]+\n/g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim();

    const referenced: number[] = [];
    for (const match of cleaned.matchAll(/\[(\d+)\]/g)) {
      const index = Number(match[1]);
      if (index >= 1 && index <= maxRef && !referenced.includes(index)) {
        referenced.push(index);
      }
    }

    if (referenced.length === 0) {
      if (isInsufficientEvidenceAnswer(cleaned)) {
        return {
          answer: cleaned.length > 6000 ? cleaned.slice(0, 6000) : cleaned,
          citations: [],
          mode: "online",
          followUps,
        };
      }
      return offlineResult(
        question,
        selected.map((item) => item.match),
        "offline",
        "AI 回答未包含有效引用，已切换为本地离线演示回答。",
        followUps,
      );
    }

    const citations: QaCitation[] = referenced.map((index) => {
      const item = selected[index - 1];
      return {
        index,
        chunkIndex: item.match.chunk.index,
        snippet: pickRelevantSentence(item.excerpt, question, 130),
        position: item.match.chunk.start,
      };
    });

    return {
      answer: cleaned.length > 6000 ? cleaned.slice(0, 6000) : cleaned,
      citations,
      mode: "online",
      followUps,
    };
  } catch (error) {
    if (error instanceof AiProviderError) {
      return offlineResult(
        question,
        selected.map((item) => item.match),
        "offline",
        "AI 服务暂时不可用，已切换为本地离线演示回答。",
        followUps,
      );
    }
    console.warn("[ai] qa failed, falling back to offline answer");
    return offlineResult(
      question,
      selected.map((item) => item.match),
      "offline",
      "AI 服务暂时不可用，已切换为本地离线演示回答。",
      followUps,
    );
  } finally {
    gate.release();
  }
}

export { OFFLINE_NOTICE, NO_MATCH_ANSWER };
