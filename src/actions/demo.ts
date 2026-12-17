"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { resetDemoData } from "@/lib/demo-data";
import type { DemoResetState } from "@/lib/validation";

export async function resetDemoAction(
  _prevState: DemoResetState,
  _formData: FormData,
): Promise<DemoResetState> {
  const user = await getCurrentUser();
  if (!user || user.role !== "DEMO") {
    return { error: "仅演示账号可重置演示数据" };
  }

  try {
    const result = await resetDemoData();
    revalidatePath("/", "layout");
    return {
      success: `演示数据已恢复为 ${result.courseCount} 门课程与 ${result.resourceCount} 份资料`,
    };
  } catch (error) {
    console.error("[demo] 重置失败：", error);
    return { error: "重置失败，请稍后再试" };
  }
}
