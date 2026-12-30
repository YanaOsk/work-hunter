import nodemailer from "nodemailer";
import type { Plan } from "./plans";

export async function sendWelcomeEmail(name: string, email: string): Promise<void> {
  const firstName = name?.split(" ")[0] ?? "";
  const appUrl = process.env.NEXTAUTH_URL ?? "http://localhost:3000";
  const html = `<!DOCTYPE html>
<html dir="rtl" lang="he"><head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;background:#0f0e1a;font-family:'Segoe UI',Arial,sans-serif;color:#f0f0f5;direction:rtl">
<div style="max-width:520px;margin:0 auto;padding:40px 16px">
  <div style="text-align:center;margin-bottom:24px">
    <div style="color:#F5CF47;font-weight:800;font-size:18px">Work Hunter</div>
  </div>
  <div style="background:#1a1730;border:1px solid rgba(168,85,247,0.25);border-radius:24px;padding:36px 32px">
    <h1 style="margin:0 0 12px;font-size:22px;font-weight:800">שלום ${firstName ? firstName : ""}! 👋</h1>
    <p style="color:rgba(240,240,245,0.65);line-height:1.6">ברוכים הבאים ל-Work Hunter — הסקאוט האישי שלכם לקריירה.<br>אנחנו כאן כדי לעזור לכם למצוא את המשרה הבאה.</p>
    <a href="${appUrl}" style="display:inline-block;margin-top:24px;background:#F5CF47;color:#1F1B10;font-weight:700;font-size:15px;padding:14px 32px;border-radius:12px;text-decoration:none">התחילו עכשיו ←</a>
  </div>
</div></body></html>`;
  await getTransporter().sendMail({
    from: process.env.SMTP_FROM ?? "Work Hunter <noreply@workhunter.com>",
    to: email,
    subject: "ברוך הבא ל-Work Hunter! 🎯",
    html,
  });
}

export async function sendAdminNotificationEmail(name: string, email: string): Promise<void> {
  const adminEmail = process.env.SMTP_USER ?? process.env.SMTP_FROM;
  if (!adminEmail) return;
  await getTransporter().sendMail({
    from: process.env.SMTP_FROM ?? "Work Hunter <noreply@workhunter.com>",
    to: adminEmail,
    subject: `[Work Hunter] משתמש חדש: ${name}`,
    text: `משתמש חדש נרשם:\nשם: ${name}\nאימייל: ${email}\nזמן: ${new Date().toISOString()}`,
  });
}

/** מייל ללקוח אחד. תשובות מגיעות לצוות. */
export async function sendHtmlEmail(to: string, subject: string, html: string): Promise<void> {
  await getTransporter().sendMail({ from: process.env.SMTP_FROM ?? "Work Hunter <noreply@workhunter.com>", to, replyTo: TEAM_EMAIL, subject, html });
}

/** בודק חיבור והתחברות לשרת המייל, בלי לשלוח. */
export async function verifyMail(): Promise<void> {
  await getTransporter().verify();
}

function getTransporter() {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST ?? "smtp.gmail.com",
    port: Number(process.env.SMTP_PORT ?? 587),
    secure: process.env.SMTP_SECURE === "true",
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
}

export async function sendPasswordResetEmail(email: string, resetUrl: string): Promise<void> {
  const html = `<!DOCTYPE html>
<html dir="rtl" lang="he"><head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;background:#0f0e1a;font-family:'Segoe UI',Arial,sans-serif;color:#f0f0f5;direction:rtl">
<div style="max-width:520px;margin:0 auto;padding:40px 16px">
  <div style="text-align:center;margin-bottom:24px">
    <div style="color:#F5CF47;font-weight:800;font-size:18px">Work Hunter</div>
  </div>
  <div style="background:#1a1730;border:1px solid rgba(168,85,247,0.25);border-radius:24px;padding:36px 32px">
    <h1 style="margin:0 0 12px;font-size:22px;font-weight:800">איפוס סיסמה 🔑</h1>
    <p style="color:rgba(240,240,245,0.65);line-height:1.6;margin:0 0 24px">קיבלנו בקשה לאיפוס הסיסמה שלכם.<br>לחצו על הכפתור כדי לאפס את הסיסמה — הקישור תקף לשעה אחת.</p>
    <a href="${resetUrl}" style="display:inline-block;background:#F5CF47;color:#1F1B10;font-weight:700;font-size:15px;padding:14px 32px;border-radius:12px;text-decoration:none">אפסו סיסמה ←</a>
    <p style="color:rgba(240,240,245,0.35);font-size:12px;margin-top:24px">אם לא ביקשת איפוס סיסמה, אפשר להתעלם ממייל זה.</p>
  </div>
</div></body></html>`;
  await getTransporter().sendMail({
    from: process.env.SMTP_FROM ?? "Work Hunter <noreply@workhunter.com>",
    to: email,
    subject: "איפוס סיסמה — Work Hunter",
    html,
  });
}

