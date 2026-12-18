import {
  generateOfflineFlashcards,
  generateOfflineMindmap,
  generateOfflineQuiz,
  generateOfflineTimeline,
} from "./offline";
import {
  AiProviderError,
  getAiConfig,
  requestChatCompletion,
  type AiRuntimeConfig,
  type ChatMessage,
} from "./provider";
import { acquireOnlineAiSlot } from "./rate-limit";
import {
  ArtifactValidationError,
  extractJson,
  isAiGeneratableType,
  normalizeNoteContent,
  validateArtifactContent,
  type AiGeneratableType,
  type StudioContent,
  type StudioType,
} from "./schemas";
import { truncateText } from "./text";

export type StudioGenerationResult = {
  content: StudioContent;
  mode: "online" | "offline";
  notice?: string;
};

const OFFLINE_STUDIO_NOTICE = "未配置 AI API Key，当前使用本地离线演示生成。";

const TYPE_PROMPTS: Record<AiGeneratableType, string> = {
  FLASHCARDS: [
    "请基于资料生成 5-8 张抽认卡，输出 JSON 数组，每项结构为：",
    '{"front":"正面的问题","back":"背面的答案"}',
    "要求：正面聚焦概念、原因、步骤或对比；背面简洁准确，所有内容必须来自资料。",
  ].join("\n"),
  QUIZ: [
    "请基于资料生成 5-8 道随堂测验题，混合单选题与简答题，输出 JSON 数组。",
    "单选题结构：{\"type\":\"single\",\"question\":\"题干\",\"options\":[\"选项内容\"],\"answer\":\"A\",\"explanation\":\"解析\"}，options 为 4 个选项，answer 用大写字母表示正确选项。",
    "简答题结构：{\"type\":\"short\",\"question\":\"题干\",\"answer\":\"参考答案\",\"acceptedAnswers\":[\"可接受答案\"],\"explanation\":\"解析\"}。",
    "要求：题目必须能由资料作答，解析说明依据。",
  ].join("\n"),
  MINDMAP: [
    "请把资料的知识点整理成思维导图，输出 JSON 对象：",
    '{"title":"根节点标题","children":[{"label":"一级节点","children":[{"label":"二级节点"}]}]}',
    "要求：最多 4 层、总节点数不超过 40，label 简洁（不超过 20 字），覆盖资料的主要结构与要点。",
  ].join("\n"),
  TIMELINE: [
    "请按章节或发展脉络梳理资料的关键节点，输出 JSON 数组，每项结构为：",
    '{"time":"章节或时间标签","title":"节点标题","description":"节点说明"}',
    "要求：5-10 个节点，保持资料原有顺序，时间标签简洁，说明来自资料。",
  ].join("\n"),
};

export function generateOfflineContent(input: {
  resourceId: string;
  resourceTitle: string;
  text: string;
  type: AiGeneratableType;
}): StudioContent {
  switch (input.type) {
    case "FLASHCARDS":
      return generateOfflineFlashcards({
        title: input.resourceTitle,
        text: input.text,
      });
    case "QUIZ":
      return generateOfflineQuiz({
        resourceId: input.resourceId,
        title: input.resourceTitle,
        text: input.text,
      });
    case "MINDMAP":
      return generateOfflineMindmap({
        title: input.resourceTitle,
        text: input.text,
      });
    case "TIMELINE":
      return generateOfflineTimeline({
        title: input.resourceTitle,
        text: input.text,
      });
  }
}

function buildMessages(input: {
  resourceTitle: string;
  text: string;
  type: AiGeneratableType;
  contextChars: number;
}): ChatMessage[] {
  const excerpt = input.text.trim().slice(0, input.contextChars);
  return [
    {
      role: "system",
      content:
        "你是书房社区 Notebook Studio 的学习内容生成器。只输出合法 JSON，不要输出 Markdown 代码块或任何额外说明。所有内容必须严格来自给定资料，不得编造。",
    },
    {
      role: "user",
      content: [
        TYPE_PROMPTS[input.type],
        "",
        `资料标题：${truncateText(input.resourceTitle, 100)}`,
        "资料正文：",
        excerpt,
      ].join("\n"),
    },
  ];
}

