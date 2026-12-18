export type TextChunk = {
  index: number;
  text: string;
  start: number;
  end: number;
};

export type TextSection = {
  heading: string | null;
  paragraphs: string[];
  sentences: string[];
  content: string;
};

export type ScoredChunk = {
  chunk: TextChunk;
  score: number;
};

const CJK_STOP_WORDS = new Set([
  "的",
  "了",
  "和",
  "是",
  "在",
  "我们",
  "你们",
  "他们",
  "可以",
  "这个",
  "那个",
  "一个",
  "一种",
  "以及",
  "或者",
  "但是",
  "因为",
  "所以",
  "如果",
  "就是",
  "不是",
  "对于",
  "通过",
  "进行",
  "自己",
  "什么",
  "如何",
  "这些",
  "那些",
  "需要",
  "没有",
  "已经",
  "还是",
  "只是",
  "这样",
  "那样",
  "每个",
  "每天",
  "同时",
  "其中",
  "之后",
  "之前",
  "之后",
  "一种",
  "一份",
  "一门",
  "一次",
  "一样",
  "什么",
  "怎么",
  "如何",
  "为什么",
  "哪些",
  "哪个",
  "多少",
  "是否",
  "请问",
  "帮我",
  "一下",
  "主要",
  "资料",
  "内容",
  "关于",
  "需要",
  "不等",
  "应该",
  "可能",
  "告诉",
  "解释",
  "分析",
  "总结",
  "概括",
  "简述",
]);

const EN_STOP_WORDS = new Set([
  "the",
  "a",
  "an",
  "of",
  "to",
  "and",
  "or",
  "in",
  "on",
  "for",
  "with",
  "is",
  "are",
  "was",
  "were",
  "be",
  "by",
  "as",
  "at",
  "it",
  "this",
  "that",
  "from",
  "can",
  "will",
  "not",
]);

