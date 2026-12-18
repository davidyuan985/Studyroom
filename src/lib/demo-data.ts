import { promises as fs } from "node:fs";
import { hashSync } from "bcryptjs";
import {
  resolveStoredPath,
  removeResourceDir,
  storedFileExists,
} from "./storage";
import { prisma } from "./prisma";
import {
  BASELINE_COURSES,
  BASELINE_RESOURCES,
  BASELINE_SUBJECTS,
  isBaselineResourceId,
} from "./baseline-materials";
import {
  LOCAL_COURSES,
  LOCAL_RESOURCES,
  LOCAL_SUBJECTS,
  isLocalResourceId,
} from "./local-materials";
import { buildDemoArtifactRows, DEMO_PRESET_ARTIFACT_IDS } from "./demo-artifacts";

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

export const DEMO_SUBJECTS = [...BASELINE_SUBJECTS, ...LOCAL_SUBJECTS];
export const DEMO_COURSES = [...BASELINE_COURSES, ...LOCAL_COURSES];
export const DEMO_RESOURCES = [...BASELINE_RESOURCES, ...LOCAL_RESOURCES];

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
const BASELINE_RESOURCE_IDS = DEMO_RESOURCES.map((resource) => resource.id);

async function assertBaselineFilesExist(): Promise<void> {
  const missing: string[] = [];
  for (const resource of DEMO_RESOURCES) {
    const storagePath = `${resource.id}/${resource.fileName}`;
    if (!(await storedFileExists(storagePath))) {
      missing.push(resource.fileName);
    }
  }
  if (missing.length > 0) {
    throw new Error(
      `缺少 ${missing.length} 份预置学习资料文件（${missing.slice(0, 3).join("、")}${
        missing.length > 3 ? " 等" : ""
      }），请确认 storage/uploads 下的预导入资料完整后再重置演示数据。`,
    );
  }
}

function baselineCreatedAt(index: number): Date {
  // 让资料库列表按预导入顺序（最新在前）稳定展示
  return new Date(
    Date.UTC(2026, 8, 1, 8, 0, 0) +
      (DEMO_RESOURCES.length - index) * 60_000,
  );
}

/**
 * 重置演示账号：清空演示账号的全部学习数据并恢复为初始的 4 个科目、
 * 7 门课程与 107 份预置大学跨专业真实学习资料，同时重新预置 2 份代表性资料的
 * Notebook 学习产物（抽认卡、随堂测验、思维导图、时间线与示范笔记）。
 * 只操作 username 为 demo 的账号；基线资料行与文件保留不删，以保护其他用户的收藏、关注与阅读进度。
 */
export async function resetDemoData(): Promise<DemoResetResult> {
  await assertBaselineFilesExist();
  const passwordHash = hashSync(DEMO_CREDENTIALS.password, 10);
  let removedResourceIds: string[] = [];

  const result = await prisma.$transaction(async (tx) => {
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
        description: subject.description,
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

    for (let index = 0; index < DEMO_RESOURCES.length; index++) {
      const definition = DEMO_RESOURCES[index];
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
        fileSize: definition.fileSize,
        mimeType: definition.mimeType,
        fileUrl: null,
        extractedText: definition.extractedText,
      };

      await tx.resource.upsert({
        where: { id: definition.id },
        create: {
          id: definition.id,
          ...data,
          createdAt: baselineCreatedAt(index),
        },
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
          fileSize: definition.fileSize,
          mimeType: definition.mimeType,
          storagePath: `${definition.id}/${definition.fileName}`,
          sortOrder: 0,
        },
      });
    }

    for (const artifact of buildDemoArtifactRows(DEMO_RESOURCES)) {
      await tx.studioArtifact.upsert({
        where: { id: artifact.id },
        create: {
          id: artifact.id,
          userId,
          resourceId: artifact.resourceId,
          courseId: artifact.courseId,
          type: artifact.type,
          title: artifact.title,
          content: artifact.content,
          progress: artifact.progress,
        },
        update: {
          userId,
          resourceId: artifact.resourceId,
          courseId: artifact.courseId,
          type: artifact.type,
          title: artifact.title,
          content: artifact.content,
          progress: artifact.progress,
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
      resourceCount: DEMO_RESOURCES.length,
    };
  });

  // 清理演示账号的打卡图片目录
  try {
    await fs.rm(resolveStoredPath(`checkins/${result.userId}`), {
      recursive: true,
      force: true,
    });
  } catch (error) {
    console.error("[demo-data] 清理打卡图片失败：", error);
  }

  // 仅清理演示账号新增的非基线资源目录；预导出的基线资料文件保留不删
  for (const resourceId of removedResourceIds) {
    if (isBaselineResourceId(resourceId) || isLocalResourceId(resourceId)) continue;
    try {
      await removeResourceDir(resourceId);
    } catch (error) {
      console.error(`[demo-data] 清理旧资源目录失败：${resourceId}`, error);
    }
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

  const presetArtifactCount = existing
    ? await prisma.studioArtifact.count({
        where: {
          userId: existing.id,
          id: { in: DEMO_PRESET_ARTIFACT_IDS },
        },
      })
    : 0;

  if (
    existing &&
    existing.role === DEMO_USER_PROFILE.role &&
    existing._count.courses === DEMO_COURSES.length &&
    existing._count.resources === BASELINE_RESOURCE_IDS.length &&
    presetArtifactCount === DEMO_PRESET_ARTIFACT_IDS.length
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
