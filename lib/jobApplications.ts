import { sql } from "./db";
import type { JobApplication } from "./types";

/**
 * המשרות השמורות של כל משתמש, בחשבון ולא רק במכשיר (30.12.2026).
 * הטבלה לא הייתה קיימת באתר החי, אז היא נוצרת כאן בשימוש הראשון.
 * מחיקה היא סימון (deleted_at), כדי שמשרה שנמחקה בטלפון לא תחזור מהעותק הישן שבמחשב.
 */
let ready: Promise<void> | null = null;
export function ensureJobApplications(): Promise<void> {
  ready ??= (async () => {
    const db = sql();
    await db`
      CREATE TABLE IF NOT EXISTS job_applications (
        user_id TEXT NOT NULL,
        id TEXT NOT NULL,
        job JSONB NOT NULL,
        status TEXT NOT NULL DEFAULT 'saved',
        saved_at TEXT NOT NULL,
        applied_at TEXT,
        notes TEXT,
        cover_letter TEXT,
        PRIMARY KEY (user_id, id)
      )`;
    await db`ALTER TABLE job_applications ADD COLUMN IF NOT EXISTS interview_date TEXT`;
    await db`ALTER TABLE job_applications ADD COLUMN IF NOT EXISTS deleted_at TEXT`;
  })().catch((err) => { ready = null; throw err; });
  return ready;
}

export async function listApplications(userId: string): Promise<{ applications: JobApplication[]; removed: string[] }> {
  await ensureJobApplications();
  const rows = await sql()`
    SELECT id, job, status, saved_at, applied_at, notes, cover_letter, interview_date, deleted_at
    FROM job_applications WHERE user_id = ${userId} ORDER BY saved_at DESC`;
  return {
    applications: rows.filter((r) => !r.deleted_at).map((r) => ({
      id: r.id as string,
      job: r.job as JobApplication["job"],
      status: r.status as JobApplication["status"],
      savedAt: r.saved_at as string,
      appliedAt: (r.applied_at as string) ?? undefined,
      interviewDate: (r.interview_date as string) ?? undefined,
      notes: (r.notes as string) ?? undefined,
      coverLetter: (r.cover_letter as string) ?? undefined,
    })),
    removed: rows.filter((r) => r.deleted_at).map((r) => r.id as string),
  };
}

/** מוסיף ומעדכן בלבד. מה שלא נמצא ברשימה לא נמחק, כי אולי הוא נשמר ממכשיר אחר. */
export async function upsertApplications(userId: string, apps: JobApplication[]): Promise<void> {
  await ensureJobApplications();
  const db = sql();
  for (const a of apps) {
    await db`
      INSERT INTO job_applications (user_id, id, job, status, saved_at, applied_at, notes, cover_letter, interview_date)
      VALUES (${userId}, ${a.id}, ${JSON.stringify(a.job)}, ${a.status}, ${a.savedAt}, ${a.appliedAt ?? null}, ${a.notes ?? null}, ${a.coverLetter ?? null}, ${a.interviewDate ?? null})
      ON CONFLICT (user_id, id) DO UPDATE SET
        job = EXCLUDED.job, status = EXCLUDED.status, saved_at = EXCLUDED.saved_at, applied_at = EXCLUDED.applied_at,
        notes = EXCLUDED.notes, cover_letter = EXCLUDED.cover_letter, interview_date = EXCLUDED.interview_date, deleted_at = NULL
      WHERE job_applications.deleted_at IS NULL OR EXCLUDED.saved_at > job_applications.deleted_at`;
  }
}

export async function deleteApplication(userId: string, id: string): Promise<void> {
  await ensureJobApplications();
  await sql()`UPDATE job_applications SET deleted_at = ${new Date().toISOString()} WHERE user_id = ${userId} AND id = ${id}`;
}
