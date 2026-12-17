import { z } from "zod";
import { truncateText } from "./text";

export const STUDIO_TYPES = [
  "FLASHCARDS",
  "QUIZ",
  "MINDMAP",
  "TIMELINE",
  "NOTES",
] as const;

export type StudioType = (typeof STUDIO_TYPES)[number];

export const AI_GENERATABLE_TYPES = [
  "FLASHCARDS",
  "QUIZ",
  "MINDMAP",
  "TIMELINE",
] as const;

export type AiGeneratableType = (typeof AI_GENERATABLE_TYPES)[number];

export const STUDIO_TYPE_LABELS: Record<StudioType, string> = {
  FLASHCARDS: "抽认卡",
  QUIZ: "随堂测验",
  MINDMAP: "思维导图",
  TIMELINE: "时间线",
  NOTES: "学习笔记",
};

export class ArtifactValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ArtifactValidationError";
  }
}

export type Flashcard = {
  id: string;
  front: string;
  back: string;
};

export type QuizSingleQuestion = {
  id: string;
  type: "single";
  question: string;
  options: string[];
  answer: string;
  explanation: string;
};

export type QuizShortQuestion = {
  id: string;
  type: "short";
  question: string;
  answer: string;
  acceptedAnswers: string[];
  explanation: string;
};

export type QuizQuestion = QuizSingleQuestion | QuizShortQuestion;

export type MindNode = {
  label: string;
  children?: MindNode[];
};

export type MindmapContent = {
  title: string;
  children: MindNode[];
};

export type TimelineEvent = {
  time: string;
  title: string;
  description: string;
};

export type NoteContent = {
  text: string;
};

export type StudioContent =
  | Flashcard[]
  | QuizQuestion[]
  | MindmapContent
  | TimelineEvent[]
  | NoteContent;

export type FlashcardProgress = {
  mastered: string[];
};

export type QuizResponse = {
  value: string;
  correct: boolean;
};

export type QuizProgress = {
  responses: Record<string, QuizResponse>;
};

export type StudioProgress = FlashcardProgress | QuizProgress | Record<string, never>;

const flashcardSchema = z.object({
  id: z.string().min(1).max(40),
  front: z.string().min(1).max(200),
  back: z.string().min(1).max(600),
});

const flashcardsSchema = z.array(flashcardSchema).min(1).max(20);

const quizSingleSchema = z.object({
  id: z.string().min(1).max(40),
  type: z.literal("single"),
  question: z.string().min(1).max(300),
  options: z.array(z.string().min(1).max(200)).min(2).max(6),
  answer: z.string().regex(/^[A-F]$/),
  explanation: z.string().max(500),
});

const quizShortSchema = z.object({
  id: z.string().min(1).max(40),
  type: z.literal("short"),
  question: z.string().min(1).max(300),
  answer: z.string().min(1).max(500),
  acceptedAnswers: z.array(z.string().min(1).max(200)).min(1).max(8),
  explanation: z.string().max(500),
});

const quizSchema = z.array(z.union([quizSingleSchema, quizShortSchema])).min(1).max(12);

const mindNodeSchema: z.ZodType<MindNode> = z.lazy(() =>
  z.object({
    label: z.string().min(1).max(60),
    children: z.array(mindNodeSchema).max(10).optional(),
  }),
);

const mindmapSchema = z.object({
  title: z.string().min(1).max(60),
  children: z.array(mindNodeSchema).min(1).max(12),
});

const timelineSchema = z
  .array(
    z.object({
      time: z.string().min(1).max(40),
      title: z.string().min(1).max(80),
      description: z.string().min(1).max(300),
    }),
  )
  .min(1)
  .max(12);

const noteSchema = z.object({
  text: z.string().max(50000),
});

const flashcardProgressSchema = z.object({
  mastered: z.array(z.string().min(1).max(40)).max(100),
});

const quizProgressSchema = z.object({
  responses: z.record(
    z.string().min(1).max(40),
    z.object({
      value: z.string().max(1000),
      correct: z.boolean(),
    }),
  ),
});

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function pickString(record: Record<string, unknown>, keys: string[]): string | null {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string") {
      const trimmed = value.trim();
      if (trimmed) return trimmed;
    }
  }
  return null;
}

function finalize<T>(schema: z.ZodType<T>, value: unknown, label: string): T {
  const result = schema.safeParse(value);
  if (!result.success) {
    throw new ArtifactValidationError(`${label}数据结构校验失败`);
  }
  return result.data;
}

