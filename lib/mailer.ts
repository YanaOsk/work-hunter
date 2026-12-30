import { after } from "next/server";
import nodemailer from "nodemailer";

/**
 * כל המיילים של האתר יוצאים מכאן (30.12.2026), באותה שיטה של GEMMA:
 * עם RESEND_API_KEY ו-MAIL_FROM נשלח דרך Resend מהדומיין שלנו (חתום ב-DKIM), אחרת דרך Gmail כמו קודם.
 */
const TEAM = "team.workhunter.il@gmail.com";
export const usesResend = () => !!(process.env.RESEND_API_KEY?.trim() && process.env.MAIL_FROM?.trim());

export function transport() {
  if (usesResend()) {
    return nodemailer.createTransport({ host: "smtp.resend.com", port: 587, secure: false, requireTLS: true, auth: { user: "resend", pass: process.env.RESEND_API_KEY!.trim() } });
  }
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST ?? "smtp.gmail.com",
    port: Number(process.env.SMTP_PORT ?? 587),
    secure: process.env.SMTP_SECURE === "true",
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
}

export function sender(): string {
  if (usesResend()) return process.env.MAIL_FROM!.trim();
  return process.env.SMTP_FROM || `Work Hunter <${process.env.SMTP_USER || TEAM}>`;
}

/** גרסת טקסט לצד העיצוב. מייל בלי טקסט נראה חשוד לסינון הספאם. */
export function htmlToText(html: string): string {
  return html
    .replace(/<(style|script|head)\b[\s\S]*?<\/\1>/gi, "")
    .replace(/<a\b[^>]*href="(https?:[^"]+)"[^>]*>([\s\S]*?)<\/a>/gi, "$2: $1")
    .replace(/<(br|\/p|\/div|\/h\d|\/li|\/tr)\b[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&")
    .replace(/[ \t]+/g, " ").replace(/ *\n */g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

export async function sendMail(m: { to: string; subject: string; html?: string; text?: string; replyTo?: string; from?: string }): Promise<void> {
  await transport().sendMail({
    from: m.from ?? sender(),
    to: m.to,
    replyTo: m.replyTo ?? TEAM,
    subject: m.subject,
    ...(m.html ? { html: m.html } : {}),
    text: m.text ?? htmlToText(m.html ?? ""),
  });
}

/**
 * שליחה אחרי שהמשתמש כבר קיבל תשובה, בלי לעכב אותו. השרת נשאר ער עד שהיא מסתיימת.
 * קודם השליחה רצה "ברקע" בלי זה, ו-Vercel היה יכול לעצור את השרת באמצע והמייל לא יצא.
 */
export function mailInBackground(name: string, send: () => Promise<unknown>): void {
  const run = () => send().catch((e) => console.error(`[email] ${name} failed:`, String(e)));
  try {
    after(run);
  } catch {
    void run(); // מחוץ לבקשה (בדיקות)
  }
}
