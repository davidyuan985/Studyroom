import {
  chunkText,
  detectSections,
  extractKeywords,
  hashString,
  normalizeText,
  pickRelevantSentence,
  seededShuffle,
  splitParagraphs,
  splitSentences,
  truncateText,
  type ScoredChunk,
} from "./text";
import {
  normalizeFlashcards,
  normalizeMindmap,
  normalizeQuiz,
  normalizeTimeline,
} from "./schemas";

export type OfflineAnswer = {
  answer: string;
  citations: Array<{
    chunkIndex: number;
    snippet: string;
    position: number;
  }>;
};

type Topic = {
  heading: string | null;
  sentences: string[];
  content: string;
};

function buildTopics(text: string): Topic[] {
  const sections = detectSections(text)
    .filter((section) => section.sentences.length > 0)
    .map((section) => ({
      heading: section.heading,
      sentences: section.sentences,
      content: section.content,
    }));

  if (sections.length > 0) return sections;

  const sentences = splitSentences(text);
  if (sentences.length === 0) return [];
  const groups: Topic[] = [];
  for (let i = 0; i < sentences.length; i += 2) {
    const group = sentences.slice(i, i + 2);
    const content = group.join(" ");
    const keyword = extractKeywords(content, 1)[0];
    groups.push({
      heading: keyword ? `要点：${keyword}` : `要点 ${groups.length + 1}`,
      sentences: group,
      content,
    });
  }
  return groups;
}

function firstClause(sentence: string, maxLength: number): string {
  const clause = sentence.split(/[，,；;：:]/)[0]?.trim() || sentence.trim();
  return truncateText(clause, maxLength);
}

function uniqueStrings(items: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of items) {
    const cleaned = item.replace(/\s+/g, " ").trim();
    if (!cleaned || seen.has(cleaned)) continue;
    seen.add(cleaned);
    result.push(cleaned);
  }
  return result;
}

export function generateOfflineFlashcards(input: {
  title: string;
  text: string;
}): ReturnType<typeof normalizeFlashcards> {
  const sections = detectSections(input.text).filter((section) => section.sentences.length > 0);
  const cards: Array<{ front: string; back: string }> = [];
  const seenBacks = new Set<string>();

  const pushCard = (front: string, back: string) => {
    const cleanFront = truncateText(front, 180);
    const cleanBack = truncateText(back, 220);
    if (!cleanFront || !cleanBack || seenBacks.has(cleanBack)) return;
    seenBacks.add(cleanBack);
    cards.push({ front: cleanFront, back: cleanBack });
  };

  for (const section of sections) {
    if (!section.heading) continue;
    const back = truncateText(section.sentences.slice(0, 2).join(" "), 220);
    pushCard(`「${truncateText(section.heading, 30)}」的核心要点是什么？`, back);
    if (cards.length >= 8) break;
  }

  if (cards.length < 5) {
    const sentences = splitSentences(input.text);
    for (const sentence of sentences) {
      if (sentence.length < 10) continue;
      const keyword = extractKeywords(sentence, 1)[0];
      if (!keyword) continue;
      pushCard(
        `资料中关于「${keyword}」的关键要点是什么？`,
        truncateText(sentence, 180),
      );
      if (cards.length >= 6) break;
    }
  }

  if (cards.length === 0) {
    const sentences = splitSentences(input.text);
    const content = sentences.slice(0, 2).join(" ");
    pushCard("这份资料主要讲了什么？", truncateText(content || input.text, 200));
  }

  return normalizeFlashcards(cards.slice(0, 8));
}

