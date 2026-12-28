import "server-only";

type EmailPayload = {
  to: string;
  subject: string;
  html: string;
};

/**
 * Resend-ready transactional email helper.
 * Gracefully skips sending when RESEND_API_KEY is not configured.
 */
export async function sendEmail({ to, subject, html }: EmailPayload) {
  const apiKey = process.env.RESEND_API_KEY;
  const from =
    process.env.EMAIL_FROM || "EventHub <onboarding@resend.dev>";

  if (!apiKey) {
    return { sent: false, skipped: true };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from, to, subject, html }),
    });

    if (!res.ok) {
      console.error("Resend email error:", await res.text());
      return { sent: false, skipped: false };
    }

    return { sent: true, skipped: false };
  } catch (error) {
    console.error("Email send failed:", error);
    return { sent: false, skipped: false };
  }
}
