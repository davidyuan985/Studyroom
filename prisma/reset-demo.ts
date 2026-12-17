import "dotenv/config";
import {
  DEMO_CREDENTIALS,
  DEMO_USER_PROFILE,
  countUserData,
  resetDemoData,
} from "../src/lib/demo-data";
import { prisma } from "../src/lib/prisma";

async function main() {
  const existing = await prisma.user.findUnique({
    where: { username: DEMO_USER_PROFILE.username },
  });

  if (existing) {
    const before = await countUserData(existing.id);
    console.log(
      `[demo:reset] 重置前：课程 ${before.courseCount}，资料 ${before.resourceCount}`,
    );
  } else {
    console.log("[demo:reset] 演示账号尚未创建，将直接初始化");
  }

  const result = await resetDemoData();
  const after = await countUserData(result.userId);

  console.log(
    `[demo:reset] 重置完成：课程 ${after.courseCount}，资料 ${after.resourceCount}（账号 ${DEMO_CREDENTIALS.username}）`,
  );
}

main()
  .catch((error) => {
    console.error("[demo:reset] 失败：", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
