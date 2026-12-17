import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { hashSync } from "bcryptjs";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import {
  ensureStorageRoot,
  getResourceDir,
  removeResourceDir,
  resolveStoredPath,
  stageDirFor,
  writeStagedFile,
} from "./storage";
import { prisma } from "./prisma";
import { convertTextDocument } from "./reader/convert";

export const DEMO_CREDENTIALS = {
  username: "demo",
  password: "demo1234",
} as const;

export const DEMO_USER_PROFILE = {
  username: DEMO_CREDENTIALS.username,
  displayName: "体验同学",
  bio: "书房社区的公共体验账号，欢迎随意探索与重置",
  role: "DEMO" as const,
} as const;

export const DEMO_SUBJECT_IDS = {
  psych: "seed-subject-psych",
  cs: "seed-subject-cs",
} as const;

export const DEMO_COURSE_IDS = {
  psych: "seed-course-psych",
  cs: "seed-course-cs",
} as const;

export const DEMO_RESOURCE_IDS = {
  psychMemory: "seed-resource-psych-memory",
  howToLearn: "seed-resource-how-to-learn",
  examWeek: "seed-resource-exam-week",
} as const;

type DemoSubjectKey = keyof typeof DEMO_SUBJECT_IDS;
type DemoCourseKey = keyof typeof DEMO_COURSE_IDS;

export const DEMO_SUBJECTS: Array<{
  key: DemoSubjectKey;
  id: string;
  name: string;
  nameKey: string;
  aliases: string[];
}> = [
  {
    key: "psych",
    id: DEMO_SUBJECT_IDS.psych,
    name: "心理学",
    nameKey: "心理学",
    aliases: ["心理", "认知科学", "学习科学"],
  },
  {
    key: "cs",
    id: DEMO_SUBJECT_IDS.cs,
    name: "计算机",
    nameKey: "计算机",
    aliases: ["编程", "Python", "程序设计", "计算机科学"],
  },
];

export const DEMO_COURSES: Array<{
  key: DemoCourseKey;
  id: string;
  subjectId: string;
  title: string;
  code: string;
  description: string;
  color: string;
  icon: string;
  semester: string;
}> = [
  {
    key: "psych",
    id: DEMO_COURSE_IDS.psych,
    subjectId: DEMO_SUBJECT_IDS.psych,
    title: "心理学导论",
    code: "PSYC101",
    description:
      "从记忆、注意与学习动机入手，建立理解人类学习行为的第一个框架。",
    color: "#8C6A4A",
    icon: "🧠",
    semester: "2026 秋季",
  },
  {
    key: "cs",
    id: DEMO_COURSE_IDS.cs,
    subjectId: DEMO_SUBJECT_IDS.cs,
    title: "Python 程序设计",
    code: "CS101",
    description: "面向零基础跨专业同学，用数据与小题掌握编程基本思维。",
    color: "#6B8E7B",
    icon: "🐍",
    semester: "2026 秋季",
  },
];

export type DemoResourceDefinition = {
  id: string;
  title: string;
  description: string;
  category: "COURSE_MATERIAL" | "BOOK_ARTICLE" | "GENERAL";
  format: "PDF" | "MARKDOWN";
  materialType: "COURSEWARE" | "OTHER";
  answerStatus: "NOT_APPLICABLE";
  subjectId: string | null;
  courseId: string | null;
  tags: string[];
  semester: string;
  fileName: string;
  mimeType: string;
  extractedText: string;
  pageCount: number;
};

