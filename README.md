# 书房社区 · Studyroom

> 把不同专业的课，读成自己的书房。

面向大学生的跨专业学习资料与 AI 复习社区：把课程资料、书籍文章与零散笔记收进同一间温暖的书房，串联「找资料 → 阅读与 AI 问答 → Notebook 复习产出 → 同学互助 → 每日打卡」的完整学习闭环，并完成桌面端与移动端双端适配。

![首页预览](docs/screenshots/desktop-home.png)

**技术栈**：Next.js 16（App Router）· React 19 · TypeScript · Tailwind CSS v4 · Prisma + SQLite · pdf.js · Zod · JWT Cookie 登录

---

## 评委快速审查指南（约 3 分钟）

| 步骤 | 看什么 | 位置 |
|---|---|---|
| 1 | 项目定位、界面主视觉与页面截图 | 本页顶部与 [界面预览](#界面预览) |
| 2 | 六大核心功能与完整学习闭环 | [核心功能](#核心功能) |
| 3 | 真实学习资料基线与格式处理 | [真实资料基线](#真实资料基线) |
| 4 | 设计语言、交互动效与双端适配细节 | [设计亮点](#设计亮点) |
| 5 | 技术架构、验证记录与提交脉络 | [技术架构](#技术架构) · [验收记录](#验收记录) |

**本地体验入口**：`http://localhost:3000`（演示账号 `demo / demo1234`，首页/登录页也可点击「一键体验演示账号」）。

**演示视频拍摄脚本**：见 [docs/demo-script.md](docs/demo-script.md)，按脚本录制约 3 分钟即可完整展示作品。

---

## 核心功能

### 1. 资料库与在线阅读器

- 按分类、科目、课程、资料类型、答案状态、学期、格式与关键词组合筛选，支持只看我的收藏。
- 支持 PDF、DOCX、Markdown、HTML、TXT 与图片组在线阅读；PDF 使用 pdf.js 逐页渲染，DOCX 经 mammoth 转 HTML，文本资料统一清洗与分页。
- 自动保存阅读进度，支持恢复上次阅读位置、收藏与下载原文件。
- 预置 28 份真实学习资料，覆盖课程课件、课程总结、真题、物理实验资料、期中测试与长篇小说。

![资料库](docs/screenshots/desktop-library.png)

### 2. AI 资料问答侧栏

- 桌面端固定在阅读器右侧，移动端为右下角「资料问答」悬浮按钮 + 底部抽屉。
- 基于当前资料正文回答并标注引用片段；未配置 AI Key 时自动使用本地离线检索回答，保证任何环境都能体验。
- 为资料动态生成推荐问题，扫描版 PDF 明确提示暂无可用正文。

![阅读器与 AI 侧栏](docs/screenshots/desktop-reader-ai.png)

### 3. Notebook Studio 学习工作台

- 基于已提取正文一键生成抽认卡、随堂测验、思维导图与时间线，并持久化保存生成结果。
- 右侧学习笔记实时自动保存，支持按资料切换与复习进度管理。

![Notebook Studio](docs/screenshots/desktop-notebook.png)

### 4. 互助社区与求资料闭环

- 支持独立学习话题与「求资料」求助帖；支持两层回复、回复时直接附带推荐资料、@ 提及通知与「标记问题已解决」。
- 首页与通知中心联动展示新公告、回复与提及通知。

![互助社区](docs/screenshots/desktop-community.png)

![帖子详情](docs/screenshots/desktop-topic.png)

### 5. 每日打卡与个人中心

- 按北京时间每日打卡，支持上传打卡图片、撰写学习心得，并可设为仅自己可见。
- 每日学习赠语展示；个人中心汇总我的收藏、阅读进度、打卡记录与六个学习入口。

![每日打卡](docs/screenshots/desktop-checkin.png)

![个人中心](docs/screenshots/desktop-profile.png)

### 6. 全站体验细节

- 统一纸张暖白、墨色文字、咖啡棕强调色的视觉体系，衬线标题 + 无衬线正文。
- 全站加载骨架屏与空状态提示，错误提示友好，交互反馈明确。
- 演示账号一键重置，恢复初始真实资料基线且保护普通用户数据。

---

## 界面预览

| 桌面端 · 资料库 | 桌面端 · 阅读 + AI 问答 |
|---|---|
| ![桌面端资料库](docs/screenshots/desktop-library.png) | ![桌面端阅读器](docs/screenshots/desktop-reader-ai.png) |

| 移动端 · 首页 | 移动端 · 资料库 | 移动端 · 阅读器 |
|---|---|---|
| ![移动端首页](docs/screenshots/mobile-home.png) | ![移动端资料库](docs/screenshots/mobile-library.png) | ![移动端阅读器](docs/screenshots/mobile-reader.png) |

移动端专属底部导航（资料库 / 学习台 / 社区 / 打卡 / 我的）、阅读器左右滑动翻页与更大触控区域均在 390×844 视口实测通过；桌面端在 1440×900 视口验收通过。

---

## 真实资料基线

预导入来自本地 Bookroom 书房项目的 **28 份已发布真实学习资料**，删除原有编造的示例课程与资料，并保留真实文件与可检索正文：

- **4 个科目**：农学与生命、物理与实验、数学与统计、语言与人文
- **5 门课程**：现代农业概论、大学物理实验、高等数学、概率论与数理统计、大学英语
- **资料构成**：
  - 现代农业概论 11 份：8 份课程课件 PDF、课程总结 PDF、真题 DOCX（含答案）、2025 秋考题回忆版 DOCX
  - 大学物理实验 15 份：按实验主题整理的 PDF（扫描版，无文本层但仍可在线阅读）
  - 综合资料 2 份：期中测试 PPTX（已转换为 PDF 在线阅读）、长篇小说《青春之歌》EPUB（已转换为分页 HTML 在线阅读）
- 12 份资料已预提取正文，可直接用于 AI 问答与 Notebook Studio 生成。
- 预置资料受删除保护，演示重置仅清理用户新增数据并保留基线文件。

> 说明：106MB 真实资料原文件保存在本地 `storage/uploads/`（按项目规则不提交 Git）；仓库内的 `src/lib/baseline-materials.ts` 保存了完整元数据与预提取正文清单。

---

## 设计亮点

- **温暖的纸张质感**：以纸张暖白为底、墨色为正文、咖啡棕为主强调，辅以鼠尾草绿与低饱和金色区分状态；标题使用衬线字体，营造安静、专注的书房氛围。
- **信息层级清晰**：卡片化资料与课程、圆角与细描边降低视觉噪音；标签、徽章与时间信息统一排版。
- **双端一致而有差异的体验**：
  - 桌面端：顶部完整导航、阅读器 + AI 双栏工作区、Notebook 三栏工作台。
  - 移动端：顶部精简栏 + 底部固定五入口导航；阅读页隐藏底部导航避免与 AI 悬浮按钮冲突；阅读器支持左右滑动翻页。
- **完整状态设计**：加载骨架屏、空状态引导、保存进度提示、表单校验与错误反馈覆盖主要页面。
- **可访问性细节**：关键按钮具备 aria-label / aria-current，触控目标不小于 40px，移动端不会出现横向溢出。

---

## 技术架构

```
src/
├── app/
│   ├── (app)/                  # 登录后的书房主界面
│   │   ├── library/            # 资料库、课程中心、上传、资料阅读页
│   │   ├── notebook/           # Notebook Studio 学习工作台
│   │   ├── community/          # 互助社区与帖子详情
│   │   ├── checkin/            # 每日打卡
│   │   ├── profile/            # 个人中心
│   │   └── notifications/      # 通知中心
│   ├── api/                    # 资料、AI 问答、学习台、社区、打卡等 REST API
│   └── (auth)/                 # 登录 / 注册
├── components/                 # 阅读器、资料库、社区、打卡、学习台、布局组件
├── lib/
│   ├── ai/                     # AI 提供商配置、资料问答、离线生成
│   ├── baseline-materials.ts   # 28 份真实资料基线清单（元数据 + 正文）
│   ├── demo-data.ts            # 演示账号初始化、重置与基线文件保护
│   ├── reader/                 # PDF / DOCX / HTML / Markdown 解析与分页
│   ├── storage.ts              # 本地文件存储路径与安全校验
│   └── community/ · checkin/   # 社区与打卡领域逻辑
└── prisma/                     # SQLite 数据模型、迁移与种子脚本
```

- **认证**：`studyroom_session` JWT HttpOnly Cookie（jose HS256），API 统一登录校验与结构化错误。
- **数据**：Prisma 7 + SQLite，覆盖用户、科目、课程、资料、资产、收藏、进度、学习产物、话题、回复、通知、公告、打卡等模型。
- **AI**：OpenAI 兼容接口（可配 base URL/model），未配置时自动回退本地离线问答与离线生成，确保演示稳定。
- **文件**：`storage/uploads/<resourceId>/<fileName>` 统一存储，文件名净化与路径穿越防护；PDF worker 本地托管。

---

## 本地运行

环境要求：Node.js 20+。

```bash
npm install
cp .env.example .env    # 设置 SESSION_SECRET（至少 32 字节）
npm run db:deploy       # 应用 SQLite 迁移
npm run db:seed         # 初始化演示账号、真实资料元数据与公告
npm run dev             # 开发模式；或 npm run build && npm run start
```

- 访问 `http://localhost:3000`，演示账号 `demo`，密码 `demo1234`。
- 运行 `npm run db:seed` 需要 `storage/uploads/` 中已存在预导入的 28 份真实资料文件。
- 其他常用命令：`npm run lint`、`npm run typecheck`、`npm run build`、`npm run demo:reset`。

---

## 验收记录

| 项目 | 结果 |
|---|---|
| ESLint | 通过，无 warning/error |
| TypeScript 类型检查 | 通过 |
| 生产构建 `next build` | 通过，26 个页面与 28 个 API 路由成功构建 |
| 桌面端 1440×900 巡检 | 14 个主要页面无控制台错误、无失败请求 |
| 移动端 390×844 巡检 | 14 个主要页面无横向溢出、无控制台错误，底部导航与滑动翻页通过 |
| 核心接口冒烟 | 收藏、阅读进度、AI 问答（含引用）、Notebook 生成、上传并删除、社区发帖/回复、通知链路通过 |
| 预置资料保护 | 删除预置资料返回 403；重置后恢复 5 门课程 / 28 份资料并保留文件 |
| 资料读取 | 大 PDF（24MB/194 页）、扫描版物理 PDF、DOCX、HTML 转换版 EPUB、PPTX 转换版 PDF 均阅读正常 |

### 提交脉络

项目按批次推进并打有标签 `batch-0` ～ `batch-21`，最新提交包含真实资料预导入、演示基线替换与双端适配：

- `batch-20`：导入 Bookroom 28 份真实学习资料基线、删除编造资料、预置资料删除保护
- `batch-21`：移动端底部导航与阅读器触控滑动翻页

---

## 部署说明

本项目依赖 SQLite 与本地文件存储，适合带持久化磁盘的 Node.js 环境（如 VPS / 容器挂载卷）。如需部署到无状态托管平台，需要将数据库迁移到外部数据库、文件存储迁移到对象存储，并注入 `SESSION_SECRET` 等环境变量。详细环境变量见 [.env.example](.env.example)。
