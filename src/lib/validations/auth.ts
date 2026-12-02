import { z } from "zod";

export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(64, "Password must be less than 64 characters")
  .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
  .regex(/[a-z]/, "Password must contain at least one lowercase letter")
  .regex(/[0-9]/, "Password must contain at least one number");

export const forgotPasswordSchema = z.object({
  email: z.string().trim().pipe(z.email("Invalid email format")),
});

const registerFields = z.object({
  name: z
    .string()
    .trim()
    .min(3, "Username must be at least 3 characters")
    .max(30, "Username must be at most 30 characters")
    .regex(/^[a-zA-Z0-9_]+$/, "Username can only contain letters, numbers, and underscores"),
  email: z.string().trim().pipe(z.email("Invalid email format")),
  password: passwordSchema,
});

export const registerBaseSchema = registerFields;

export const registerSchema = registerFields.extend({ confirmPassword: z.string() }).refine((d) => d.password === d.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

export const loginSchema = z.object({
  email: z.string().trim().pipe(z.email("Invalid email format")),
  password: z.string().min(1, "Password is required"),
});

export const resetPasswordSchema = z
  .object({
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const resetPasswordSearchParamsSchema = z.object({
  token: z.string().trim().min(1).optional().catch(undefined),
  error: z.enum(["INVALID_TOKEN"]).optional().catch(undefined),
});

export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type ResetPasswordSearchParams = z.infer<typeof resetPasswordSearchParamsSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type RegisterBaseInput = z.infer<typeof registerBaseSchema>;