export function generateOfflineQuiz(input: {
  resourceId: string;
  title: string;
  text: string;
}): ReturnType<typeof normalizeQuiz> {
  const topics = buildTopics(input.text).filter((topic) => topic.sentences.length > 0);
  const questions: unknown[] = [];

  const singleCandidates = topics.filter((topic) =>
    topic.sentences.some((sentence) => sentence.length >= 12),
  );
  const singleCount = Math.min(3, singleCandidates.length);

  for (let i = 0; i < singleCount; i += 1) {
    const topic = singleCandidates[i];
    const correct = truncateText(
      topic.sentences.find((sentence) => sentence.length >= 12) ?? topic.sentences[0],
      90,
    );
    if (!correct) continue;

    const distractorPool: string[] = [];
    for (const other of topics) {
      if (other === topic) continue;
      const candidate = other.sentences.find((sentence) => sentence.length >= 8);
      if (candidate) distractorPool.push(truncateText(candidate, 90));
    }
    for (const sentence of topic.sentences) {
      if (sentence !== correct && sentence.length >= 8) {
        distractorPool.push(truncateText(sentence, 90));
      }
    }
    const distractors = uniqueStrings(distractorPool)
      .filter((item) => item !== correct)
      .slice(0, 3);
    if (distractors.length === 0) continue;

    const options = seededShuffle(
      [correct, ...distractors],
      hashString(`${input.resourceId}:single:${i}`),
    );
    const answerIndex = options.indexOf(correct);
    const label = truncateText(topic.heading ?? extractKeywords(topic.content, 1)[0] ?? "资料内容", 30);
    questions.push({
      id: `q${questions.length + 1}`,
      type: "single",
      question: `根据资料，以下哪一项最符合「${label}」的描述？`,
      options,
      answer: String.fromCharCode(65 + answerIndex),
      explanation: `资料原文：${truncateText(correct, 140)}`,
    });
  }

  const shortCandidates = [...topics]
    .sort((a, b) => Number(Boolean(b.heading)) - Number(Boolean(a.heading)))
    .slice(0, 2);
  for (const topic of shortCandidates) {
    if (questions.length >= 5) break;
    const label = truncateText(
      topic.heading ?? extractKeywords(topic.content, 1)[0] ?? "本段内容",
      30,
    );
    const answer = truncateText(topic.sentences.slice(0, 2).join(" "), 200);
    if (!answer) continue;
    questions.push({
      id: `q${questions.length + 1}`,
      type: "short",
      question: topic.heading
        ? `简述「${label}」的主要要点。`
        : `请用自己的话概括资料中关于「${label}」的主要内容。`,
      answer,
      acceptedAnswers: uniqueStrings([answer, truncateText(topic.sentences[0], 120)]),
      explanation: `可参考资料中与「${label}」相关的段落。`,
    });
  }

  if (questions.length === 0) {
    const sentences = splitSentences(input.text);
    const answer = truncateText(sentences.slice(0, 2).join(" ") || input.text, 200);
    questions.push({
      id: "q1",
      type: "short",
      question: "请概括这份资料的主要内容。",
      answer,
      acceptedAnswers: [answer],
      explanation: "回答覆盖资料的核心主题即可。",
    });
  }

  return normalizeQuiz(questions);
}

export function generateOfflineMindmap(input: {
  title: string;
  text: string;
}): ReturnType<typeof normalizeMindmap> {
  const sections = detectSections(input.text).filter((section) => section.sentences.length > 0);
  const branches: Array<{ label: string; children?: Array<{ label: string }> }> = [];
  const seenLabels = new Set<string>();

  for (const section of sections) {
    if (!section.heading) continue;
    const heading = truncateText(section.heading, 30);
    if (!heading || seenLabels.has(heading)) continue;

    const keywords = extractKeywords(section.content, 5)
      .filter((keyword) => keyword !== heading)
      .slice(0, 3);
    const leaves =
      keywords.length > 0
        ? keywords.map((keyword) => ({ label: truncateText(keyword, 20) }))
        : section.sentences
            .slice(0, 2)
            .map((sentence) => ({ label: firstClause(sentence, 20) }))
            .filter((leaf) => Boolean(leaf.label));

    if (leaves.length === 0) continue;
    seenLabels.add(heading);
    branches.push({ label: heading, children: leaves });
    if (branches.length >= 8) break;
  }

  if (branches.length < 2) {
    const paragraphs = splitParagraphs(input.text);
    const fallback: Array<{ label: string; children?: Array<{ label: string }> }> = [];
    paragraphs.slice(0, 4).forEach((paragraph, index) => {
      if (paragraph.length < 4) return;
      const keywords = extractKeywords(paragraph, 4);
      const label = keywords.length > 0 ? `要点：${truncateText(keywords[0], 16)}` : `要点 ${index + 1}`;
      if (fallback.some((item) => item.label === label)) return;
      const leaves = keywords
        .slice(1, 4)
        .map((keyword) => ({ label: truncateText(keyword, 20) }));
      if (leaves.length === 0) {
        const clauses = splitSentences(paragraph)
          .slice(0, 2)
          .map((sentence) => ({ label: firstClause(sentence, 20) }))
          .filter((leaf) => Boolean(leaf.label));
        fallback.push({ label, children: clauses });
      } else {
        fallback.push({ label, children: leaves });
      }
    });
    if (fallback.length >= 2) {
      branches.length = 0;
      branches.push(...fallback);
    } else if (branches.length === 0 && fallback.length === 1) {
      branches.push(...fallback);
    }
  }

  if (branches.length === 0) {
    const keywords = extractKeywords(input.text, 4);
    if (keywords.length > 0) {
      branches.push({
        label: "核心概念",
        children: keywords.map((keyword) => ({ label: truncateText(keyword, 20) })),
      });
    } else {
      branches.push({
        label: "资料要点",
        children: [
          { label: firstClause(splitSentences(input.text)[0] ?? input.text, 20) || "主要内容" },
        ],
      });
    }
  }

  return normalizeMindmap({
    title: truncateText(input.title, 40) || "资料思维导图",
    children: branches,
  });
}

