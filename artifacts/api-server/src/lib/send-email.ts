import { logger } from "./logger";

export async function sendSignInCodeEmail(to: string, code: string): Promise<boolean> {
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim() ?? "TechTutor <onboarding@resend.dev>";
  const subject = "Your TechTutor sign-in code";

  const text = `Your TechTutor sign-in code is: ${code}\n\nThis code expires in 15 minutes. If you did not request this, you can ignore this email.`;
  const html = `<p>Your TechTutor sign-in code is:</p><p style="font-size:28px;font-weight:bold;letter-spacing:4px">${code}</p><p>This code expires in 15 minutes. If you did not request this, you can ignore this email.</p>`;

  if (resendKey) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ from, to: [to], subject, html, text }),
      });
      if (!res.ok) {
        const body = await res.text();
        logger.error({ status: res.status, body }, "Resend API failed");
        return false;
      }
      return true;
    } catch (err) {
      logger.error({ err }, "Resend request failed");
      return false;
    }
  }

  const smtpHost = process.env.SMTP_HOST?.trim();
  if (smtpHost) {
    try {
      const nodemailer = await import("nodemailer");
      const transport = nodemailer.createTransport({
        host: smtpHost,
        port: Number(process.env.SMTP_PORT ?? 587),
        secure: process.env.SMTP_SECURE === "true",
        auth:
          process.env.SMTP_USER && process.env.SMTP_PASS
            ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
            : undefined,
      });
      await transport.sendMail({ from, to, subject, text, html });
      return true;
    } catch (err) {
      logger.error({ err }, "SMTP send failed");
      return false;
    }
  }

  logger.warn({ to }, "No email provider configured (RESEND_API_KEY or SMTP_HOST)");
  return false;
}
