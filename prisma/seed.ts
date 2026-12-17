import "dotenv/config";
import {
  DEMO_CREDENTIALS,
  countUserData,
  resetDemoData,
} from "../src/lib/demo-data";
import { prisma } from "../src/lib/prisma";

async function main() {
  const result = await resetDemoData();
  const counts = await countUserData(result.userId);

  console.log("[seed] 演示账号已初始化：");
  console.log(`  用户名：${DEMO_CREDENTIALS.username}`);
  console.log(`  密码：${DEMO_CREDENTIALS.password}`);
  console.log(`  课程数：${counts.courseCount}`);
  console.log(`  资料数：${counts.resourceCount}`);
}

main()
  .catch((error) => {
    console.error("[seed] 失败：", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
