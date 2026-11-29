import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError, createAuthMiddleware } from "better-auth/api";
import prisma from "./prisma";
import { registerBaseSchema } from "./validations/auth";
import { sendResetPasswordEmail } from "./email";
import { passwordSchema } from "./validations/auth";

export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: "sqlite" }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 64,
    revokeSessionsOnPasswordReset: true,

    sendResetPassword: async (ctx) => {
      void sendResetPasswordEmail({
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

      if (ctx.path === "/reset-password" && ctx.body.newPassword) {
        const result = passwordSchema.safeParse(ctx.body.newPassword);
        if (!result.success) {
          throw new APIError("BAD_REQUEST", {
            message: result.error.issues[0].message,
          });
        }
      }
    }),
  },
});
