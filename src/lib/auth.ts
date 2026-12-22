import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { after } from "next/server";
import { APIError, createAuthMiddleware } from "better-auth/api";
import prisma from "./prisma";
import { registerBaseSchema, passwordSchema } from "./validations/auth";
import { sendResetPasswordEmail } from "./email";
import { captcha } from "better-auth/plugins";

const PASSWORD_PATHS = ["/reset-password", "/change-password", "/set-password"];

const turnstileSecretKey = process.env.TURNSTILE_SECRET_KEY;

if (!turnstileSecretKey) {
  throw new Error("Missing required environment variable: TURNSTILE_SECRET_KEY. Set it before starting the server.");
}

const demoEmail = process.env.DEMO_USER_EMAIL?.toLowerCase();

export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 64,
    revokeSessionsOnPasswordReset: true,

    sendResetPassword: async (ctx) => {
      if (demoEmail && ctx.user.email.toLowerCase() === demoEmail) {
        return;
      }

      await sendResetPasswordEmail({
        email: ctx.user.email,
        url: ctx.url,
      });
    },
  },
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path === "/sign-up/email") {
        const result = registerBaseSchema.safeParse(ctx.body);
        if (!result.success) {
          throw new APIError("BAD_REQUEST", {
            message: result.error.issues[0].message,
          });
        }
        return {
          context: {
            ...ctx,
            body: { ...ctx.body, ...result.data },
          },
        };
      }

      if (PASSWORD_PATHS.includes(ctx.path) && ctx.body?.newPassword) {
        const result = passwordSchema.safeParse(ctx.body.newPassword);
        if (!result.success) {
          throw new APIError("BAD_REQUEST", {
            message: result.error.issues[0].message,
          });
        }
      }
    }),
  },
  plugins: [
    captcha({
      provider: "cloudflare-turnstile",
      secretKey: turnstileSecretKey,
      endpoints: ["/sign-up/email", "/request-password-reset"],
    }),
  ],
  advanced: {
    backgroundTasks: {
      handler: (promise) => after(promise),
    },
  },
});