const PSYCH_MEMORY_TEXT = `第 3 章 记忆与遗忘 课件精要

一、记忆的三个阶段
记忆并不是一次完成的复制，而要经过编码、存储与提取三个环节。感觉记忆只保留极短时间，其中被注意到的信息进入短时记忆；短时记忆容量有限，大约只能同时处理四到七个组块，但通过复述与组块化可以延长停留时间。经过精细加工的信息进一步转入长时记忆，成为相对稳定的知识结构。

二、工作记忆与组块
工作记忆是对信息进行暂时加工与操作的系统。初学一门新学科时，零散概念会占满工作记忆，因此理解会显得吃力。把知识点组织成有意义的组块，例如把公式与适用条件捆绑在一起，可以显著降低认知负荷，让思考留出空间。

三、艾宾浩斯遗忘曲线
遗忘在学习之后立即开始，最初几小时下降最快，随后逐渐趋缓。这意味着"学完就放着"是最不划算的策略。对抗遗忘的关键不是一次学很久，而是在遗忘发生之前安排复习：第一次复习放在当天，第二次放在一两天后，第三次放在一周左右，之后逐步拉长间隔。

四、提取练习优于重复阅读
反复阅读同一页材料会带来熟悉感，但熟悉并不等于能够回忆。合上书尝试写出要点、做自测题、向同学讲解，都属于提取练习。每一次成功或费力的提取都会加强记忆痕迹，效果通常好于把时间花在重复浏览上。

五、系列位置效应与睡眠
学习材料时，开头与结尾部分往往记得最牢，中间部分最容易被遗忘。复习时可以把重点放在中间段落，或者把长材料拆成较短单元。此外，睡眠在记忆巩固中扮演重要角色，熬夜突击后缺少睡眠，第二天提取效率会明显下降。

六、本章复习建议
学完本章后，请先不看笔记写出记忆三阶段与工作记忆容量的要点，再对照课件查漏补缺；随后尝试用一个生活中的例子解释遗忘曲线，并把下一次复习时间写进计划表。`;

const HOW_TO_LEARN_TEXT = `第 4 章 费曼技巧与主动回忆

一、为什么"看懂了"常常只是错觉
重读教材和跟着老师思路走，会让人产生流畅感，这种流畅感很容易被误认为已经掌握。作者把这种现象称为能力错觉：当材料本身排列得很有逻辑时，读者只是认出了逻辑，却未必能在需要时独立产出。检验是否真正掌握的标准，是你能否在没有任何提示的情况下把它讲清楚。

二、费曼技巧的四个步骤
第一步，选定一个概念，把它写在一张白纸的顶端。第二步，假设你要讲给一位完全没有学过这门课的朋友听，用最朴素的词解释它，尽量不借用教材里的现成句子。第三步，遇到卡壳或只能照搬术语的地方，做个记号，回到原始材料重新学习那一小块。第四步，简化并有条理地重写解释，尝试用一个类比或一个生活例子收尾。整个流程的核心是暴露漏洞，而不是写出一份漂亮的笔记。

三、主动回忆的用法
主动回忆指在合上材料的状态下，主动从记忆中提取信息。它可以表现为自问自答、空白纸默写、做练习题或制作抽认卡。关键点是先尝试再查看答案：哪怕第一次想不起来，这个费力的过程本身也在加强后续记忆。若一遇到卡壳就立刻翻书，效果会大打折扣。

四、间隔与交错练习
把同一类题目连续做很多遍，短期正确率会上升，但迁移到新题时表现会下降。更有效的方法是把不同章节、不同题型交错安排，并让复习分散在几天之内。交错会带来更强的困难感，但正是这种适度的困难促进了灵活运用。

五、一份可执行的自学清单
1. 学完一个小节后，合上书用三句话概括核心观点。
2. 找出一个必须解释清楚的概念，按费曼四步写一页讲稿。
3. 把讲稿压缩成一张抽认卡，正反面分别写问题与答案。
4. 在当天、隔天与一周后各安排一次主动回忆，并在回忆后及时核对。
5. 每周末挑一道综合题，限时独立完成，再根据错因回到相应小节。
坚持这套流程，比延长每天的学习时长更能带来稳定的进步。`;

