import type { BaselineResource } from "./baseline-materials";
import {
  getArtifactTitle,
  validateArtifactContent,
  type StudioType,
} from "./ai/schemas";

const DEMO_ARTIFACT_TARGETS: Array<{
  resourceId: string;
  contents: Record<StudioType, unknown>;
}> = [
  {
    resourceId: "bookroom-abbce133-c78f-4b54-87aa-d2c372db0738", // 《1 绪论》
    contents: {
      FLASHCARDS: [
        {
          id: "intro-card-1",
          front: "《现代农业概论》绪论的课程目标聚焦什么？",
          back: "聚焦技术进步对农业产业转型升级的支撑作用，帮助理解农业发展进程、种养加主要模式与关键技术，以及生物技术、信息技术、智能装备的发展现状与前景。",
        },
        {
          id: "intro-card-2",
          front: "课程内容由哪八个专题组成？",
          back: "绪论、现代种植业、现代养殖业、农产品加工与功能农业、基因技术与生物种业、信息技术与智慧农业、生物质与现代农业、绿色与气候韧性农业。",
        },
        {
          id: "intro-card-3",
          front: "课程考核由哪些部分组成，各占多少分？",
          back: "考勤及课堂交流 15 分、平时测验或小论文 35 分、期末考试 50 分，共 100 分。",
        },
        {
          id: "intro-card-4",
          front: "农业大约在什么时候起源？",
          back: "人类在旧石器时代晚期和新石器时代，约公元前 8000 年左右开始驯养繁殖动物和种植谷物，逐步形成农业。",
        },
        {
          id: "intro-card-5",
          front: "绪论提出的三个核心思考问题是什么？",
          back: "农业起源与发展经历了哪些过程；现代农业的基本特征及趋势是什么；当前我国农业发展面临的主要问题是什么。",
        },
        {
          id: "intro-card-6",
          front: "这门课程的学时与学分是多少？",
          back: "32 学时，2 学分。",
        },
      ],
      QUIZ: [
        {
          id: "intro-quiz-1",
          type: "single",
          question: "《现代农业概论》绪论的课程目标最强调以下哪一点？",
          options: [
            "记忆常见作物品种的名称",
            "聚焦技术进步对农业产业转型升级的支撑作用",
            "掌握农业机械的维修方法",
            "研究各地饮食文化差异",
          ],
          answer: "B",
          explanation: "绪论开课目的明确指出，要聚焦技术进步对农业产业转型升级的支撑作用。",
        },
        {
          id: "intro-quiz-2",
          type: "single",
          question: "课程考核中占比最高的是哪一项？",
          options: ["考勤及课堂交流（15 分）", "平时测验或小论文（35 分）", "期末考试（50 分）", "课堂展示（20 分）"],
          answer: "C",
          explanation: "期末考试占 50 分，是课程考核中占比最高的部分。",
        },
        {
          id: "intro-quiz-3",
          type: "single",
          question: "下列哪一项不属于本课程的八个专题？",
          options: ["现代种植业", "现代养殖业", "基因技术与生物种业", "城市轨道交通规划"],
          answer: "D",
          explanation: "课程八个专题围绕现代农业展开，不包括城市轨道交通规划。",
        },
        {
          id: "intro-quiz-4",
          type: "short",
          question: "简述《现代农业概论》的课程内容脉络。",
          answer:
            "绪论、现代种植业、现代养殖业、农产品加工与功能农业、基因技术与生物种业、信息技术与智慧农业、生物质与现代农业、绿色与气候韧性农业。",
          acceptedAnswers: [
            "绪论、现代种植业、现代养殖业、农产品加工与功能农业、基因技术与生物种业、信息技术与智慧农业、生物质与现代农业、绿色与气候韧性农业",
            "绪论 现代种植业 现代养殖业 农产品加工与功能农业 基因技术与生物种业 信息技术与智慧农业 生物质与现代农业 绿色与气候韧性农业",
          ],
          explanation: "课程按八个专题依次展开，覆盖种养加、生物技术、信息技术与绿色农业。",
        },
        {
          id: "intro-quiz-5",
          type: "short",
          question: "现代农业概论课程如何考核？",
          answer: "考勤及课堂交流 15 分、平时测验或小论文 35 分、期末考试 50 分。",
          acceptedAnswers: [
            "考勤及课堂交流15分、平时测验或小论文35分、期末考试50分",
            "考勤及课堂交流 15 分 平时测验或小论文 35 分 期末考试 50 分",
          ],
          explanation: "考核由过程性评价与期末考试共同构成，合计 100 分。",
        },
      ],
      MINDMAP: {
        title: "《1 绪论》知识导图",
        children: [
          {
            label: "课程定位",
            children: [
              { label: "技术进步支撑农业转型升级" },
              { label: "熟悉农业发展进程" },
              { label: "了解种养加模式与关键技术" },
              { label: "宏观认识现代农业" },
            ],
          },
          {
            label: "课程内容",
            children: [
              { label: "绪论" },
              { label: "现代种植业" },
              { label: "现代养殖业" },
              { label: "农产品加工与功能农业" },
              { label: "基因技术与生物种业" },
              { label: "信息技术与智慧农业" },
              { label: "生物质与现代农业" },
              { label: "绿色与气候韧性农业" },
            ],
          },
          {
            label: "课程考核",
            children: [
              { label: "考勤及课堂交流 15 分" },
              { label: "平时测验或小论文 35 分" },
              { label: "期末考试 50 分" },
            ],
          },
          {
            label: "关键问题",
            children: [
              { label: "农业起源与发展过程" },
              { label: "现代农业基本特征与趋势" },
              { label: "我国农业面临的主要问题" },
            ],
          },
        ],
      },
      TIMELINE: [
        {
          time: "第一节",
          title: "农业起源",
          description:
            "约公元前 8000 年左右，人类在旧石器时代晚期和新石器时代开始驯养繁殖动物和种植谷物，农业逐步出现。",
        },
        {
          time: "第一节",
          title: "农业发展进程",
          description:
            "梳理农业起源与发展经历的过程，理解技术进步对农业产业转型升级的支撑作用。",
        },
        {
          time: "课程内容",
          title: "现代种养加与生物技术",
          description:
            "课程依次展开现代种植业、现代养殖业、农产品加工与功能农业、基因技术与生物种业。",
        },
        {
          time: "课程内容",
          title: "信息技术与绿色农业",
          description:
            "继续学习信息技术与智慧农业、生物质与现代农业、绿色与气候韧性农业。",
        },
        {
          time: "课程考核",
          title: "过程与结果并重",
          description:
            "考勤及课堂交流 15 分、平时测验或小论文 35 分、期末考试 50 分，共 32 学时 2 学分。",
        },
      ],
      NOTES: {
        text: [
          "【示范笔记】《1 绪论》学习要点",
          "",
          "1. 课程目标：理解技术进步对农业产业转型升级的支撑作用，熟悉种植业、养殖业、加工业的主要模式与关键技术。",
          "2. 课程脉络：绪论 → 现代种植业 → 现代养殖业 → 农产品加工与功能农业 → 基因技术与生物种业 → 信息技术与智慧农业 → 生物质与现代农业 → 绿色与气候韧性农业。",
          "3. 考核方式：考勤及课堂交流 15%、平时测验或小论文 35%、期末考试 50%（32 学时，2 学分）。",
          "4. 思考问题：农业起源与发展经历了哪些过程？现代农业的基本特征及趋势是什么？当前我国农业发展面临的主要问题是什么？",
          "",
          "复习提示：可结合「抽认卡」记忆课程目标与考核构成，用「随堂测验」检验对课程脉络的掌握。",
        ].join("\n"),
      },
    },
  },
  {
    resourceId: "local-ma-5f1ec42518", // 《数学分析讲义 · ch1-1-集合》
    contents: {
      FLASHCARDS: [
        {
          id: "set-card-1",
          front: "集合与元素的概念是什么？",
          back: "具有某种特定性质的具体的或抽象的对象汇聚成的整体称为集合，这些对象称为该集合的元素。",
        },
        {
          id: "set-card-2",
          front: "集合论的基础由哪位数学家在何时奠定？",
          back: "德国数学家 Cantor（康托尔）在 19 世纪 70 年代奠定了集合论的基础。",
        },
        {
          id: "set-card-3",
          front: "常用数集 $N^{+}$、$\\mathbb{Z}$、$\\mathbb{Q}$、$\\mathbb{R}$ 分别表示什么？",
          back: "分别表示正整数集 $N^{+}$、整数集 $\\mathbb{Z}$、有理数集 $\\mathbb{Q}$ 和实数集 $\\mathbb{R}$。",
        },
        {
          id: "set-card-4",
          front: "元素与集合的属于关系怎么记？",
          back: "$x$ 是 $S$ 的元素时记作 $x \\in S$；$x$ 不是 $S$ 的元素时记作 $x \\notin S$。",
        },
        {
          id: "set-card-5",
          front: "集合的枚举法和描述法各是什么？",
          back: "枚举法把元素逐一列出，如 $\\{\\text{红},\\ \\text{绿},\\ \\text{蓝}\\}$；描述法写成 $\\{x \\mid x\\text{ 具有性质 }P\\}$，用元素满足的性质刻画集合。",
        },
        {
          id: "set-card-6",
          front: "本节包含哪几部分内容，重点是什么？",
          back: "包括集合及其运算、有限集与无限集、Descartes 乘积集合、小结；重点是常见集合的表示与性质。",
        },
      ],
      QUIZ: [
        {
          id: "set-quiz-1",
          type: "single",
          question: "集合论的基础是由谁在什么时期奠定的？",
          options: [
            "Newton，17 世纪",
            "Cantor，19 世纪 70 年代",
            "Euler，18 世纪",
            "Gauss，19 世纪初",
          ],
          answer: "B",
          explanation: "讲义指出，集合论的基础由德国数学家 Cantor 在 19 世纪 70 年代奠定。",
        },
        {
          id: "set-quiz-2",
          type: "single",
          question: "下列符号中，表示正整数集的是哪一个？",
          options: ["$N^{+}$", "$\\mathbb{Z}$", "$\\mathbb{Q}$", "$\\mathbb{R}$"],
          answer: "A",
          explanation:
            "常用数集中，$N^{+}$ 表示正整数集，$\\mathbb{Z}$ 表示整数集，$\\mathbb{Q}$ 表示有理数集，$\\mathbb{R}$ 表示实数集。",
        },
        {
          id: "set-quiz-3",
          type: "single",
          question: "若 $x$ 不是集合 $S$ 的元素，应记作什么？",
          options: ["$x \\in S$", "$x \\notin S$", "$x = S$", "$x \\subset S$"],
          answer: "B",
          explanation: "$x$ 是 $S$ 的元素记作 $x \\in S$；$x$ 不是 $S$ 的元素记作 $x \\notin S$。",
        },
        {
          id: "set-quiz-4",
          type: "short",
          question: "简述集合与元素的关系。",
          answer:
            "集合是具有某种特定性质的具体的或抽象的对象汇聚成的整体，这些对象称为集合的元素；x 是 S 的元素记作 x ∈ S，不是 S 的元素记作 x ∉ S。",
          acceptedAnswers: [
            "具有某种特定性质的具体的或抽象的对象汇集成整体称为集合，这些对象称为元素",
            "x 是 S 的元素记作 x∈S，x 不是 S 的元素记作 x∉S",
          ],
          explanation: "集合由元素组成，元素与集合之间用属于关系 $x \\in S$ 或 $x \\notin S$ 描述。",
        },
        {
          id: "set-quiz-5",
          type: "short",
          question: "集合的枚举法与描述法分别是什么？请各举一例。",
          answer:
            "枚举法是把集合中的元素逐一列出，如 {红，绿，蓝}；描述法写成 {x | x 具有性质 P}，通过元素满足的性质来刻画集合。",
          acceptedAnswers: [
            "枚举法逐一列出元素，如{红，绿，蓝}；描述法{x|x具有性质P}",
            "枚举法把元素逐一列出，描述法用元素满足的性质表示集合",
          ],
          explanation: "两种表示法分别侧重直接列举与性质刻画，是常见集合表示与性质的重点内容。",
        },
      ],
      MINDMAP: {
        title: "《数学分析讲义 · ch1-1-集合》知识导图",
        children: [
          {
            label: "集合基础",
            children: [
              { label: "Cantor 奠定集合论基础" },
              { label: "集合与元素" },
              { label: "属于关系 ∈ / ∉" },
            ],
          },
          {
            label: "常用数集",
            children: [
              { label: "正整数集 N+" },
              { label: "整数集 Z" },
              { label: "有理数集 Q" },
              { label: "实数集 R" },
            ],
          },
          {
            label: "表示法",
            children: [
              { label: "枚举法" },
              { label: "描述法 {x | x 具有性质 P}" },
            ],
          },
          {
            label: "本节框架",
            children: [
              { label: "集合及其运算" },
              { label: "有限集与无限集" },
              { label: "Descartes 乘积集合" },
              { label: "小结" },
            ],
          },
        ],
      },
      TIMELINE: [
        {
          time: "19 世纪 70 年代",
          title: "Cantor 奠定集合论基础",
          description: "德国数学家 Cantor 在 19 世纪 70 年代为集合论奠定了基础。",
        },
        {
          time: "概念引入",
          title: "集合与元素",
          description:
            "用大写字母表示集合、小写字母表示元素，并用 ∈ 与 ∉ 描述元素与集合之间的属于关系。",
        },
        {
          time: "表示方法",
          title: "枚举法与描述法",
          description:
            "枚举法逐一列出元素，描述法写成 {x | x 具有性质 P}，用元素满足的性质刻画集合。",
        },
        {
          time: "常用数集",
          title: "N+、Z、Q、R",
          description: "认识正整数集 N+、整数集 Z、有理数集 Q、实数集 R 等常用数集及其记号。",
        },
        {
          time: "本节框架",
          title: "从集合运算到 Descartes 乘积",
          description:
            "第一节依次学习集合及其运算、有限集与无限集、Descartes 乘积集合，并进行小结，重点掌握常见集合的表示与性质。",
        },
      ],
      NOTES: {
        text: [
          "【示范笔记】《数学分析讲义 · ch1-1-集合》学习要点",
          "",
          "1. 集合的概念：由具有某种特定性质的具体的或抽象的对象汇集成的一个整体，这些对象称为集合的元素。",
          "2. 常用数集：正整数集 $N^{+}$、整数集 $\\mathbb{Z}$、有理数集 $\\mathbb{Q}$、实数集 $\\mathbb{R}$。",
          "3. 集合表示法：枚举法（如 $\\{\\text{红},\\ \\text{绿},\\ \\text{蓝}\\}$）与描述法（$\\{x \\mid x\\text{ 具有性质 }P\\}$）。",
          "4. 本节框架：集合及其运算 → 有限集与无限集 → Descartes 乘积集合 → 小结。",
          "",
          "复习提示：先浏览「思维导图」梳理本节知识结构，再用「随堂测验」检查对集合表示法与常用数集的掌握。",
        ].join("\n"),
      },
    },
  },
];