/**
 * 从模型输出中提取 JSON 对象/数组，兼容 ```json 代码块与前后说明文字。
 */
export function extractJson(raw: string): unknown {
  const source = raw.replace(/^\uFEFF/, "").trim();
  if (!source) throw new ArtifactValidationError("模型返回内容为空");

  const fenced = source.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidateSource = fenced ? fenced[1].trim() : source;

  try {
    return JSON.parse(candidateSource);
  } catch {
    // 继续尝试截取首尾括号
  }

  const objectStart = candidateSource.indexOf("{");
  const arrayStart = candidateSource.indexOf("[");
  const starts = [objectStart, arrayStart].filter((item) => item >= 0);
  if (starts.length === 0) {
    throw new ArtifactValidationError("模型返回内容不是有效 JSON");
  }
  const start = Math.min(...starts);
  const openChar = candidateSource[start];
  const closeChar = openChar === "{" ? "}" : "]";
  const end = candidateSource.lastIndexOf(closeChar);
  if (end <= start) {
    throw new ArtifactValidationError("模型返回内容不是有效 JSON");
  }
  const sliced = candidateSource.slice(start, end + 1);
  try {
    return JSON.parse(sliced);
  } catch {
    throw new ArtifactValidationError("模型返回内容不是有效 JSON");
  }
}

export function normalizeFlashcards(raw: unknown): Flashcard[] {
  const list = Array.isArray(raw)
    ? raw
    : isRecord(raw) && Array.isArray(raw.cards)
      ? raw.cards
      : isRecord(raw) && Array.isArray(raw.flashcards)
        ? raw.flashcards
        : null;
  if (!list) throw new ArtifactValidationError("抽认卡数据结构校验失败");

  const cards: Flashcard[] = [];
  for (const item of list) {
    if (!isRecord(item)) continue;
    const front = pickString(item, ["front", "question", "term"]);
    const back = pickString(item, ["back", "answer", "definition"]);
    if (!front || !back) continue;
    cards.push({
      id: `c${cards.length + 1}`,
      front: truncateText(front, 200),
      back: truncateText(back, 600),
    });
    if (cards.length >= 20) break;
  }
  if (cards.length === 0) {
    throw new ArtifactValidationError("抽认卡数据结构校验失败");
  }
  return finalize(flashcardsSchema, cards, "抽认卡");
}

function normalizeSingleQuestion(
  item: Record<string, unknown>,
  id: string,
): QuizSingleQuestion | null {
  const question = pickString(item, ["question", "prompt", "stem"]);
  if (!question) return null;

  const rawOptions = Array.isArray(item.options)
    ? item.options
    : Array.isArray(item.choices)
      ? item.choices
      : null;
  if (!rawOptions) return null;

  const options: string[] = [];
  for (const option of rawOptions) {
    const text = typeof option === "string"
      ? option
      : isRecord(option)
        ? pickString(option, ["text", "label", "content"])
        : null;
    if (!text) continue;
    const cleaned = truncateText(text.replace(/^[A-Fa-f][.、:：)）]\s*/, ""), 200);
    if (cleaned && !options.includes(cleaned)) options.push(cleaned);
    if (options.length >= 6) break;
  }
  if (options.length < 2) return null;

  const rawAnswer = item.answer ?? item.correctAnswer ?? item.correct;
  let answerLetter: string | null = null;
  const normalizeOptionText = (value: string) =>
    value.replace(/^[A-Fa-f][.、:：)）]\s*/, "").trim();

  if (typeof rawAnswer === "number" && Number.isInteger(rawAnswer)) {
    const index = rawAnswer >= 0 && rawAnswer < options.length ? rawAnswer : rawAnswer - 1;
    if (index >= 0 && index < options.length) {
      answerLetter = String.fromCharCode(65 + index);
    }
  } else if (typeof rawAnswer === "string") {
    const trimmed = rawAnswer.trim();
    if (/^[A-Fa-f]$/.test(trimmed)) {
      const index = trimmed.toUpperCase().charCodeAt(0) - 65;
      if (index >= 0 && index < options.length) answerLetter = trimmed.toUpperCase();
    } else {
      const target = normalizeOptionText(trimmed);
      const index = options.findIndex((option) => option === target);
      if (index >= 0) answerLetter = String.fromCharCode(65 + index);
    }
  }
  if (!answerLetter) return null;

  const explanation = pickString(item, ["explanation", "analysis", "reason"]) ?? "";
  return {
    id,
    type: "single",
    question: truncateText(question, 300),
    options,
    answer: answerLetter,
    explanation: truncateText(explanation, 500),
  };
}

