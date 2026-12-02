"use client";

import React, { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Field, FieldError, FieldGroup, FieldLabel } from "../ui/field";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Spinner } from "../ui/spinner";
import { resetPasswordSchema, type ResetPasswordSearchParams } from "@/lib/validations/auth";
import z from "zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { toast } from "../ui/toast";

export default function ResetPasswordForm({ token, error: tokenError }: ResetPasswordSearchParams) {
  const router = useRouter();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  if (tokenError || !token) {
    const errorMessage = tokenError === "INVALID_TOKEN" ? "Reset link has expired or is invalid. Please request a new one." : "Reset token is missing.";

    return (
      <main className="flex min-h-screen items-center justify-center px-4">
        <Card className="w-full max-w-sm rounded-2xl border">
          <CardContent>
            <p className="bg-destructive/10 text-destructive text-sm px-3 py-2 rounded-lg text-center">{errorMessage}</p>
            <div className="mt-4 flex justify-center gap-4">
              <Link href="/forgot-password" className="text-sm text-primary hover:underline">
                Request a new link
              </Link>
            </div>
          </CardContent>
        </Card>
      </main>
    );
  }

  const handleSubmit = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setFieldErrors({});

    const parsed = resetPasswordSchema.safeParse({ password, confirmPassword });
    if (!parsed.success) {
      setFieldErrors(z.flattenError(parsed.error).fieldErrors);
      return;
    }

    setLoading(true);

    try {
      await authClient.resetPassword(
        { newPassword: parsed.data.password, token },
        {
          onSuccess: () => {
            toast.add({
              type: "success",
              description: "Password reset successfully!",
            });
            router.replace("/login");
          },
          onError: (ctx) => {
            setError(ctx.error.message);
            setLoading(false);
          },
        },
      );
    } catch (err) {
      console.error("Reset password failed:", err);
      setError("An unexpected error occurred. Please try again.");
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <Card className="w-full max-w-sm rounded-2xl border">
        <CardHeader>
          <CardTitle className="text-2xl text-center font-bold">Reset Password</CardTitle>
          <p className="text-sm text-muted-foreground text-center">Enter your new password below.</p>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} noValidate>
            <FieldGroup className="gap-4">
              {/* Password */}
              <Field>
                <FieldLabel htmlFor="password">New Password</FieldLabel>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter new password"
                    data-invalid={fieldErrors.password ? "" : undefined}
                    aria-invalid={fieldErrors.password ? "true" : "false"}
                    autoComplete="new-password"
                    name="password"
                    className="h-10 pr-10"
                  />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground cursor-pointer" aria-label={showPassword ? "Hide password" : "Show password"}>
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {fieldErrors.password && <FieldError className="text-sm text-destructive">{fieldErrors.password[0]}</FieldError>}
              </Field>

              {/* Confirm Password */}
              <Field>
                <FieldLabel htmlFor="confirmPassword">Confirm Password</FieldLabel>
                <div className="relative">
                  <Input
                    id="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm new password"
                    data-invalid={fieldErrors.confirmPassword ? "" : undefined}
                    aria-invalid={fieldErrors.confirmPassword ? "true" : "false"}
                    autoComplete="new-password"
                    name="confirmPassword"
                    className="h-10 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground cursor-pointer"
                    aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                  >
                    {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {fieldErrors.confirmPassword && <FieldError className="text-sm text-destructive">{fieldErrors.confirmPassword[0]}</FieldError>}
              </Field>

              {/* Global Error (dari server) */}
              {error && <FieldError>{error}</FieldError>}

              <Button type="submit" disabled={loading} className="w-full h-10 cursor-pointer rounded-2xl">
                {loading ? (
                  <div className="flex items-center gap-2">
                    <Spinner />
                    <span>Resetting...</span>
                  </div>
                ) : (
                  "Reset Password"
                )}
              </Button>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