export async function generateStudioContent(input: {
  resourceId: string;
  resourceTitle: string;
  text: string;
  type: StudioType;
  config?: AiRuntimeConfig;
  userId?: string;
}): Promise<StudioGenerationResult> {
  if (input.type === "NOTES") {
    return { content: normalizeNoteContent({ text: "" }), mode: "offline" };
  }
  if (!isAiGeneratableType(input.type)) {
    throw new ArtifactValidationError("不支持的学习产物类型");
  }

  const type = input.type;
  const config = input.config ?? getAiConfig();

  if (!config.configured) {
    const content = generateOfflineContent({
      resourceId: input.resourceId,
      resourceTitle: input.resourceTitle,
      text: input.text,
      type,
    });
    return { content, mode: "offline", notice: OFFLINE_STUDIO_NOTICE };
  }

  const gate = acquireOnlineAiSlot(input.userId);
  if (!gate.allowed) {
    const content = generateOfflineContent({
      resourceId: input.resourceId,
      resourceTitle: input.resourceTitle,
      text: input.text,
      type,
    });
    return { content, mode: "offline", notice: gate.notice };
  }

  try {
    return await generateOnlineStudioContent({
      resourceId: input.resourceId,
      resourceTitle: input.resourceTitle,
      text: input.text,
      type,
      config,
    });
  } finally {
    gate.release();
  }
}

async function generateOnlineStudioContent(input: {
  resourceId: string;
  resourceTitle: string;
  text: string;
  type: AiGeneratableType;
  config: AiRuntimeConfig;
}): Promise<StudioGenerationResult> {
  const messages = buildMessages({
    resourceTitle: input.resourceTitle,
    text: input.text,
    type: input.type,
    contextChars: input.config.contextChars,
  });

  const tryOnline = async (): Promise<{ content: StudioContent; raw: string }> => {
    const raw = await requestChatCompletion(messages, {
      config: input.config,
      temperature: 0.2,
    });
    const parsed = extractJson(raw);
    const content = validateArtifactContent(input.type, parsed);
    return { content, raw };
  };

  try {
    const first = await tryOnline();
    return { content: first.content, mode: "online" };
  } catch (error) {
    if (error instanceof AiProviderError) {
      console.warn("[ai] studio provider failed, falling back to offline generation");
      const content = generateOfflineContent({
        resourceId: input.resourceId,
        resourceTitle: input.resourceTitle,
        text: input.text,
        type: input.type,
      });
      return {
        content,
        mode: "offline",
        notice: "AI 服务暂时不可用，已切换为本地离线生成。",
      };
    }

    if (error instanceof ArtifactValidationError) {
      // 轻量重试一次：提示模型上一次输出未通过结构校验
      const retryMessages: ChatMessage[] = [
        ...messages,
        { role: "assistant", content: "上一次输出未通过 JSON 结构校验。" },
        {
          role: "user",
          content:
            "请只返回符合上述要求的合法 JSON，不要包含任何解释文字或代码块标记，并确保字段完整、类型正确。",
        },
      ];
      try {
        const raw = await requestChatCompletion(retryMessages, {
          config: input.config,
          temperature: 0,
        });
        const content = validateArtifactContent(input.type, extractJson(raw));
        return { content, mode: "online" };
      } catch (retryError) {
        if (retryError instanceof AiProviderError) {
          console.warn("[ai] studio retry provider failed, falling back to offline generation");
        } else {
          console.warn("[ai] studio retry validation failed, falling back to offline generation");
        }
        const content = generateOfflineContent({
          resourceId: input.resourceId,
          resourceTitle: input.resourceTitle,
          text: input.text,
          type: input.type,
        });
        return {
          content,
          mode: "offline",
          notice: "AI 生成结果格式异常，已切换为本地离线生成。",
        };
      }
    }

    console.warn("[ai] studio generation failed unexpectedly, falling back to offline generation");
    const content = generateOfflineContent({
      resourceId: input.resourceId,
      resourceTitle: input.resourceTitle,
      text: input.text,
      type: input.type,
    });
    return {
      content,
      mode: "offline",
      notice: "AI 服务暂时不可用，已切换为本地离线生成。",
    };
  }
}

export { OFFLINE_STUDIO_NOTICE };