const EXAM_WEEK_TEXT = `跨专业期末周复习计划模板与时间分配方法

一、先排优先级，再排时间
期末周最常见的失误，是平均分配时间给所有科目。建议先做一张两列清单：左列写各门课的考试时间与分值占比，右列写自己目前的掌握程度（熟练、一般、薄弱）。优先把时间投给"分值高且掌握薄弱"的科目，熟练科目只保留少量维护性复习。跨专业课程尤其要预留理解基本概念的时间，不要直接刷题。

二、七天模板
第 1 天：整理每门课的目录与重点清单，完成一次诊断性自测，标出薄弱章节。
第 2 至第 4 天：每天安排三个 60 到 90 分钟的主题块，每块只处理一个明确目标，例如"弄懂假设检验的适用条件"，块间休息 15 分钟。每天最后一个主题块用于主动回忆当天内容。
第 5 至第 6 天：按考试时间模拟限时练习，重点分析错题原因：是概念不清、审题失误还是计算粗心。
第 7 天：只做轻量回顾，翻看抽认卡与错题清单，保证睡眠，不再开新难题。

三、每天的时间配比
建议把每天可用学习时间分成三段：约 40% 用于理解与整理，约 40% 用于练习与自测，约 20% 用于纠错与回顾。若某门课完全陌生，可临时把理解比例提高到一半，但要尽快过渡到自测，否则容易停在被动阅读。

四、1-3-7 复习节奏
新学的内容分别在当天、第 3 天与第 7 天做一次短时主动回忆，每次 10 到 15 分钟即可。复习时先合上材料回忆，再对照清单补漏；已经能稳定回忆的内容减少投入，反复卡壳的内容回到原始资料重新理解。

五、缓冲与状态管理
每天留出 30 分钟缓冲，用来处理计划外任务或补齐未完成的小目标。连续学习超过 90 分钟应离开座位活动，晚饭后安排一次散步。不要把计划排满到分钟，留出弹性反而更容易坚持。期末周的目标不是把所有内容都看一遍，而是在有限时间内把高价值内容练到能独立提取。

六、可直接复制的清单
- 我今天的三个主题块分别是什么？
- 每块结束时，我能否合上材料说出三个要点？
- 今天的错题属于哪类原因？明天如何针对性改进？`;

/**
 * 生成 3 页 ASCII 演示幻灯片 PDF（标准 Helvetica 字体不支持中文）。
 */
export async function buildDemoPdf(): Promise<Buffer> {
  const doc = await PDFDocument.create();
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const ink = rgb(0.18, 0.16, 0.14);
  const accent = rgb(0.55, 0.42, 0.29);

  const slides: Array<{ title: string; lines: string[] }> = [
    {
      title: "Memory & Forgetting - PSYC101",
      lines: [
        "Chapter 3: Memory and Forgetting (Demo Slides)",
        "",
        "Three stages of memory",
        "- Encoding: information enters the memory system",
        "- Storage: information is kept over time",
        "- Retrieval: information is brought back when needed",
        "",
        "Sensory memory lasts only a moment.",
        "Attended information moves into short-term memory.",
        "Short-term memory holds about 4 to 7 chunks.",
        "Elaborative processing moves it into long-term memory.",
      ],
    },
    {
      title: "Working Memory & Chunking",
      lines: [
        "Working memory temporarily holds and processes information.",
        "",
        "Novice learners fill working memory with isolated facts.",
        "Chunking groups related items into meaningful units.",
        "- Pair a formula with the conditions where it applies",
        "- Group vocabulary by theme instead of alphabetical order",
        "",
        "Chunking lowers cognitive load and leaves room for thinking.",
        "",
        "Review question:",
        "Why does chunking help when a subject is brand new to you?",
      ],
    },
    {
      title: "The Ebbinghaus Forgetting Curve",
      lines: [
        "Forgetting starts right after learning.",
        "Most loss happens in the first few hours, then it slows down.",
        "",
        "Spaced review beats cramming:",
        "- First review: the same day",
        "- Second review: one or two days later",
        "- Third review: about one week later",
        "- Later reviews: stretch the interval gradually",
        "",
        "Retrieval practice (self-testing) is stronger than rereading.",
        "Close the slides and write down the key points from memory.",
      ],
    },
  ];

  for (const slide of slides) {
    const page = doc.addPage([595, 842]);
    page.drawText(slide.title, {
      x: 56,
      y: 756,
      size: 22,
      font: bold,
      color: accent,
    });
    page.drawLine({
      start: { x: 56, y: 738 },
      end: { x: 539, y: 738 },
      thickness: 1,
      color: accent,
    });
    let y = 700;
    for (const line of slide.lines) {
      if (line) {
        page.drawText(line, { x: 56, y, size: 12, font: regular, color: ink });
      }
      y -= 22;
    }
    page.drawText("Studyroom Demo Document", {
      x: 56,
      y: 40,
      size: 9,
      font: regular,
      color: rgb(0.55, 0.52, 0.48),
    });
  }

  return Buffer.from(await doc.save());
}

async function buildDemoResources(): Promise<
  Array<{
    definition: DemoResourceDefinition;
    buffer: Buffer;
    fileSize: number;
  }>
