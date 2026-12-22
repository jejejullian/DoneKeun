import { Resend } from "resend";

const rawFromEmail = process.env.EMAIL_FROM;
if (!rawFromEmail) {
  throw new Error("Missing required environment variable: EMAIL_FROM. Set it before starting the server.");
}

const fromEmail: string = rawFromEmail;

export async function sendResetPasswordEmail({ email, url }: { email: string; url: string }) {
  try {
    const resend = new Resend(process.env.RESEND_API_KEY);

    const { data, error } = await resend.emails.send({
      from: fromEmail,
      to: [email],
      subject: "Reset Password - DoneKeun",
      html: `<div style="font-family: Arial, sans-serif; padding: 20px;">
          <h2>Reset Password</h2>
          <p>You received this email because a password reset was requested for your account.</p>
          <p>Click the button below to choose a new password:</p>
          <a href="${url}" style="background-color: #4737ff; color: #fff; padding: 10px 20px; text-decoration: none; border-radius: 5px;">
            Reset Password
          </a>
          <p>If you didn't request this, please ignore this email.</p>
        </div>`,
    });

    if (error) {
      console.error("Failed to send reset email:", error);
      return { success: false, error };
    }

    console.log("Reset email sent successfully:", data);
    return { success: true, data };
  } catch (err) {
    console.error("Error sending reset email:", err);
    return { success: false, err };
  }
}
