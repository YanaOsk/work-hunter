import { sql } from "./db";
import { SCOUT_CREDIT_JOBS, type ProductId } from "./plans";

export { SCOUT_CREDIT_JOBS };

/**
 * What one-time purchases unlock, per user:
 * - scout: number of Scout searches whose results can be opened (up to SCOUT_CREDIT_JOBS jobs each)
 * - cv_until: CV PDF downloads are open until this date
 * - advisor_until: the full advisor summary, tools and chat are open until this date
 */
export interface Credits {
  scout: number;
  cvUntil: string | null;
  advisorUntil: string | null;
}

const DAY = 24 * 3600 * 1000;

const GRANTS: Record<ProductId, { scout?: number; cvDays?: number; advisorDays?: number }> = {
  scout_single: { scout: 1 },
  cv_single: { cvDays: 30 },
  advisor_full: { advisorDays: 14 },
  job_pack: { scout: 2, cvDays: 30, advisorDays: 14 },
};

async function ensureTable() {
  const db = sql();
  await db`
    CREATE TABLE IF NOT EXISTS user_credits (
      user_email     TEXT PRIMARY KEY,
      scout          INTEGER NOT NULL DEFAULT 0,
      cv_until       TIMESTAMPTZ,
      advisor_until  TIMESTAMPTZ,
      updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `;
  return db;
}

export async function getCredits(userEmail: string): Promise<Credits> {
  const db = await ensureTable();
  const rows = await db`
    SELECT scout, cv_until, advisor_until FROM user_credits WHERE user_email = ${userEmail.toLowerCase()}
  `;
  if (rows.length === 0) return { scout: 0, cvUntil: null, advisorUntil: null };
  const r = rows[0];
  const iso = (d: unknown) => (d ? new Date(d as string).toISOString() : null);
  return { scout: Number(r.scout) || 0, cvUntil: iso(r.cv_until), advisorUntil: iso(r.advisor_until) };
}

/** Adds what a product grants. Time-based access extends from the later of now or the current end date. */
export async function grantProduct(userEmail: string, product: ProductId): Promise<void> {
  const g = GRANTS[product];
  const db = await ensureTable();
  const email = userEmail.toLowerCase();
  const cvMs = (g.cvDays ?? 0) * DAY;
  const advMs = (g.advisorDays ?? 0) * DAY;
  await db`
    INSERT INTO user_credits (user_email, scout, cv_until, advisor_until)
    VALUES (
      ${email},
      ${g.scout ?? 0},
      ${cvMs ? new Date(Date.now() + cvMs).toISOString() : null},
      ${advMs ? new Date(Date.now() + advMs).toISOString() : null}
    )
    ON CONFLICT (user_email) DO UPDATE SET
      scout = user_credits.scout + ${g.scout ?? 0},
      cv_until = CASE WHEN ${cvMs > 0}::boolean
        THEN GREATEST(COALESCE(user_credits.cv_until, now()), now()) + make_interval(secs => ${cvMs / 1000}::double precision)
        ELSE user_credits.cv_until END,
      advisor_until = CASE WHEN ${advMs > 0}::boolean
        THEN GREATEST(COALESCE(user_credits.advisor_until, now()), now()) + make_interval(secs => ${advMs / 1000}::double precision)
        ELSE user_credits.advisor_until END,
      updated_at = now()
  `;
}

/** Uses one Scout credit. Atomic: returns false when none are left. */
export async function spendScoutCredit(userEmail: string): Promise<boolean> {
  const db = await ensureTable();
  const rows = await db`
    UPDATE user_credits SET scout = scout - 1, updated_at = now()
    WHERE user_email = ${userEmail.toLowerCase()} AND scout > 0
    RETURNING scout
  `;
  return rows.length > 0;
}

export function isActive(until: string | null): boolean {
  return !!until && new Date(until).getTime() > Date.now();
}