> {
  const pdfBuffer = await buildDemoPdf();
  const howToLearnBuffer = Buffer.from(HOW_TO_LEARN_TEXT, "utf8");
  const examWeekBuffer = Buffer.from(EXAM_WEEK_TEXT, "utf8");

  const [howToLearnConverted, examWeekConverted] = await Promise.all([
    convertTextDocument("MARKDOWN", howToLearnBuffer),
    convertTextDocument("MARKDOWN", examWeekBuffer),
  ]);

  const definitions: DemoResourceDefinition[] = [
    {
      id: DEMO_RESOURCE_IDS.psychMemory,
      title: "心理学导论·第 3 章 记忆与遗忘 课件精要",
      description:
        "本章围绕记忆的三个阶段与艾宾浩斯遗忘曲线展开，重点讲解间隔重复与提取练习为何比反复阅读更有效。",
      category: "COURSE_MATERIAL",
      format: "PDF",
      materialType: "COURSEWARE",
      answerStatus: "NOT_APPLICABLE",
      subjectId: DEMO_SUBJECT_IDS.psych,
      courseId: DEMO_COURSE_IDS.psych,
      tags: ["记忆", "遗忘曲线", "复习策略"],
      semester: "2026 秋季",
      fileName: "psych-ch03-memory.pdf",
      mimeType: "application/pdf",
      extractedText: PSYCH_MEMORY_TEXT,
      pageCount: 3,
    },
    {
      id: DEMO_RESOURCE_IDS.howToLearn,
      title: "《如何高效学习》第 4 章 费曼技巧与主动回忆",
      description:
        "费曼技巧的四步流程与主动回忆的实证依据，附一份可以直接照做的自学清单。",
      category: "BOOK_ARTICLE",
      format: "MARKDOWN",
      materialType: "OTHER",
      answerStatus: "NOT_APPLICABLE",
      subjectId: DEMO_SUBJECT_IDS.psych,
      courseId: DEMO_COURSE_IDS.psych,
      tags: ["费曼技巧", "主动回忆", "学习方法"],
      semester: "2026 秋季",
      fileName: "how-to-learn-ch04.md",
      mimeType: "text/markdown; charset=utf-8",
      extractedText: HOW_TO_LEARN_TEXT,
      pageCount: howToLearnConverted.pageCount,
    },
    {
      id: DEMO_RESOURCE_IDS.examWeek,
      title: "跨专业期末周复习计划模板与时间分配方法",
      description:
        "适合同时准备多门跨专业课程的期末周模板：按优先级分配时间，搭配 1-3-7 复习节奏与自测缓冲日。",
      category: "GENERAL",
      format: "MARKDOWN",
      materialType: "OTHER",
      answerStatus: "NOT_APPLICABLE",
      subjectId: null,
      courseId: null,
      tags: ["期末周", "时间管理", "跨专业"],
      semester: "2026 秋季",
      fileName: "exam-week-template.md",
      mimeType: "text/markdown; charset=utf-8",
      extractedText: EXAM_WEEK_TEXT,
      pageCount: examWeekConverted.pageCount,
    },
  ];

  const buffers: Record<string, Buffer> = {
    [DEMO_RESOURCE_IDS.psychMemory]: pdfBuffer,
    [DEMO_RESOURCE_IDS.howToLearn]: howToLearnBuffer,
    [DEMO_RESOURCE_IDS.examWeek]: examWeekBuffer,
  };

  return definitions.map((definition) => {
    const buffer = buffers[definition.id];
    return { definition, buffer, fileSize: buffer.length };
  });
}

export const DEMO_ANNOUNCEMENTS = [
  {
    id: "seed-announcement-community-checkin",
    title: "互助社区与每日打卡上线",
    content:
      "现在可以在互助社区发起学习话题或求资料帖，回复时直接推荐资料并 @ 同学；每天到打卡页记录学习心得与图片，还可以选择仅自己可见。",
    type: "FEATURE" as const,
  },
  {
    id: "seed-announcement-ai-notebook",
    title: "AI 资料问答与 Notebook Studio 已开放",
    content:
      "在阅读器右侧可以基于当前资料提问并查看引用片段；在学习工作台可一键生成抽认卡、随堂测验、思维导图与时间线。",
    type: "NOTICE" as const,
  },
];

export async function seedDemoAnnouncements(): Promise<void> {
  for (const announcement of DEMO_ANNOUNCEMENTS) {
    await prisma.announcement.upsert({
      where: { id: announcement.id },
      create: {
        id: announcement.id,
        title: announcement.title,
        content: announcement.content,
        type: announcement.type,
        active: true,
      },
      update: {
        title: announcement.title,
        content: announcement.content,
        type: announcement.type,
        active: true,
      },
    });
  }
}