export const ADMIN_EMAIL = "yanaoskin35@gmail.com";
/** תיבת הצוות — לשם נשלחות התראות על רכישות ופניות (יאנה, 25.12.2026). */
export const TEAM_EMAIL = "team.workhunter.il@gmail.com";

function escapeText(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
}

/** התראה לצוות על פנייה חדשה מטופס "צור קשר". */
export async function sendContactNotificationEmail(name: string, email: string, subject: string, message: string): Promise<void> {
  await getTransporter().sendMail({
    from: process.env.SMTP_FROM ?? "Work Hunter <noreply@workhunter.com>",
    to: TEAM_EMAIL,
    replyTo: email,
    subject: `[Work Hunter] פנייה חדשה: ${subject || name}`,
    html: `<div dir="rtl" style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6">
<p><b>שם:</b> ${escapeText(name)}<br><b>מייל:</b> ${escapeText(email)}<br><b>נושא:</b> ${escapeText(subject || "-")}</p>
<p style="white-space:pre-wrap;background:#f3f4fb;padding:12px;border-radius:8px">${escapeText(message)}</p>
<p style="color:#777;font-size:13px">אפשר להשיב ישירות למייל הזה — התשובה תגיע לפונה.</p></div>`,
  });
}

export async function sendAdminPurchaseNotificationEmail(
  userName: string,
  userEmail: string,
  planId: string,
  planNameHe: string,
  price: string,
): Promise<void> {
  const now = new Date().toLocaleString("he-IL", { timeZone: "Asia/Jerusalem" });
  await getTransporter().sendMail({
    from: process.env.SMTP_FROM ?? "Work Hunter <noreply@workhunter.com>",
    to: TEAM_EMAIL,
    subject: `💰 רכישה חדשה: ${planNameHe} — ${userName}`,
    html: `<!DOCTYPE html>
<html dir="rtl" lang="he"><head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;background:#0f0e1a;font-family:'Segoe UI',Arial,sans-serif;color:#f0f0f5;direction:rtl">
<div style="max-width:480px;margin:0 auto;padding:40px 16px">
  <div style="text-align:center;margin-bottom:20px">
    <div style="color:#F5CF47;font-weight:800;font-size:18px">Work Hunter — Admin</div>
  </div>
  <div style="background:#1a1730;border:1px solid rgba(16,185,129,0.35);border-radius:20px;padding:32px">
    <div style="font-size:36px;text-align:center;margin-bottom:16px">💰</div>
    <h1 style="margin:0 0 20px;font-size:20px;font-weight:800;text-align:center">רכישה חדשה!</h1>
    <table style="width:100%;border-collapse:collapse">
      <tr><td style="padding:9px 0;color:rgba(240,240,245,0.5);font-size:13px;border-bottom:1px solid rgba(255,255,255,0.07)">שם</td><td style="padding:9px 0;font-weight:600;font-size:14px;text-align:left">${userName}</td></tr>
      <tr><td style="padding:9px 0;color:rgba(240,240,245,0.5);font-size:13px;border-bottom:1px solid rgba(255,255,255,0.07)">מייל</td><td style="padding:9px 0;font-weight:600;font-size:14px;text-align:left">${userEmail}</td></tr>
      <tr><td style="padding:9px 0;color:rgba(240,240,245,0.5);font-size:13px;border-bottom:1px solid rgba(255,255,255,0.07)">מסלול</td><td style="padding:9px 0;font-weight:700;font-size:14px;color:#F5CF47;text-align:left">${planNameHe} (${planId})</td></tr>
      <tr><td style="padding:9px 0;color:rgba(240,240,245,0.5);font-size:13px;border-bottom:1px solid rgba(255,255,255,0.07)">מחיר</td><td style="padding:9px 0;font-weight:700;font-size:14px;color:#10b981;text-align:left">${price}</td></tr>
      <tr><td style="padding:9px 0;color:rgba(240,240,245,0.5);font-size:13px">זמן</td><td style="padding:9px 0;font-size:13px;text-align:left">${now}</td></tr>
    </table>
  </div>
</div></body></html>`,
  });
}

