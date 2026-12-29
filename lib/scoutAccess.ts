import { sql } from "./db";
import { hasFreeAccess } from "./access";
import { getSubscription } from "./subscriptions";

/**
 * מי רשאי לראות משרות שהסקאוט מצא: מנוי פעיל, או מי שקנה פעם שיחת סקאוט (יאנה, 29.12.2026).
 * הבדיקה בשרת, כדי שמשרות נעולות לא יגיעו לדפדפן דרך שיחות שמורות או שליחה במייל.
 */
export async function canSeeJobs(email: string): Promise<boolean> {
  if (hasFreeAccess(email)) return true;
  const sub = await getSubscription(email);
  if (sub && !sub.isExpired && sub.plan !== "free") return true;
  try {
    const rows = await sql()`
      SELECT 1 FROM payment_orders
      WHERE user_email = ${email.toLowerCase()} AND status = 'paid' AND plan IN ('scout_single', 'job_pack') LIMIT 1`;
    return rows.length > 0;
  } catch (err) {
    if ((err as { code?: string })?.code === "42P01") return false; // עוד לא היה אף תשלום
    throw err;
  }
}

/** מוריד את המשרות משיחה נעולה ומשאיר רק כמה נמצאו. */
export function lockJobs<T extends { jobs: unknown[] }>(conv: T, allowed: boolean): T & { jobsLocked?: number } {
  return allowed || conv.jobs.length === 0 ? conv : { ...conv, jobs: [], jobsLocked: conv.jobs.length };
}