export type DemoResetResult = {
  userId: string;
  courseCount: number;
  resourceCount: number;
};

const BASELINE_SUBJECT_IDS = DEMO_SUBJECTS.map((subject) => subject.id);
const BASELINE_COURSE_IDS = DEMO_COURSES.map((course) => course.id);
const BASELINE_RESOURCE_IDS = [
  DEMO_RESOURCE_IDS.psychMemory,
  DEMO_RESOURCE_IDS.howToLearn,
  DEMO_RESOURCE_IDS.examWeek,
];

/**
 * 重置演示账号：清空演示账号的全部学习数据并恢复为初始的 2 个科目、
 * 2 门课程与 3 份带真实文件的资料。只操作 username 为 demo 的账号；
 * 基线资料行保留不删，以保护其他用户的收藏、关注与阅读进度。
 */
export async function resetDemoData(): Promise<DemoResetResult> {
  const passwordHash = hashSync(DEMO_CREDENTIALS.password, 10);
  const builtResources = await buildDemoResources();

  await ensureStorageRoot();
  const stageDir = stageDirFor(randomUUID());

  // 先把新的基线文件写入暂存目录，事务失败时旧文件不受影响
  try {
    for (const { definition, buffer } of builtResources) {
      await writeStagedFile(
        stageDir,
        `${definition.id}/${definition.fileName}`,
        buffer,
      );
    }
  } catch (error) {
    await fs.rm(stageDir, { recursive: true, force: true }).catch(() => undefined);
    throw error;
  }

  let removedResourceIds: string[] = [];
  let result: DemoResetResult;

  try {
    result = await prisma.$transaction(async (tx) => {
      const existing = await tx.user.findUnique({
        where: { username: DEMO_USER_PROFILE.username },
      });

      let userId: string;

      if (existing) {
        userId = existing.id;

        const nonBaselineResources = await tx.resource.findMany({
          where: {
            userId,
            id: { notIn: BASELINE_RESOURCE_IDS },
          },
          select: { id: true },
        });
        removedResourceIds = nonBaselineResources.map((item) => item.id);

        await tx.notification.deleteMany({
          where: { OR: [{ userId }, { actorId: userId }] },
        });
        await tx.comment.deleteMany({ where: { userId } });
        await tx.topic.deleteMany({ where: { userId } });
        await tx.studioArtifact.deleteMany({ where: { userId } });
        await tx.readingProgress.deleteMany({ where: { userId } });
        await tx.checkIn.deleteMany({ where: { userId } });
        await tx.favorite.deleteMany({ where: { userId } });
        await tx.subjectFollow.deleteMany({ where: { userId } });
        await tx.courseFollow.deleteMany({ where: { userId } });

        await tx.resource.deleteMany({
          where: { userId, id: { notIn: BASELINE_RESOURCE_IDS } },
        });
        await tx.course.deleteMany({
          where: { userId, id: { notIn: BASELINE_COURSE_IDS } },
        });
        await tx.subject.deleteMany({
          where: {
            createdById: userId,
            id: { notIn: BASELINE_SUBJECT_IDS },
            courses: { none: {} },
            resources: { none: {} },
          },
        });

        await tx.user.update({
          where: { id: userId },
          data: {
            passwordHash,
            displayName: DEMO_USER_PROFILE.displayName,
            bio: DEMO_USER_PROFILE.bio,
            role: DEMO_USER_PROFILE.role,
            avatarUrl: null,
          },
        });
      } else {
        const created = await tx.user.create({
          data: {
            username: DEMO_USER_PROFILE.username,
            passwordHash,
            displayName: DEMO_USER_PROFILE.displayName,
            bio: DEMO_USER_PROFILE.bio,
            role: DEMO_USER_PROFILE.role,
          },
        });
        userId = created.id;
      }

      for (const subject of DEMO_SUBJECTS) {
        const data = {
          name: subject.name,
          nameKey: subject.nameKey,
          aliases: JSON.stringify(subject.aliases),
          description: null,
          createdById: userId,
        };
        await tx.subject.upsert({
          where: { id: subject.id },
          create: { id: subject.id, ...data },
          update: data,
        });
      }

      for (const course of DEMO_COURSES) {
        const data = {
          userId,
          subjectId: course.subjectId,
          title: course.title,
          code: course.code,
          description: course.description,
          color: course.color,
          icon: course.icon,
          semester: course.semester,
        };
        await tx.course.upsert({
          where: { id: course.id },
          create: { id: course.id, ...data },
          update: data,
        });
      }

      for (const { definition, fileSize } of builtResources) {
        const data = {
          userId,
          courseId: definition.courseId,
          subjectId: definition.subjectId,
          title: definition.title,
          description: definition.description,
          category: definition.category,
          format: definition.format,
          materialType: definition.materialType,
          answerStatus: definition.answerStatus,
          pageCount: definition.pageCount,
          tags: JSON.stringify(definition.tags),
          semester: definition.semester,
          fileName: definition.fileName,
          fileSize,
          mimeType: definition.mimeType,
          fileUrl: null,
          extractedText: definition.extractedText,
        };

        await tx.resource.upsert({
          where: { id: definition.id },
          create: { id: definition.id, ...data },
          update: data,
        });

        await tx.resourceAsset.deleteMany({
          where: { resourceId: definition.id },
        });
        await tx.resourceAsset.create({
          data: {
            resourceId: definition.id,
            kind: "DOCUMENT",
            fileName: definition.fileName,
            fileSize,
            mimeType: definition.mimeType,
            storagePath: `${definition.id}/${definition.fileName}`,
            sortOrder: 0,
          },
        });
      }

      for (const subject of DEMO_SUBJECTS) {
        await tx.subjectFollow.upsert({
          where: {
            userId_subjectId: { userId, subjectId: subject.id },
          },
          create: { userId, subjectId: subject.id },
          update: {},
        });
      }

      for (const course of DEMO_COURSES) {
        await tx.courseFollow.upsert({
          where: {
            userId_courseId: { userId, courseId: course.id },
          },
          create: { userId, courseId: course.id },
          update: {},
        });
      }

      return {
        userId,
        courseCount: DEMO_COURSES.length,
        resourceCount: builtResources.length,
      };
    });
  } catch (error) {
    await fs.rm(stageDir, { recursive: true, force: true }).catch(() => undefined);
    throw error;
  }

  // 清理演示账号的打卡图片目录
  try {
    await fs.rm(resolveStoredPath(`checkins/${result.userId}`), {
      recursive: true,
      force: true,
    });
  } catch (error) {
    console.error("[demo-data] 清理打卡图片失败：", error);
  }

  // 事务成功后切换文件：先删除旧目录（含非基线资源目录），再把暂存目录就位
  try {
    for (const resourceId of removedResourceIds) {
      await removeResourceDir(resourceId);
    }
    for (const definition of builtResources.map((item) => item.definition)) {
      await removeResourceDir(definition.id);
      const source = path.join(stageDir, definition.id);
      const target = getResourceDir(definition.id);
      await fs.mkdir(path.dirname(target), { recursive: true });
      await fs.rename(source, target);
    }
    await fs.rm(stageDir, { recursive: true, force: true });
  } catch (error) {
    console.error("[demo-data] 切换基线文件失败：", error);
    await fs.rm(stageDir, { recursive: true, force: true }).catch(() => undefined);
  }

  await seedDemoAnnouncements();
  return result;
}

/**
 * 确保演示账号与基线数据存在；若缺失或被删减则自动恢复。
 */
export async function ensureDemoData(): Promise<
  DemoResetResult & { repaired: boolean }
> {
  await seedDemoAnnouncements();
  const existing = await prisma.user.findUnique({
    where: { username: DEMO_USER_PROFILE.username },
    include: {
      _count: { select: { courses: true, resources: true } },
    },
  });

  if (
    existing &&
    existing.role === DEMO_USER_PROFILE.role &&
    existing._count.courses === DEMO_COURSES.length &&
    existing._count.resources === BASELINE_RESOURCE_IDS.length
  ) {
    return {
      userId: existing.id,
      courseCount: existing._count.courses,
      resourceCount: existing._count.resources,
      repaired: false,
    };
  }

  const result = await resetDemoData();
  return { ...result, repaired: true };
}

/**
 * 统计某个用户当前的数据量，用于脚本输出与验收。
 */
export async function countUserData(userId: string) {
  const [courseCount, resourceCount] = await Promise.all([
    prisma.course.count({ where: { userId } }),
    prisma.resource.count({ where: { userId } }),
  ]);
  return { courseCount, resourceCount };
}