function normalizeShortQuestion(
  item: Record<string, unknown>,
  id: string,
): QuizShortQuestion | null {
  const question = pickString(item, ["question", "prompt", "stem"]);
  if (!question) return null;

  const rawAnswer =
    pickString(item, ["answer", "referenceAnswer", "reference"]) ??
    (Array.isArray(item.answer)
      ? item.answer
          .filter((part): part is string => typeof part === "string" && part.trim().length > 0)
          .join("；")
      : null);
  if (!rawAnswer) return null;
  const answer = truncateText(rawAnswer, 500);

  const acceptedRaw = item.acceptedAnswers ?? item.accepted;
  const accepted: string[] = [answer];
  if (Array.isArray(acceptedRaw)) {
    for (const itemAnswer of acceptedRaw) {
      if (typeof itemAnswer !== "string") continue;
      const cleaned = truncateText(itemAnswer, 200);
      if (cleaned && !accepted.includes(cleaned)) accepted.push(cleaned);
      if (accepted.length >= 8) break;
    }
  }

  const explanation = pickString(item, ["explanation", "analysis", "reason"]) ?? "";
  return {
    id,
    type: "short",
    question: truncateText(question, 300),
    answer,
    acceptedAnswers: accepted,
    explanation: truncateText(explanation, 500),
  };
}

export function normalizeQuiz(raw: unknown): QuizQuestion[] {
  const list = Array.isArray(raw)
    ? raw
    : isRecord(raw) && Array.isArray(raw.questions)
      ? raw.questions
      : null;
  if (!list) throw new ArtifactValidationError("随堂测验数据结构校验失败");

  const questions: QuizQuestion[] = [];
  for (const item of list) {
    if (!isRecord(item)) continue;
    const id = `q${questions.length + 1}`;
    const rawType = typeof item.type === "string" ? item.type.trim().toLowerCase() : "";
    const hasOptions =
      (Array.isArray(item.options) && item.options.length > 0) ||
      (Array.isArray(item.choices) && item.choices.length > 0);
    const isShortType =
      rawType === "short" || rawType === "short_answer" || rawType === "essay";
    const isSingleType =
      rawType === "single" ||
      rawType === "single_choice" ||
      rawType === "single-choice" ||
      rawType === "choice" ||
      rawType === "mcq";
    const isSingle = !isShortType && (hasOptions || isSingleType);

    const normalized = isSingle
      ? normalizeSingleQuestion(item, id)
      : normalizeShortQuestion(item, id);

    if (normalized) {
      questions.push(normalized);
      if (questions.length >= 12) break;
    }
  }
  if (questions.length === 0) {
    throw new ArtifactValidationError("随堂测验数据结构校验失败");
  }
  return finalize(quizSchema, questions, "随堂测验");
}

function sanitizeMindNode(
  value: unknown,
  depth: number,
  counter: { total: number },
): MindNode | null {
  if (!isRecord(value)) return null;
  if (depth > 4 || counter.total >= 40) return null;
  const label = pickString(value, ["label", "name", "title", "text"]);
  if (!label) return null;
  counter.total += 1;

  const rawChildren = Array.isArray(value.children) ? value.children : [];
  const children: MindNode[] = [];
  if (depth < 4) {
    for (const child of rawChildren) {
      const sanitized = sanitizeMindNode(child, depth + 1, counter);
      if (sanitized) children.push(sanitized);
      if (children.length >= 10 || counter.total >= 40) break;
    }
  }
  return children.length > 0
    ? { label: truncateText(label, 60), children }
    : { label: truncateText(label, 60) };
}

export function normalizeMindmap(raw: unknown): MindmapContent {
  if (!isRecord(raw)) throw new ArtifactValidationError("思维导图数据结构校验失败");
  const rootSource = isRecord(raw.root) ? raw.root : raw;
  const title =
    pickString(raw, ["title"]) ??
    pickString(rootSource, ["label", "name", "title"]) ??
    "思维导图";
  const rawChildren = Array.isArray(rootSource.children) ? rootSource.children : [];
  const counter = { total: 1 };
  const children: MindNode[] = [];
  for (const child of rawChildren) {
    const sanitized = sanitizeMindNode(child, 1, counter);
    if (sanitized) children.push(sanitized);
    if (children.length >= 12 || counter.total >= 40) break;
  }
  if (children.length === 0) {
    throw new ArtifactValidationError("思维导图数据结构校验失败");
  }
  return finalize(
    mindmapSchema,
    { title: truncateText(title, 60), children },
    "思维导图",
  );
}