function detectTimeLabel(heading: string, index: number): string {
  const chapter = heading.match(/^第\s*[一二三四五六七八九十百千0-9]+\s*[章节部分讲篇]/);
  if (chapter) return chapter[0].replace(/\s+/g, " ").trim();
  const date = heading.match(/(\d{4}\s*年(?:\s*\d{1,2}\s*月)?(?:\s*\d{1,2}\s*日)?)/);
  if (date) return date[1].replace(/\s+/g, " ").trim();
  return `第 ${index + 1} 节`;
}

export function generateOfflineTimeline(input: {
  title: string;
  text: string;
}): ReturnType<typeof normalizeTimeline> {
  const sections = detectSections(input.text).filter(
    (section) => section.heading && section.sentences.length > 0,
  );
  const events: unknown[] = [];

  for (const [index, section] of sections.entries()) {
    if (!section.heading) continue;
    const heading = truncateText(section.heading, 40);
    if (!heading) continue;
    const timeMatch = heading.match(/^第\s*[一二三四五六七八九十百千0-9]+\s*[章节部分讲篇]/);
    const title = timeMatch
      ? truncateText(heading.slice(timeMatch[0].length).replace(/^[\s、.：:]+/, ""), 40) || heading
      : heading;
    events.push({
      time: detectTimeLabel(heading, index),
      title,
      description: truncateText(section.sentences.slice(0, 2).join(" "), 160),
    });
    if (events.length >= 10) break;
  }

  if (events.length < 3) {
    const sentences = splitSentences(input.text);
    const fallback: unknown[] = [];
    const groupSize = Math.max(1, Math.ceil(sentences.length / 5));
    for (let i = 0; i < sentences.length && fallback.length < 6; i += groupSize) {
      const group = sentences.slice(i, i + groupSize);
      const text = group.join(" ");
      const keyword = extractKeywords(text, 1)[0];
      fallback.push({
        time: `阶段 ${fallback.length + 1}`,
        title: keyword ? truncateText(keyword, 24) : firstClause(group[0], 24),
        description: truncateText(text, 160),
      });
    }
    if (fallback.length >= events.length) {
      return normalizeTimeline(fallback);
    }
  }

  return normalizeTimeline(events);
}

export function generateOfflineAnswer(input: {
  question: string;
  matches: ScoredChunk[];
}): OfflineAnswer {
  if (input.matches.length === 0) {
    return {
      answer: "在当前资料中未找到与问题直接相关的内容，请尝试换一种问法，或查看资料原文。",
      citations: [],
    };
  }

  const selected: Array<{ snippet: string; chunkIndex: number; position: number }> = [];
  const seenSnippets = new Set<string>();
  for (const match of input.matches) {
    const snippet = pickRelevantSentence(match.chunk.text, input.question, 110);
    if (!snippet || seenSnippets.has(snippet)) continue;
    seenSnippets.add(snippet);
    selected.push({
      snippet,
      chunkIndex: match.chunk.index,
      position: match.chunk.start,
    });
    if (selected.length >= 3) break;
  }

  if (selected.length === 0) {
    return {
      answer: "在当前资料中未找到与问题直接相关的内容，请尝试换一种问法，或查看资料原文。",
      citations: [],
    };
  }

  const questionLabel = truncateText(input.question, 36);
  const lines = selected.map((item, index) => `${index + 1}. ${item.snippet} [${index + 1}]`);
  return {
    answer: `根据当前资料，与「${questionLabel}」相关的内容如下：\n${lines.join("\n")}`,
    citations: selected,
  };
}

/** 将全文切成片段，供问答检索与离线答案使用 */
export function buildChunksForQuestion(text: string) {
  return chunkText(normalizeText(text));
}
