import { promises as fs } from "node:fs";
import { hashSync } from "bcryptjs";
import { resolveStoredPath, removeResourceDir } from "./storage";
import { prisma } from "./prisma";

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

/**
 * 重置演示账号：清空演示账号的全部学习数据并恢复为干净的空白书房。
 * 仓库不预置任何学习资料，用户可自行上传自己的资料。
 * 只操作 username 为 demo 的账号，不影响普通用户的数据。
 */
export async function resetDemoData(): Promise<DemoResetResult> {
  const passwordHash = hashSync(DEMO_CREDENTIALS.password, 10);
  let removedResourceIds: string[] = [];

  const result = await prisma.$transaction(async (tx) => {
    const existing = await tx.user.findUnique({
      where: { username: DEMO_USER_PROFILE.username },
    });

    let userId: string;

    if (existing) {
      userId = existing.id;

      const ownedResources = await tx.resource.findMany({
        where: { userId },
        select: { id: true },
      });
      removedResourceIds = ownedResources.map((item) => item.id);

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

      await tx.resource.deleteMany({ where: { userId } });
      await tx.course.deleteMany({ where: { userId } });
      await tx.subject.deleteMany({
        where: {
          createdById: userId,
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

    return {
      userId,
      courseCount: 0,
      resourceCount: 0,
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

  // 清理演示账号上传的资料目录
  for (const resourceId of removedResourceIds) {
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
 * 确保演示账号存在；不存在时自动初始化一个干净的空白书房。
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

  if (existing && existing.role === DEMO_USER_PROFILE.role) {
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