export function normalizeTimeline(raw: unknown): TimelineEvent[] {
  const list = Array.isArray(raw)
    ? raw
    : isRecord(raw) && Array.isArray(raw.events)
      ? raw.events
      : isRecord(raw) && Array.isArray(raw.timeline)
        ? raw.timeline
        : null;
  if (!list) throw new ArtifactValidationError("时间线数据结构校验失败");

  const events: TimelineEvent[] = [];
  for (const [index, item] of list.entries()) {
    if (typeof item === "string") {
      const text = truncateText(item, 300);
      if (!text) continue;
      events.push({
        time: `阶段 ${index + 1}`,
        title: truncateText(text, 30),
        description: text,
      });
    } else if (isRecord(item)) {
      const time =
        pickString(item, ["time", "date", "period", "phase", "label"]) ?? `阶段 ${index + 1}`;
      const description =
        pickString(item, ["description", "content", "summary", "detail", "text"]) ?? "";
      const title =
        pickString(item, ["title", "heading", "name"]) ?? (description ? truncateText(description, 30) : null);
      if (!title) continue;
      events.push({
        time: truncateText(time, 40),
        title: truncateText(title, 80),
        description: truncateText(description || title, 300),
      });
    }
    if (events.length >= 12) break;
  }
  if (events.length === 0) {
    throw new ArtifactValidationError("时间线数据结构校验失败");
  }
  return finalize(timelineSchema, events, "时间线");
}

export function normalizeNoteContent(raw: unknown): NoteContent {
  const value = typeof raw === "string" ? { text: raw } : raw;
  if (!isRecord(value) || typeof value.text !== "string") {
    throw new ArtifactValidationError("学习笔记数据结构校验失败");
  }
  const result = noteSchema.safeParse({ text: value.text });
  if (!result.success) {
    throw new ArtifactValidationError("学习笔记内容不能超过 50000 字");
  }
  return result.data;
}

export function validateArtifactContent(type: StudioType, raw: unknown): StudioContent {
  switch (type) {
    case "FLASHCARDS":
      return normalizeFlashcards(raw);
    case "QUIZ":
      return normalizeQuiz(raw);
    case "MINDMAP":
      return normalizeMindmap(raw);
    case "TIMELINE":
      return normalizeTimeline(raw);
    case "NOTES":
      return normalizeNoteContent(raw);
  }
}

export function parseArtifactContent(type: StudioType, rawText: string): StudioContent {
  if (type === "NOTES") {
    // 笔记内容可能是历史纯文本，直接按文本兜底
    try {
      return normalizeNoteContent(extractJson(rawText));
    } catch {
      return normalizeNoteContent(rawText);
    }
  }
  return validateArtifactContent(type, extractJson(rawText));
}

export function normalizeProgress(
  type: StudioType,
  raw: unknown,
): StudioProgress {
  if (type === "FLASHCARDS") {
    if (!isRecord(raw)) throw new ArtifactValidationError("学习进度数据结构校验失败");
    const masteredRaw = raw.mastered ?? [];
    if (!Array.isArray(masteredRaw)) {
      throw new ArtifactValidationError("学习进度数据结构校验失败");
    }
    const mastered = [...new Set(masteredRaw.filter((item): item is string => typeof item === "string"))];
    const result = flashcardProgressSchema.safeParse({ mastered });
    if (!result.success) throw new ArtifactValidationError("学习进度数据结构校验失败");
    return result.data;
  }
  if (type === "QUIZ") {
    if (!isRecord(raw)) throw new ArtifactValidationError("学习进度数据结构校验失败");
    const responses = raw.responses ?? {};
    if (!isRecord(responses)) throw new ArtifactValidationError("学习进度数据结构校验失败");
    if (Object.keys(responses).length > 50) {
      throw new ArtifactValidationError("学习进度数据条目过多");
    }
    const result = quizProgressSchema.safeParse({ responses });
    if (!result.success) throw new ArtifactValidationError("学习进度数据结构校验失败");
    return result.data;
  }
  return {};
}

export function isStudioType(value: unknown): value is StudioType {
  return typeof value === "string" && (STUDIO_TYPES as readonly string[]).includes(value);
}

export function isAiGeneratableType(value: unknown): value is AiGeneratableType {
  return typeof value === "string" && (AI_GENERATABLE_TYPES as readonly string[]).includes(value);
}

export function getArtifactTitle(resourceTitle: string, type: StudioType): string {
  const base = truncateText(resourceTitle, 60);
  return `${base} · ${STUDIO_TYPE_LABELS[type]}`;
}
