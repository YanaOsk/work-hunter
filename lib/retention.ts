import { randomBytes } from "crypto";
import { sql } from "./db";
import { runJobSearch, SearchProviderError } from "./jobSearch";
import { sendHtmlEmail } from "./email";
import { appUrl } from "./library";
import { digestEmail, expiryEmail } from "./retentionEmails";
import { getSubscription } from "./subscriptions";
import type { JobResult } from "./types";

/**
 * מיילים אוטומטיים למנויים. כבוי עד שהנוסח מאושר: RETENTION_EMAILS=1 ב-Vercel.
 * כשזה כבוי לא נשלח כלום, לא רץ שום חיפוש, והכפתור באתר לא מופיע.
 */
export const retentionOn = () => process.env.RETENTION_EMAILS === "1";

const DAY = 86_400_000;
const MIN_SCORE = 60;
const MAX_SEARCHES_PER_RUN = 3; // הפעולה מוגבלת לדקה, וכל חיפוש לוקח כ-10 שניות

let ready: Promise<void> | null = null;
function ensureTables(): Promise<void> {
  ready ??= (async () => {
    const db = sql();
    await db`
      CREATE TABLE IF NOT EXISTS job_alerts (
        user_email TEXT PRIMARY KEY,
        enabled BOOLEAN NOT NULL DEFAULT false,
        token TEXT NOT NULL UNIQUE,
        last_run_at TIMESTAMPTZ,
        seen JSONB NOT NULL DEFAULT '[]'
      )`;
    await db`
      CREATE TABLE IF NOT EXISTS retention_mails (
        user_email TEXT NOT NULL, kind TEXT NOT NULL, ref TEXT NOT NULL,
        sent_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        PRIMARY KEY (user_email, kind, ref)
      )`;
  })().catch((err) => { ready = null; throw err; });
  return ready;
}

async function lastSearch(email: string): Promise<string | null> {
  const r = await sql()`SELECT search_context FROM conversations WHERE LOWER(user_id) = ${email} AND COALESCE(search_context, '') <> '' ORDER BY created_at DESC LIMIT 1`;
  return (r[0]?.search_context as string) ?? null;
}

export async function getAlert(email: string): Promise<{ available: boolean; enabled: boolean }> {
  if (!retentionOn()) return { available: false, enabled: false };
  await ensureTables();
  const r = await sql()`SELECT enabled FROM job_alerts WHERE user_email = ${email.toLowerCase()}`;
  return { available: true, enabled: !!r[0]?.enabled };
}

export async function setAlert(email: string, enabled: boolean): Promise<void> {
  await ensureTables();
  await sql()`
    INSERT INTO job_alerts (user_email, enabled, token, last_run_at) VALUES (${email.toLowerCase()}, ${enabled}, ${randomBytes(18).toString("base64url")}, now())
    ON CONFLICT (user_email) DO UPDATE SET enabled = ${enabled}`;
}

export async function stopAlertByToken(token: string): Promise<boolean> {
  await ensureTables();
  const r = await sql()`UPDATE job_alerts SET enabled = false WHERE token = ${token} RETURNING user_email`;
  return r.length > 0;
}

/** משרות שמתאימות מספיק ושעוד לא נשלחו, מהמתאימה ביותר. */
export function pickNew(jobs: JobResult[], seen: string[], max = 6): JobResult[] {
  const known = new Set(seen);
  return jobs
    .filter((j) => j.matchScore >= MIN_SCORE && j.url && !known.has(j.url))
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, max);
}

/** שבוע לפני הסוף זה מוקדם מדי למנוי שבועי, ולכן לו רק יום וחצי. */
export function shouldRemind(plan: string, expiry: string | null, now = Date.now()): boolean {
  if (!expiry) return false;
  const left = new Date(expiry).getTime() - now;
  return left > 0 && left <= (plan === "weekly" ? 1.5 : 5) * DAY;
}

