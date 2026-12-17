import { z } from "zod";

export type AuthActionState = {
  error?: string;
};

export type DemoResetState = {
  error?: string;
  success?: string;
};

export const RESERVED_USERNAMES = ["demo"] as const;

export function normalizeUsername(value: string) {
  return value.trim().toLowerCase();
}

const usernameSchema = z
  .string()
  .min(3, "用户名需为 3–20 位字母、数字或下划线")
  .max(20, "用户名需为 3–20 位字母、数字或下划线")
  .regex(/^[a-z0-9_]+$/, "用户名需为 3–20 位字母、数字或下划线")
  .refine(
    (value) => !RESERVED_USERNAMES.includes(value as (typeof RESERVED_USERNAMES)[number]),
    "该用户名已被保留，请换一个",
  );

export const registerSchema = z
  .object({
    username: usernameSchema,
    displayName: z
      .string()
      .max(30, "昵称不能超过 30 个字"),
    password: z
      .string()
      .min(6, "密码至少需要 6 位")
      .max(72, "密码不能超过 72 位"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "两次输入的密码不一致",
    path: ["confirmPassword"],
  });

export const loginSchema = z.object({
  username: z.string().min(1, "请输入用户名"),
  password: z.string().min(1, "请输入密码"),
});