const DEMO_ARTIFACT_TYPES: StudioType[] = [
  "FLASHCARDS",
  "QUIZ",
  "MINDMAP",
  "TIMELINE",
  "NOTES",
];

export const DEMO_PRESET_ARTIFACT_IDS = DEMO_ARTIFACT_TARGETS.flatMap((target) =>
  DEMO_ARTIFACT_TYPES.map(
    (type) => `demo-artifact-${target.resourceId}-${type.toLowerCase()}`,
  ),
);

export type DemoArtifactRow = {
  id: string;
  resourceId: string;
  courseId: string | null;
  type: StudioType;
  title: string;
  content: string;
  progress: string;
};

export function buildDemoArtifactRows(resources: BaselineResource[]): DemoArtifactRow[] {
  const rows: DemoArtifactRow[] = [];

  for (const target of DEMO_ARTIFACT_TARGETS) {
    const resource = resources.find((item) => item.id === target.resourceId);
    if (!resource) continue;

    for (const type of DEMO_ARTIFACT_TYPES) {
      const content = validateArtifactContent(type, target.contents[type]);

      rows.push({
        id: `demo-artifact-${resource.id}-${type.toLowerCase()}`,
        resourceId: resource.id,
        courseId: resource.courseId,
        type,
        title: getArtifactTitle(resource.title, type),
        content: JSON.stringify(content),
        progress: "{}",
      });
    }
  }

  return rows;
}