export function normalizeText(input: string): string {
  return input
    .replace(/\r\n?/g, "\n")
    .replace(/\u00a0/g, " ")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** 以可复现的方式把字符串散列成 32 位无符号整数，用作离线生成的确定性种子 */
export function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function createSeededRandom(seed: number): () => number {
  let state = seed || 1;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function seededShuffle<T>(items: T[], seed: number): T[] {
  const result = [...items];
  const random = createSeededRandom(seed);
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function splitParagraphs(text: string): string[] {
  const normalized = normalizeText(text);
  if (!normalized) return [];
  return normalized
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
}

export function splitSentences(text: string): string[] {
  const normalized = normalizeText(text);
  if (!normalized) return [];
  const parts = normalized
    .split(/(?<=[。！？!?；;])\s*/)
    .map((part) => part.replace(/\s+/g, " ").trim())
    .filter(Boolean);
  return parts;
}

export function truncateText(text: string, maxLength: number): string {
  const compact = text.replace(/\s+/g, " ").trim();
  if (compact.length <= maxLength) return compact;
  return `${compact.slice(0, Math.max(1, maxLength - 1))}…`;
}

/** 切分中文 bigram 与英文/数字词项，用于本地关键词统计和片段相关度打分 */
export function tokenizeForSearch(text: string): string[] {
  const normalized = text.normalize("NFKC").toLowerCase();
  const tokens: string[] = [];

  const words = normalized.match(/[a-z0-9]+/g) ?? [];
  for (const word of words) {
    if (word.length >= 2 && !EN_STOP_WORDS.has(word)) tokens.push(word);
  }

  const cjkRuns = normalized.match(/[\u3400-\u9fff]+/g) ?? [];
  for (const run of cjkRuns) {
    if (run.length === 1) {
      if (!CJK_STOP_WORDS.has(run)) tokens.push(run);
      continue;
    }
    for (let i = 0; i < run.length - 1; i += 1) {
      const bigram = run.slice(i, i + 2);
      if (!CJK_STOP_WORDS.has(bigram)) tokens.push(bigram);
    }
  }

  return tokens;
}

function isUsefulKeyword(word: string): boolean {
  if (!word) return false;
  if (CJK_STOP_WORDS.has(word)) return false;
  if (/^[a-z0-9]+$/.test(word)) return word.length >= 2;
  if (/^[\u3400-\u9fff]+$/.test(word)) return word.length >= 2;
  return word.length >= 2;
}

/** 按词频提取关键词，保持出现顺序稳定 */
export function extractKeywords(text: string, limit = 10): string[] {
  const tokens = tokenizeForSearch(text).filter(isUsefulKeyword);
  const counts = new Map<string, number>();
  const firstSeen = new Map<string, number>();
  tokens.forEach((token, index) => {
    counts.set(token, (counts.get(token) ?? 0) + 1);
    if (!firstSeen.has(token)) firstSeen.set(token, index);
  });
  return [...counts.entries()]
    .sort((a, b) => {
      if (b[1] !== a[1]) return b[1] - a[1];
      return (firstSeen.get(a[0]) ?? 0) - (firstSeen.get(b[0]) ?? 0);
    })
    .map(([token]) => token)
    .filter((token, index, list) => {
      // 过滤被更高频长词包含的重复 bigram 片段
      return !list.some(
        (other, otherIndex) =>
          otherIndex < index && other.length > token.length && other.includes(token),
      );
    })
    .slice(0, limit);
}

const HEADING_PATTERNS: RegExp[] = [
  /^#{1,6}\s+(.+?)\s*#*$/,
  /^第\s*[一二三四五六七八九十百千0-9]+\s*[章节部分讲篇]\s*[、.：:]?\s*(.*)$/,
  /^[一二三四五六七八九十]+、\s*(.+)$/,
  /^\d+(?:\.\d+)*[.、]\s+(.+)$/,
  /^\d+\.\s*(.+)$/,
];

/** 识别一行是否为标题，并返回去除编号后的标题文本 */
export function parseHeading(line: string): string | null {
  const trimmed = line.trim();
  if (!trimmed || trimmed.length > 40) return null;
  if (/[。！？!?；;]$/.test(trimmed)) return null;

  for (const pattern of HEADING_PATTERNS) {
    const match = trimmed.match(pattern);
    if (match) {
      const captured = (match[1] ?? "").trim();
      // “第 3 章 记忆与遗忘”这类标题的章节词本身也很重要
      if (pattern.source.startsWith("^第")) {
        const prefix = trimmed.slice(0, trimmed.length - captured.length).trim();
        const merged = captured ? `${prefix} ${captured}` : prefix;
        return merged.length <= 40 ? merged : merged.slice(0, 40);
      }
      if (captured && captured.length <= 40) return captured;
    }
  }
  return null;
}

/** 按标题行把正文切成章节；没有标题的正文归入 heading 为 null 的单个章节 */
export function detectSections(text: string): TextSection[] {
  const paragraphs = splitParagraphs(text);
  if (paragraphs.length === 0) return [];

  const sections: Array<{ heading: string | null; paragraphs: string[] }> = [];
  let current: { heading: string | null; paragraphs: string[] } = {
    heading: null,
    paragraphs: [],
  };

  for (const paragraph of paragraphs) {
    const heading = paragraph.length <= 40 ? parseHeading(paragraph) : null;
    if (heading) {
      if (current.heading !== null || current.paragraphs.length > 0) {
        sections.push(current);
      }
      current = { heading, paragraphs: [] };
    } else {
      current.paragraphs.push(paragraph);
    }
  }
  if (current.heading !== null || current.paragraphs.length > 0) {
    sections.push(current);
  }

  return sections.map((section) => {
    const content = section.paragraphs.join("\n");
    return {
      heading: section.heading,
      paragraphs: section.paragraphs,
      sentences: splitSentences(content),
      content,
    };
  });
}

/** 把长文按段落切分为带偏移量的片段，保证片段边界尽量落在段落之间 */
export function chunkText(
  text: string,
  options: { chunkSize?: number; overlap?: number } = {},
): TextChunk[] {
  const normalized = normalizeText(text);
  if (!normalized) return [];

  const chunkSize = Math.max(200, options.chunkSize ?? 600);
  const overlap = Math.max(0, Math.min(options.overlap ?? 80, Math.floor(chunkSize / 2)));
  const paragraphs = splitParagraphs(normalized);
  const chunks: TextChunk[] = [];

  let cursor = 0;
  let buffer: string[] = [];
  let bufferStart = 0;

  const flush = () => {
    if (buffer.length === 0) return;
    const content = buffer.join("\n");
    if (content.trim()) {
      const start = normalized.indexOf(content, cursor);
      const realStart = start >= 0 ? start : bufferStart;
      chunks.push({
        index: chunks.length,
        text: content.trim(),
        start: realStart,
        end: realStart + content.length,
      });
      cursor = realStart + content.length;
    }
    buffer = [];
  };

  for (const paragraph of paragraphs) {
    if (paragraph.length > chunkSize) {
      flush();
      for (let start = 0; start < paragraph.length; start += chunkSize - overlap) {
        const piece = paragraph.slice(start, start + chunkSize).trim();
        if (!piece) continue;
        const realStart = normalized.indexOf(piece, cursor);
        const safeStart = realStart >= 0 ? realStart : cursor;
        chunks.push({
          index: chunks.length,
          text: piece,
          start: safeStart,
          end: safeStart + piece.length,
        });
        cursor = safeStart + piece.length;
        if (start + chunkSize >= paragraph.length) break;
      }
      continue;
    }

    const currentLength = buffer.join("\n").length;
    if (buffer.length > 0 && currentLength + 1 + paragraph.length > chunkSize) {
      flush();
    }
    if (buffer.length === 0) {
      const found = normalized.indexOf(paragraph, cursor);
      bufferStart = found >= 0 ? found : cursor;
    }
    buffer.push(paragraph);
  }
  flush();

  return chunks;
}

function countOverlap(questionTokens: string[], chunkTokens: Set<string>): number {
  let score = 0;
  for (const token of questionTokens) {
    if (chunkTokens.has(token)) score += token.length >= 3 ? 2 : 1;
  }
  return score;
}

export type RetrieveChunksOptions = {
  currentPage?: number;
  pageCount?: number;
};

function estimateChunkPage(
  chunk: TextChunk,
  totalLength: number,
  pageCount: number,
): number {
  const safeTotal = totalLength > 0 ? totalLength : 1;
  const ratio = Math.min(1, Math.max(0, chunk.start / safeTotal));
  return Math.min(pageCount, Math.floor(ratio * pageCount) + 1);
}

/** 基于问题关键词与片段词项重合度检索最相关片段；可对当前页附近片段适当加权 */
export function retrieveChunks(
  chunks: TextChunk[],
  question: string,
  limit = 4,
  options: RetrieveChunksOptions = {},
): ScoredChunk[] {
  const questionTokens = [...new Set(tokenizeForSearch(question))];
  if (questionTokens.length === 0) return [];

  // 问题较长时要求至少命中两个词项，避免被“不等”“需要”这类常见双字词误触发
  const minScore = questionTokens.length >= 8 ? 2 : 1;

  const scored = chunks
    .map((chunk) => {
      const chunkTokens = new Set(tokenizeForSearch(chunk.text));
      return { chunk, score: countOverlap(questionTokens, chunkTokens) };
    })
    .filter((item) => item.score >= minScore);

  const { currentPage, pageCount } = options;
  const canApplyPageBoost =
    typeof currentPage === "number" &&
    Number.isInteger(currentPage) &&
    currentPage >= 1 &&
    typeof pageCount === "number" &&
    Number.isInteger(pageCount) &&
    pageCount > 1 &&
    currentPage <= pageCount &&
    scored.length > 0;

  let ranked = scored;
  if (canApplyPageBoost) {
    const totalLength = chunks.reduce((max, chunk) => Math.max(max, chunk.end), 0) || 1;
    ranked = scored.map((item) => {
      const estimatedPage = estimateChunkPage(item.chunk, totalLength, pageCount);
      const distance = Math.abs(estimatedPage - currentPage);
      const bonus = distance === 0 ? 2 : distance === 1 ? 1 : 0;
      return { chunk: item.chunk, score: item.score + bonus };
    });
  }

  ranked.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.chunk.index - b.chunk.index;
  });

  return ranked.slice(0, limit);
}

const FOLLOW_UP_GENERIC_KEYWORDS = new Set([
  "具有",
  "称为",
  "叫做",
  "作为",
  "用来",
  "用于",
  "表示",
  "是指",
  "如下",
  "例如",
  "比如",
  "其中",
  "之间",
  "包括",
  "包含",
  "以及",
  "或者",
  "能够",
  "可以",
  "一个",
  "一些",
  "一种",
  "这种",
  "这类",
  "整体",
  "部分",
  "方面",
  "情况",
  "时候",
  "问题",
  "内容",
  "资料",
  "同学",
  "如下所示",
]);

/** 基于资料片段关键词生成 2–3 条紧扣当前资料的继续追问建议 */
export function buildFollowUpQuestions(input: {
  title: string;
  question: string;
  excerpts: string[];
  currentPage?: number;
  pageCount?: number;
}): string[] {
  const question = input.question.trim();
  const hasValidPage =
    typeof input.currentPage === "number" &&
    Number.isInteger(input.currentPage) &&
    input.currentPage >= 1 &&
    typeof input.pageCount === "number" &&
    Number.isInteger(input.pageCount) &&
    input.pageCount >= 1 &&
    input.currentPage <= input.pageCount;
  const page = hasValidPage ? (input.currentPage as number) : null;

  const corpus = input.excerpts.join("\n");
  const keywords = extractKeywords(corpus, 8)
    .map((keyword) => keyword.trim())
    .filter((keyword) => {
      if (keyword.length < 2) return false;
      if (question.includes(keyword)) return false;
      if (FOLLOW_UP_GENERIC_KEYWORDS.has(keyword)) return false;
      return true;
    });
  const uniqueKeywords: string[] = [];
  for (const keyword of keywords) {
    if (!uniqueKeywords.includes(keyword)) uniqueKeywords.push(keyword);
  }

  const candidates: string[] = [];
  const questionKey = truncateText(question, 80);
  const pushCandidate = (text: string) => {
    const cleaned = truncateText(text, 80);
    if (!cleaned) return;
    if (cleaned === questionKey || cleaned === question) return;
    if (!candidates.includes(cleaned)) candidates.push(cleaned);
  };

  const kw1 = uniqueKeywords[0] ? truncateText(uniqueKeywords[0], 16) : null;
  const kw2 = uniqueKeywords[1] ? truncateText(uniqueKeywords[1], 16) : null;
  const kw3 = uniqueKeywords[2] ? truncateText(uniqueKeywords[2], 16) : null;
  const shortTitle = truncateText(input.title, 20) || "这份资料";

  if (kw1 && kw2 && kw3) {
    pushCandidate(
      page
        ? `请结合第 ${page} 页附近内容，进一步解释「${kw1}」。`
        : `请进一步解释「${kw1}」的含义与作用。`,
    );
    pushCandidate(`资料中「${kw1}」与「${kw2}」之间有什么联系或区别？`);
    pushCandidate(`能否结合资料中的例子或推导，说明「${kw3}」？`);
  } else if (kw1 && kw2) {
    pushCandidate(
      page
        ? `请结合第 ${page} 页附近内容，进一步解释「${kw1}」。`
        : `请进一步解释「${kw1}」的含义与作用。`,
    );
    pushCandidate(`资料中「${kw1}」与「${kw2}」之间有什么联系或区别？`);
    pushCandidate(`能否结合资料中的例子或推导，说明「${kw2}」？`);
  } else if (kw1) {
    pushCandidate(
      page
        ? `请结合第 ${page} 页附近内容，进一步解释「${kw1}」。`
        : `请进一步解释「${kw1}」的含义与作用。`,
    );
    pushCandidate(`资料中关于「${kw1}」有哪些容易混淆的概念？`);
    pushCandidate(`能否结合资料中的例子，说明「${kw1}」的应用场景？`);
  } else {
    pushCandidate(
      page
        ? `请结合第 ${page} 页附近内容，梳理本页的核心要点。`
        : `请梳理「${shortTitle}」的核心要点。`,
    );
    pushCandidate(`资料中「${shortTitle}」这一部分有哪些容易混淆的概念？`);
    pushCandidate(`请结合资料中的例子，说明「${shortTitle}」的重点内容。`);
  }

  const fallbacks = [
    page
      ? `请结合第 ${page} 页附近内容，梳理本页的核心要点。`
      : `请梳理「${shortTitle}」的核心要点。`,
    `资料中「${shortTitle}」这一部分有哪些容易混淆的概念？`,
    `请结合资料中的例子，说明「${shortTitle}」的重点内容。`,
    "这份资料中有哪些需要重点记忆的结论或公式？",
    "请用更通俗的方式解释资料中的关键概念。",
  ];
  for (const fallback of fallbacks) {
    if (candidates.length >= 3) break;
    pushCandidate(fallback);
  }

  return candidates.slice(0, 3);
}

/** 根据资料标题与章节生成 3 条可点击的快捷提问建议 */
export function buildQuestionSuggestions(text: string, title: string): string[] {
  const templates = [
    (heading: string) => `「${truncateText(heading, 24)}」的核心要点是什么？`,
    (heading: string) => `请解释「${truncateText(heading, 24)}」的主要内容。`,
    (heading: string) => `「${truncateText(heading, 24)}」有哪些需要记住的要点？`,
  ];
  const suggestions: string[] = [];

  const sections = detectSections(text).filter(
    (section) => section.heading && section.sentences.length > 0,
  );
  for (const section of sections) {
    if (suggestions.length >= 3 || !section.heading) break;
    const question = templates[suggestions.length](section.heading);
    if (!suggestions.includes(question)) suggestions.push(question);
  }

  if (suggestions.length < 3) {
    const keywords = extractKeywords(`${title}\n${text}`, 4);
    for (const keyword of keywords) {
      if (suggestions.length >= 3) break;
      const question = `资料中关于「${truncateText(keyword, 16)}」的关键要点是什么？`;
      if (!suggestions.includes(question)) suggestions.push(question);
    }
  }

  if (suggestions.length === 0) {
    return [
      "这份资料的核心要点是什么？",
      "请帮我梳理资料中的关键概念。",
      "请总结资料的主要内容。",
    ];
  }
  return suggestions;
}

/** 从片段中挑选与问题最相关的一句作为引用摘录 */
export function pickRelevantSentence(chunkText: string, question: string, maxLength = 120): string {
  const sentences = splitSentences(chunkText);
  if (sentences.length === 0) return truncateText(chunkText, maxLength);

  const questionTokens = new Set(tokenizeForSearch(question));
  let best = sentences[0];
  let bestScore = -1;
  for (const sentence of sentences) {
    const tokens = tokenizeForSearch(sentence);
    let score = 0;
    for (const token of tokens) {
      if (questionTokens.has(token)) score += 1;
    }
    if (score > bestScore) {
      best = sentence;
      bestScore = score;
    }
  }
  return truncateText(best, maxLength);
}
