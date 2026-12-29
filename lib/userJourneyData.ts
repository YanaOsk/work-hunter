import { sql } from "./db";
import { getAllUsers } from "./users";
import { hasFreeAccess } from "./access";
import { ensureUserEmailColumn } from "./analytics";
import { buildJourney, clickLabel, pageLabel, summarize, type JourneyFacts } from "./userJourney";

type Row = Record<string, unknown>;
const iso = (v: unknown): string => {
  const d = new Date(v as string | Date);
  return isNaN(d.getTime()) ? "" : d.toISOString();
};
const n = (v: unknown) => Number(v ?? 0);

/** טבלה שעוד לא נוצרה (למשל תשלומים, לפני התשלום הראשון) לא מפילה את כל הדוח. שגיאה אחרת כן. */
async function rows(q: PromiseLike<unknown>): Promise<Row[]> {
  try {
    return (await q) as Row[];
  } catch (err) {
    if ((err as { code?: string })?.code === "42P01") return [];
    throw err;
  }
}

/**
 * משייך למשתמש גם את מה שנעשה מאותו מכשיר לפני שהתחבר.
 * אירוע אנונימי משויך רק כשהמכשיר שייך למשתמש אחד בלבד.
 */
export const DEVICE_OWNERS = `
  SELECT session_id, MIN(user_email) AS email FROM analytics_events
  WHERE user_email IS NOT NULL AND session_id <> 'anon'
  GROUP BY session_id HAVING COUNT(DISTINCT user_email) = 1`;

export const VISITS_SQL = `
  WITH own AS (${DEVICE_OWNERS}),
  ev AS (
    SELECT COALESCE(e.user_email, own.email) AS email, e.id, e.type, e.path, e.label, e.timestamp
    FROM analytics_events e LEFT JOIN own ON own.session_id = e.session_id
  )
  SELECT email, COUNT(DISTINCT LEFT(timestamp, 10)) AS days, COUNT(*) FILTER (WHERE type = 'event') AS clicks,
         MIN(timestamp) AS first, MAX(timestamp) AS last,
         (ARRAY_AGG(path ORDER BY timestamp DESC, id DESC))[1] AS last_path,
         (ARRAY_AGG(CASE WHEN type = 'event' THEN label END ORDER BY timestamp DESC, id DESC))[1] AS last_click
  FROM ev WHERE email IS NOT NULL GROUP BY email`;

export const TIMELINE_SQL = `
  WITH own AS (${DEVICE_OWNERS})
  SELECT e.type, e.path, e.label, e.event, e.timestamp
  FROM analytics_events e LEFT JOIN own ON own.session_id = e.session_id
  WHERE COALESCE(e.user_email, own.email) = $1
  ORDER BY e.timestamp DESC, e.id DESC LIMIT 200`;

export async function getUserJourneys() {
  await ensureUserEmailColumn();
  const db = sql();
  const [users, visits, cvs, scout, advisor, chat, tracker, orders] = await Promise.all([
    getAllUsers(),
    rows(db.query(VISITS_SQL)),
    rows(db`SELECT LOWER(user_id) AS email, COUNT(*) AS count, MIN(created_at) AS first, MAX(updated_at) AS last FROM cvs GROUP BY 1`),
    rows(db`SELECT LOWER(user_id) AS email, COUNT(*) AS count, SUM(jsonb_array_length(jobs)) AS jobs, COUNT(*) FILTER (WHERE COALESCE(search_context, '') <> '') AS searches, MIN(created_at) AS first, MAX(created_at) AS last FROM conversations GROUP BY 1`),
    // השלב ביועץ נשמר בפרופיל (הטבלה advisor_sessions לא קיימת באתר החי)
    rows(db`SELECT LOWER(email) AS email, advisor_current_stage AS stage, updated_at AS last FROM user_meta WHERE advisor_current_stage IS NOT NULL`),
    rows(db`SELECT LOWER(user_email) AS email, COUNT(*) AS count FROM advisor_chat_log GROUP BY 1`),
    rows(db`
      SELECT LOWER(user_id) AS email, COUNT(*) AS saved, COUNT(*) FILTER (WHERE status <> 'saved') AS applied,
             COUNT(*) FILTER (WHERE status = 'interview') AS interview, MIN(saved_at) AS first
      FROM job_applications GROUP BY 1`),
    rows(db`SELECT LOWER(user_email) AS email, plan, status, created_at, paid_at FROM payment_orders`),
  ]);

  const by = (list: Row[]) => new Map(list.map((r) => [String(r.email).toLowerCase(), r]));
  const V = by(visits), C = by(cvs), S = by(scout), A = by(advisor), M = by(chat), T = by(tracker);

  const journeys = users
    .filter((u) => !hasFreeAccess(u.email))
    .map((u) => {
      const k = u.email.toLowerCase();
      const v = V.get(k), c = C.get(k), s = S.get(k), a = A.get(k), t = T.get(k);
      const facts: JourneyFacts = {
        name: u.name, email: u.email, provider: u.provider, createdAt: iso(u.createdAt),
        visits: v ? { days: n(v.days), clicks: n(v.clicks), first: iso(v.first), last: iso(v.last), lastPath: String(v.last_path), lastClick: clickLabel(v.last_click as string | null) } : null,
        cvs: c ? { count: n(c.count), first: iso(c.first), last: iso(c.last) } : null,
        scout: s ? { count: n(s.count), jobs: n(s.jobs), searches: n(s.searches), first: iso(s.first), last: iso(s.last) } : null,
        advisor: a ? { stage: (a.stage as string) ?? null, first: "", last: iso(a.last), messages: n(M.get(k)?.count) } : null,
        tracker: t ? { saved: n(t.saved), applied: n(t.applied), interview: n(t.interview), first: iso(t.first) } : null,
        orders: orders.filter((o) => o.email === k).map((o) => ({
          plan: String(o.plan), status: String(o.status), createdAt: iso(o.created_at), paidAt: o.paid_at ? iso(o.paid_at) : null,
        })),
      };
      return buildJourney(facts);
    })
    .sort((x, y) => y.lastActivity.localeCompare(x.lastActivity));

  return { summary: summarize(journeys), journeys };
}

export interface TimelineItem { at: string; page: string; click: string | null }

/** הצעדים האחרונים של משתמש אחד, מהחדש לישן: עמודים שנפתחו וכפתורים שנלחצו. */
export async function getUserTimeline(email: string): Promise<TimelineItem[]> {
  await ensureUserEmailColumn();
  const list = await rows(sql().query(TIMELINE_SQL, [email.toLowerCase()]));
  return list.map((r) => ({
    at: iso(r.timestamp),
    page: pageLabel(String(r.path)),
    click: r.type === "event" ? clickLabel(r.label as string | null) ?? String(r.event ?? "") : null,
  }));
}
