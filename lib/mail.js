/**
 * Feedback email. Uses nodemailer over SMTP when configured (SMTP_HOST +
 * FEEDBACK_TO); otherwise it logs to the server console so nothing is lost in
 * development. Server-only.
 */
import { logger } from "@/lib/logger";

let transportPromise = null;

async function getTransport() {
  if (!process.env.SMTP_HOST) return null;
  if (!transportPromise) {
    transportPromise = (async () => {
      const nodemailer = (await import("nodemailer")).default;
      return nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT || 587),
        secure: String(process.env.SMTP_SECURE || "") === "true",
        auth: process.env.SMTP_USER
          ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
          : undefined,
      });
    })();
  }
  return transportPromise;
}

export function mailConfigured() {
  return Boolean(process.env.SMTP_HOST && process.env.FEEDBACK_TO);
}

export async function sendFeedbackMail({ subject, text, replyTo }) {
  const to = process.env.FEEDBACK_TO;
  const transport = await getTransport();
  if (!transport || !to) {
    console.log("\n[feedback] email not configured — logging instead:\n" + subject + "\n" + text + "\n");
    return { sent: false, reason: "not-configured" };
  }
  const from = process.env.SMTP_FROM || process.env.SMTP_USER || "youtoo@localhost";
  logger.info("Sending feedback email via SMTP", { to, from, subject, replyTo: replyTo || undefined });
  try {
    const info = await transport.sendMail({
      from,
      to,
      subject,
      text,
      replyTo: replyTo || undefined,
    });
    logger.info("SMTP accepted feedback email", {
      messageId: info?.messageId,
      response: info?.response,
      accepted: info?.accepted,
      rejected: info?.rejected,
      envelope: info?.envelope,
    });
  } catch (error) {
    logger.error("SMTP failed to send feedback email", {
      error: error instanceof Error ? error.message : String(error),
      subject,
      to,
    });
    throw error;
  }
  return { sent: true };
}

// Generic transactional mail to an arbitrary recipient (verification, reset).
export async function sendMail({ to, subject, text }) {
  const transport = await getTransport();
  if (!transport || !to) {
    console.log("\n[mail] not configured — logging instead:\nTo: " + to + "\n" + subject + "\n" + text + "\n");
    return { sent: false, reason: "not-configured" };
  }
  await transport.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER || "youtoo@localhost",
    to, subject, text,
  });
  return { sent: true };
}
