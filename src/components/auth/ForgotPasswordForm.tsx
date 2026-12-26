"use client";

import React, { useState, useRef } from "react";
import { authClient } from "@/lib/auth-client";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Field, FieldError, FieldGroup, FieldLabel } from "../ui/field";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Spinner } from "../ui/spinner";
import { forgotPasswordSchema } from "@/lib/validations/auth";
import { Turnstile, type TurnstileInstance } from "@marsidev/react-turnstile";
import { getAuthErrorMessage } from "@/lib/auth-error";
import z from "zod";
import Link from "next/link";
import { MailCheck } from "lucide-react";

const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

export default function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const turnstileRef = useRef<TurnstileInstance>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const handleSubmit = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setFieldErrors({});

    const parsed = forgotPasswordSchema.safeParse({ email });
    if (!parsed.success) {
      setFieldErrors(z.flattenError(parsed.error).fieldErrors);
      return;
    }

    if (!captchaToken) {
      setError("Please wait for the security check to finish.");
      return;
    }

    setLoading(true);

    try {
      await authClient.requestPasswordReset(
        {
          email: parsed.data.email,
          redirectTo: "/reset-password",
        },
        {
          headers: {
            "x-captcha-response": captchaToken,
          },
          onSuccess: () => {
            setSent(true);
          },
          onError: (ctx) => {
            setError(getAuthErrorMessage(ctx));
            setCaptchaToken(null);
            turnstileRef.current?.reset();
          },
        },
      );
    } catch (err) {
      console.error("Forgot password failed", err);
      setError("An unexpected error occurred. Please try again.");
      setCaptchaToken(null);
      turnstileRef.current?.reset();
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <Card className="w-full max-w-sm rounded-2xl border">
        <CardHeader>
          <CardTitle className="text-2xl text-center font-bold">Forgot Password</CardTitle>
          <p className="text-sm text-muted-foreground text-center">{sent ? "Check your email for the reset link." : "Enter your email to reset your password."}</p>
        </CardHeader>
        <CardContent>
          {sent ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-green-200 bg-green-50 p-5 text-left dark:border-green-900 dark:bg-green-950/40">
                <h3 className="flex items-center gap-2 font-semibold text-green-800 dark:text-green-300">
                  <MailCheck size={18} />
                  Check your inbox
                </h3>

                <p className="mt-2 text-sm text-green-700 dark:text-green-400">If an account exists for:</p>

                <div className="mt-2 break-all rounded-lg bg-black/5 px-3 py-2 text-sm font-medium text-green-800 dark:bg-white/10 dark:text-green-300">{email}</div>

                <p className="mt-2 text-sm text-green-700 dark:text-green-400">we&apos;ve sent a password reset link.</p>
              </div>

              <Button render={<Link href="/login" />} nativeButton={false} className="w-full h-10 rounded-2xl">
                Back to Login
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate>
              <FieldGroup className="gap-4">
                <Field data-invalid={!!fieldErrors.email}>
                  <FieldLabel htmlFor="forgot-password-email">Email</FieldLabel>
                  <Input
                    id="forgot-password-email"
                    type="email"
                    placeholder="Enter your email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    aria-invalid={!!fieldErrors.email}
                    autoComplete="email"
                    name="email"
                    className="h-10"
                  />
                  {fieldErrors.email?.[0] && <FieldError>{fieldErrors.email[0]}</FieldError>}
                </Field>

                {turnstileSiteKey ? (
                  <div className="flex justify-center items-center">
                    <Turnstile ref={turnstileRef} siteKey={turnstileSiteKey} onSuccess={(token) => setCaptchaToken(token)} onExpire={() => setCaptchaToken(null)} onError={() => setCaptchaToken(null)} />
                  </div>
                ) : (
                  <p>Captcha is not configured</p>
                )}

                {error && <FieldError>{error}</FieldError>}

                {/* Submit */}
                <Button type="submit" disabled={loading || !captchaToken} className="w-full h-10 cursor-pointer rounded-2xl">
                  {loading ? (
                    <div className="flex items-center gap-2">
                      <Spinner />
                      <span>Sending...</span>
                    </div>
                  ) : (
                    "Send Reset Link"
                  )}
                </Button>

                {/* Login */}
                <p className="text-center text-sm text-muted-foreground">
                  Remember your password?{" "}
                  <Link href="/login" className="text-primary font-medium hover:underline">
                    Sign in
                  </Link>
                </p>
              </FieldGroup>
            </form>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