/** מייל גישה לספריית המדריכים, לקונה בלי חשבון. */
export function buildLibraryAccessEmailHtml(name: string, link: string): string {
  const first = escapeHtml((name || "").split(" ")[0] ?? "");
  return `<!DOCTYPE html>
<html dir="rtl" lang="he"><head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;background:#F4F4F6;font-family:'Segoe UI',Arial,sans-serif;color:#1C1C1E;direction:rtl">
<div style="max-width:520px;margin:0 auto;padding:36px 16px">
  <div style="text-align:center;margin-bottom:18px;font-weight:800;font-size:20px">Work Hunter<span style="color:#E0B42A">.</span></div>
  <div style="background:#FFFFFF;border:1px solid #E6E6EA;border-radius:20px;padding:32px 28px">
    <h1 style="margin:0 0 10px;font-size:22px;font-weight:800">${first ? `${first}, ` : ""}ספריית המדריכים שלך מחכה 📚</h1>
    <p style="color:#5C5C63;line-height:1.7;margin:0 0 6px">תודה על הרכישה! בקישור הזה נמצאים כל 27 המדריכים, הסרטונים, המצגות ודפי המשימות.</p>
    <p style="color:#5C5C63;line-height:1.7;margin:0">הקישור אישי ונשאר פעיל, אז כדאי לשמור את המייל הזה.</p>
    <a href="${link}" style="display:inline-block;margin-top:22px;background:#F5CF47;color:#1F1B10;font-weight:800;font-size:16px;padding:14px 30px;border-radius:12px;text-decoration:none">לספריית המדריכים ←</a>
    <p style="color:#9A9AA2;font-size:12px;margin:22px 0 0;word-break:break-all">אם הכפתור לא נפתח: ${link}</p>
  </div>
  <p style="text-align:center;color:#9A9AA2;font-size:12px;margin:14px 0 0">© 2026 Work Hunter</p>
</div></body></html>`;
}

export async function sendLibraryAccessEmail(toEmail: string, toName: string, link: string): Promise<void> {
  await getTransporter().sendMail({
    from: process.env.SMTP_FROM ?? "Work Hunter <noreply@workhunter.com>",
    to: toEmail,
    subject: "ספריית המדריכים של Work Hunter: הקישור שלך",
    html: buildLibraryAccessEmailHtml(toName, link),
  });
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
}