async function weeklyDigests(): Promise<number> {
  const db = sql();
  const due = await db`
    SELECT a.user_email, a.token, a.seen, s.user_name FROM job_alerts a JOIN subscriptions s ON s.user_email = a.user_email
    WHERE a.enabled AND (a.last_run_at IS NULL OR a.last_run_at < now() - interval '7 days')
    ORDER BY a.last_run_at ASC NULLS FIRST LIMIT ${MAX_SEARCHES_PER_RUN}`;
  let sent = 0;
  for (const u of due) {
    const email = u.user_email as string;
    // נרשם לפני החיפוש, כדי שתקלה לא תגרום לחיפוש חוזר בכל יום
    await db`UPDATE job_alerts SET last_run_at = now() WHERE user_email = ${email}`;
    const sub = await getSubscription(email);
    if (!sub || sub.isExpired) continue;
    const context = await lastSearch(email);
    if (!context) continue;
    const found: JobResult[] = [];
    try {
      await runJobSearch(JSON.stringify({ additionalContext: context }), (j) => found.push(j), "he");
    } catch (err) {
      console.error("[retention] search", String(err));
      if (err instanceof SearchProviderError) return sent;
      continue;
    }
    const seen = (u.seen as string[]) ?? [];
    const jobs = pickNew(found, seen);
    if (jobs.length === 0) continue;
    const mail = digestEmail({
      name: (u.user_name as string) ?? "", appUrl: appUrl(), offUrl: `${appUrl()}/api/alerts/off?t=${u.token}`,
      jobs: jobs.map((j) => ({ title: j.title, company: j.company, location: j.location, matchScore: j.matchScore, url: j.url, reason: j.matchReasons?.[0] })),
    });
    await sendHtmlEmail(email, mail.subject, mail.html);
    await db`UPDATE job_alerts SET seen = ${JSON.stringify([...jobs.map((j) => j.url), ...seen].slice(0, 200))} WHERE user_email = ${email}`;
    sent++;
  }
  return sent;
}

async function countOf(q: PromiseLike<unknown>): Promise<Record<string, unknown>> {
  try { return ((await q) as Record<string, unknown>[])[0] ?? {}; } catch { return {}; }
}

async function expiryReminders(): Promise<number> {
  const db = sql();
  const subs = await db`SELECT user_email, user_name, plan, expiry_date FROM subscriptions WHERE expiry_date IS NOT NULL`;
  let sent = 0;
  for (const s of subs) {
    if (!shouldRemind(s.plan as string, s.expiry_date as string)) continue;
    const email = s.user_email as string;
    const claimed = await db`INSERT INTO retention_mails (user_email, kind, ref) VALUES (${email}, 'expiry', ${s.expiry_date}) ON CONFLICT DO NOTHING RETURNING ref`;
    if (claimed.length === 0) continue;
    const [t, c] = await Promise.all([
      countOf(db`SELECT COUNT(*) AS saved, COUNT(*) FILTER (WHERE status <> 'saved') AS applied FROM job_applications WHERE LOWER(user_id) = ${email} AND deleted_at IS NULL`),
      countOf(db`SELECT COUNT(*) AS n FROM cvs WHERE LOWER(user_id) = ${email}`),
    ]);
    const mail = expiryEmail({
      name: (s.user_name as string) ?? "", saved: Number(t.saved ?? 0), applied: Number(t.applied ?? 0), cvs: Number(c.n ?? 0), appUrl: appUrl(),
      date: new Date(s.expiry_date as string).toLocaleDateString("he-IL", { day: "numeric", month: "long", timeZone: "Asia/Jerusalem" }),
    });
    await sendHtmlEmail(email, mail.subject, mail.html);
    sent++;
  }
  return sent;
}

export async function runRetention() {
  if (!retentionOn()) return { on: false };
  await ensureTables();
  const reminders = await expiryReminders();
  const digests = await weeklyDigests();
  return { on: true, reminders, digests };
}
