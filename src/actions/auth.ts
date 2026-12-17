"use server";

import { redirect } from "next/navigation";
import {
  createSession,
  destroySession,
  hashPassword,
  verifyPassword,
} from "@/lib/auth";
import {
  DEMO_CREDENTIALS,
  DEMO_USER_PROFILE,
  ensureDemoData,
} from "@/lib/demo-data";
import { prisma } from "@/lib/prisma";
import {
  loginSchema,
  normalizeUsername,
  registerSchema,
  type AuthActionState,
} from "@/lib/validation";

export async function registerAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = registerSchema.safeParse({
    username: normalizeUsername(String(formData.get("username") ?? "")),
    displayName: String(formData.get("displayName") ?? "").trim(),
    password: String(formData.get("password") ?? ""),
    confirmPassword: String(formData.get("confirmPassword") ?? ""),
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "请检查输入内容",
    };
  }

  const { username, displayName, password } = parsed.data;
  let failure: AuthActionState | null = null;

  try {
    const existing = await prisma.user.findUnique({ where: { username } });
    if (existing) {
      failure = { error: "该用户名已被注册" };
    } else {
      const user = await prisma.user.create({
        data: {
          username,
          passwordHash: await hashPassword(password),
          displayName: displayName || username,
          role: "USER",
        },
      });
      await createSession(user);
    }
  } catch (error) {
    console.error("[auth] 注册失败：", error);
    failure = { error: "注册失败，请稍后再试" };
  }

  if (failure) return failure;
  redirect("/");
}

export async function loginAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = loginSchema.safeParse({
    username: normalizeUsername(String(formData.get("username") ?? "")),
    password: String(formData.get("password") ?? ""),
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "请检查输入内容",
    };
  }

  const { username, password } = parsed.data;
  let failure: AuthActionState | null = null;

  try {
    const user = await prisma.user.findUnique({ where: { username } });
    const passwordOk = user
      ? await verifyPassword(password, user.passwordHash)
      : false;

    if (!user || !passwordOk) {
      failure = { error: "用户名或密码不正确" };
    } else {
      await createSession(user);
    }
  } catch (error) {
    console.error("[auth] 登录失败：", error);
    failure = { error: "登录失败，请稍后再试" };
  }

  if (failure) return failure;
  redirect("/");
}

export async function demoLoginAction(
  _prevState: AuthActionState,
  _formData: FormData,
): Promise<AuthActionState> {
  try {
    const demo = await ensureDemoData();
    await createSession({
      id: demo.userId,
      username: DEMO_USER_PROFILE.username,
      role: DEMO_USER_PROFILE.role,
    });
  } catch (error) {
    console.error("[auth] 演示账号登录失败：", error);
    return {
      error: `一键体验暂时不可用（演示账号 ${DEMO_CREDENTIALS.username}），请稍后再试`,
    };
  }

  redirect("/");
}

export async function logoutAction() {
  await destroySession();
  redirect("/");
}