/** מייל "ברוכים הבאים" אחרי רכישת מנוי — בצבעי האתר (אושר ע"י יאנה, 24.12.2026). */
export function buildWelcomeEmailHtml(opts: {
  name: string;
  plan: Plan;
  expiryDate: Date | null;
  appUrl: string;
}): string {
  const firstName = escapeHtml((opts.name || "").trim().split(/\s+/)[0] || "");
  const { plan } = opts;
  const planLine = `${plan.nameHe} · ${plan.displayPrice}`;
  const expiry = opts.expiryDate
    ? opts.expiryDate.toLocaleDateString("he-IL", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Asia/Jerusalem" }).replace(/\//g, ".")
    : "ללא הגבלה";
  const service = (icon: string, title: string, desc: string, last = false) => `
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:${last ? 6 : 14}px"><tr>
          <td style="width:44px;vertical-align:top"><div style="width:40px;height:40px;border-radius:12px;background:#eef0fc;text-align:center;line-height:40px;font-size:19px">${icon}</div></td>
          <td style="padding-right:12px;vertical-align:top">
            <div style="color:#1c1d33;font-size:16px;font-weight:700">${title}</div>
            <div style="color:#5d6079;font-size:14px;line-height:1.6">${desc}</div>
          </td>
        </tr></table>`;

  return `<!DOCTYPE html>
<html dir="rtl" lang="he">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"></head>
<body style="margin:0;padding:0;background:#e9ebf7;font-family:Heebo,'Segoe UI',Arial,sans-serif;direction:rtl">
<div style="max-width:600px;margin:0 auto;padding:28px 14px 36px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:20px;overflow:hidden;border:1px solid #dfe2f2;direction:rtl;text-align:right">
    <tr>
      <td style="background:#5e6ad2;background-image:linear-gradient(135deg,#5e6ad2 0%,#7b6fe0 100%);padding:32px 28px 30px">
        <table role="presentation" cellpadding="0" cellspacing="0"><tr>
          <td style="width:40px;height:40px;background:rgba(255,255,255,0.18);border-radius:12px;text-align:center;vertical-align:middle;color:#ffffff;font-size:20px;font-weight:800">W</td>
          <td style="padding-right:10px;color:#ffffff;font-size:17px;font-weight:700;letter-spacing:.2px">Work Hunter</td>
        </tr></table>
        <h1 style="margin:26px 0 8px;color:#ffffff;font-size:26px;line-height:1.3;font-weight:800">ברוכים הבאים ל-Work Hunter${firstName ? `, ${firstName}` : ""}!</h1>
        <p style="margin:0;color:rgba(255,255,255,0.88);font-size:16px;line-height:1.6">התשלום התקבל והמסלול שלכם פעיל. מהיום תוכלו ליהנות מכל השירותים באתר, בלי הגבלה.</p>
      </td>
    </tr>
    <tr>
      <td style="padding:24px 28px 4px">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef0fc;border-radius:14px">
          <tr>
            <td style="padding:16px 18px">
              <div style="color:#5d6079;font-size:12px;font-weight:700;letter-spacing:.5px">המסלול שלכם</div>
              <div style="color:#1c1d33;font-size:20px;font-weight:800;margin-top:2px">${planLine}</div>
            </td>
            <td style="padding:16px 18px;text-align:left">
              <div style="color:#5d6079;font-size:12px;font-weight:700;letter-spacing:.5px">פעיל עד</div>
              <div style="color:#4651b8;font-size:17px;font-weight:700;margin-top:2px">${expiry}</div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
    <tr>
      <td style="padding:22px 28px 6px">
        <div style="color:#1c1d33;font-size:17px;font-weight:800;margin-bottom:14px">מה מחכה לכם באתר</div>
        ${service("🧭", "ייעוץ תעסוקתי", "אבחון אישיות, כיוון מקצועי שמתאים לכם, יועץ קריירה בצ'אט בלי הגבלה וראיון עבודה מדומה.")}
        ${service("🔍", "חיפוש עבודה", "הסקאוט מחפש בשבילכם משרות שמתאימות לכם ולתנאים שלכם, ואת כל ההגשות עוקבים במקום אחד.")}
        ${service("📄", "בניית קורות חיים", "בנייה עם AI ב-20 תבניות, שדרוג וציון ATS, תרגום בין עברית לאנגלית, מכתב מקדים והורדה ל-PDF.", true)}
      </td>
    </tr>
    <tr>
      <td style="padding:18px 28px 26px;text-align:center">
        <a href="${opts.appUrl}/profile" style="display:inline-block;background:#F5CF47;color:#1F1B10;font-size:16px;font-weight:700;text-decoration:none;padding:14px 34px;border-radius:12px">לאזור האישי שלי</a>
      </td>
    </tr>
    <tr>
      <td style="padding:0 28px 26px">
        <div style="border-top:1px solid #dfe2f2;padding-top:16px;color:#5d6079;font-size:13px;line-height:1.7">
          הקבלה על התשלום נשלחה אליכם במייל נפרד מ-Morning (חשבונית ירוקה).<br>
          המסלול חד-פעמי ולא מתחדש אוטומטית.<br>
          שאלות? כתבו לנו ל-team.workhunter.il@gmail.com
        </div>
      </td>
    </tr>
  </table>
  <p style="text-align:center;color:#8a8da6;font-size:12px;margin:14px 0 0">© 2026 Work Hunter · עבודה שמתאימה לחיים שלכם</p>
</div>
</body></html>`;
}

export async function sendPurchaseConfirmationEmail(
  toEmail: string,
  toName: string,
  plan: Plan,
  expiryDate: Date | null = null,
): Promise<void> {
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL || process.env.NEXTAUTH_URL || "https://work-hunter-five.vercel.app").replace(/\/$/, "");
  const html = buildWelcomeEmailHtml({ name: toName, plan, expiryDate, appUrl });
  await getTransporter().sendMail({
    from: process.env.SMTP_FROM ?? "Work Hunter <noreply@workhunter.com>",
    to: toEmail,
    subject: "ברוכים הבאים ל-Work Hunter! המסלול שלכם פעיל",
    html,
  });
}

export async function sendMonitorAlertEmail(issues: string[]): Promise<void> {
  const now = new Date().toLocaleString("he-IL", { timeZone: "Asia/Jerusalem" });
  const issuesHtml = issues
    .map((i) => `<li style="margin-bottom:8px;color:#f87171">${i}</li>`)
    .join("");
  await getTransporter().sendMail({
    from: process.env.SMTP_FROM ?? "Work Hunter <noreply@workhunter.com>",
    to: ADMIN_EMAIL,
    subject: `[Work Hunter] התראת מערכת — ${issues.length} בעיה(ות) זוהו`,
    html: `<!DOCTYPE html>
<html dir="rtl" lang="he"><head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;background:#0f0e1a;font-family:'Segoe UI',Arial,sans-serif;color:#f0f0f5;direction:rtl">
<div style="max-width:520px;margin:0 auto;padding:40px 16px">
  <div style="text-align:center;margin-bottom:20px">
    <div style="color:#F5CF47;font-weight:800;font-size:18px">Work Hunter — Monitor</div>
  </div>
  <div style="background:#1a1730;border:1px solid rgba(248,113,113,0.4);border-radius:20px;padding:32px">
    <div style="font-size:36px;text-align:center;margin-bottom:12px">🚨</div>
    <h2 style="margin:0 0 16px;font-size:18px;font-weight:800;text-align:center">זוהו בעיות במערכת</h2>
    <p style="color:rgba(240,240,245,0.5);font-size:13px;margin:0 0 20px;text-align:center">${now}</p>
    <ul style="padding-right:18px;margin:0">${issuesHtml}</ul>
  </div>
</div></body></html>`,
  });
}

