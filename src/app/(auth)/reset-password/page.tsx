import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import ResetPasswordForm from "@/components/auth/ResetPasswordForm";
import { resetPasswordSearchParamsSchema } from "@/lib/validations/auth";

interface ResetPasswordPageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function ResetPasswordPage({ searchParams }: ResetPasswordPageProps) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (session) {
    redirect("/todos");
  }

  const { token, error } = resetPasswordSearchParamsSchema.parse(await searchParams);

  return <ResetPasswordForm token={token} error={error} />;
}