export interface DailyStats {
  users: { total: number; newToday: number; newThisWeek: number; premium: number };
  analytics: { sessionsToday: number };
  revenue: { note: string };
  timestamp: string;
}

export async function sendDailyReportEmail(stats: DailyStats): Promise<void> {
  const now = new Date().toLocaleString("he-IL", { timeZone: "Asia/Jerusalem" });
  await getTransporter().sendMail({
    from: process.env.SMTP_FROM ?? "Work Hunter <noreply@workhunter.com>",
    to: ADMIN_EMAIL,
    subject: `[Work Hunter] דוח יומי — ${new Date().toLocaleDateString("he-IL")}`,
    html: `<!DOCTYPE html>
<html dir="rtl" lang="he"><head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;background:#0f0e1a;font-family:'Segoe UI',Arial,sans-serif;color:#f0f0f5;direction:rtl">
<div style="max-width:520px;margin:0 auto;padding:40px 16px">
  <div style="text-align:center;margin-bottom:20px">
    <div style="color:#F5CF47;font-weight:800;font-size:18px">Work Hunter — דוח יומי</div>
  </div>
  <div style="background:#1a1730;border:1px solid rgba(168,85,247,0.25);border-radius:20px;padding:32px">
    <p style="color:rgba(240,240,245,0.4);font-size:12px;margin:0 0 24px;text-align:center">${now}</p>
    <table style="width:100%;border-collapse:collapse">
      <tr><td colspan="2" style="padding:6px 0 10px;font-weight:700;font-size:13px;text-transform:uppercase;letter-spacing:1px;color:rgba(240,240,245,0.35)">משתמשים</td></tr>
      <tr><td style="padding:8px 0;color:rgba(240,240,245,0.55);border-bottom:1px solid rgba(255,255,255,0.06)">סה"כ</td><td style="padding:8px 0;font-weight:700;text-align:left;border-bottom:1px solid rgba(255,255,255,0.06)">${stats.users.total}</td></tr>
      <tr><td style="padding:8px 0;color:rgba(240,240,245,0.55);border-bottom:1px solid rgba(255,255,255,0.06)">חדשים היום</td><td style="padding:8px 0;font-weight:700;color:#10b981;text-align:left;border-bottom:1px solid rgba(255,255,255,0.06)">+${stats.users.newToday}</td></tr>
      <tr><td style="padding:8px 0;color:rgba(240,240,245,0.55);border-bottom:1px solid rgba(255,255,255,0.06)">חדשים השבוע</td><td style="padding:8px 0;font-weight:700;color:#10b981;text-align:left;border-bottom:1px solid rgba(255,255,255,0.06)">+${stats.users.newThisWeek}</td></tr>
      <tr><td style="padding:8px 0;color:rgba(240,240,245,0.55);border-bottom:1px solid rgba(255,255,255,0.06)">פרימיום</td><td style="padding:8px 0;font-weight:700;color:#F5CF47;text-align:left;border-bottom:1px solid rgba(255,255,255,0.06)">${stats.users.premium}</td></tr>
      <tr><td colspan="2" style="padding:18px 0 10px;font-weight:700;font-size:13px;text-transform:uppercase;letter-spacing:1px;color:rgba(240,240,245,0.35)">תנועה</td></tr>
      <tr><td style="padding:8px 0;color:rgba(240,240,245,0.55)">סשנים היום</td><td style="padding:8px 0;font-weight:700;text-align:left">${stats.analytics.sessionsToday}</td></tr>
      <tr><td colspan="2" style="padding:18px 0 10px;font-weight:700;font-size:13px;text-transform:uppercase;letter-spacing:1px;color:rgba(240,240,245,0.35)">הכנסות</td></tr>
      <tr><td colspan="2" style="padding:8px 0;color:rgba(240,240,245,0.4);font-size:13px">${stats.revenue.note}</td></tr>
    </table>
  </div>
</div></body></html>`,
  });
}
