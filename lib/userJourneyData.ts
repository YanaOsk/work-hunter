import { sql } from "./db";
import { getAllUsers } from "./users";
import { hasFreeAccess } from "./access";
import { ensureUserEmailColumn, linkClicksToUsers } from "./analytics";
import { buildJourney, clickLabel, pageLabel, summarize, type Journey, type JourneyFacts } from "./userJourney";
import { assignEvents, tellStory, type RawEvent } from "./userStory";

type Row = Record<string, unknown>;
const iso = (v: unknown): string => {
  const d = new Date(v as string | Date);
  return isNaN(d.getTime()) ? "" : d.toISOString();
};
const n = (v: unknown) => Number(v ?? 0);

/** טבלה שעוד לא נוצרה (למשל מעקב ההגשות) לא מפילה את כל הדוח. שגיאה אחרת כן. */
async function rows(q: PromiseLike<unknown>): Promise<Row[]> {
  try {
    return (await q) as Row[];
  } catch (err) {
    if ((err as { code?: string })?.code === "42P01") return [];
    throw err;
  }
}

/** האירועים האחרונים, משויכים למשתמשים. הכללים לשיוך ב-assignEvents. */
async function eventsByUser(users: { email: string; createdAt: string }[]): Promise<Map<string, RawEvent[]>> {
  if (!linkClicksToUsers()) return new Map();
  await ensureUserEmailColumn();
  const list = await rows(sql()`
    SELECT session_id, user_email, type, path, label, referrer, timestamp
    FROM analytics_events ORDER BY timestamp DESC, id DESC LIMIT 20000`);
  const events: RawEvent[] = list.reverse().map((r) => ({
    sessionId: String(r.session_id), userEmail: (r.user_email as string) ?? null, type: String(r.type), path: String(r.path),
    label: (r.label as string) ?? null, referrer: (r.referrer as string) ?? null, at: iso(r.timestamp),
  }));
  return assignEvents(events, users);
}

export type JourneyWithStory = Journey & { story: string[] };

export async function getUserJourneys() {
  const db = sql();
  // בלי המנהלת ובלי משתמשי הבדיקה האוטומטית של האתר
  const users = (await getAllUsers()).filter((u) => !hasFreeAccess(u.email) && !u.email.toLowerCase().endsWith("@workhunter.dev"));
  const [visits, cvs, scout, advisor, chat, tracker, orders] = await Promise.all([
    eventsByUser(users),
    rows(db`SELECT LOWER(user_id) AS email, COUNT(*) AS count, MIN(created_at) AS first, MAX(updated_at) AS last FROM cvs GROUP BY 1`),
    rows(db`SELECT LOWER(user_id) AS email, COUNT(*) AS count, SUM(jsonb_array_length(jobs)) AS jobs, COUNT(*) FILTER (WHERE COALESCE(search_context, '') <> '') AS searches, MIN(created_at) AS first, MAX(created_at) AS last FROM conversations GROUP BY 1`),
    // השלב ביועץ נשמר בפרופיל (הטבלה advisor_sessions לא קיימת באתר החי)
    rows(db`SELECT LOWER(email) AS email, advisor_current_stage AS stage, updated_at AS last FROM user_meta WHERE advisor_current_stage IS NOT NULL`),
    rows(db`SELECT LOWER(user_email) AS email, COUNT(*) AS count FROM advisor_chat_log GROUP BY 1`),
    rows(db`
      SELECT LOWER(user_id) AS email, COUNT(*) AS saved, COUNT(*) FILTER (WHERE status <> 'saved') AS applied,
             COUNT(*) FILTER (WHERE status = 'interview') AS interview, MIN(saved_at) AS first
      FROM job_applications WHERE deleted_at IS NULL GROUP BY 1`),
    rows(db`SELECT LOWER(user_email) AS email, plan, status, created_at, paid_at FROM payment_orders`),
  ]);

  const by = (list: Row[]) => new Map(list.map((r) => [String(r.email), r]));
  const C = by(cvs), S = by(scout), A = by(advisor), M = by(chat), T = by(tracker);

  const journeys: JourneyWithStory[] = users
    .map((u) => {
      const k = u.email.toLowerCase();
      const ev = visits.get(k) ?? [], c = C.get(k), s = S.get(k), a = A.get(k), t = T.get(k);
      const last = ev[ev.length - 1];
      const facts: JourneyFacts = {
        name: u.name, email: u.email, provider: u.provider, createdAt: iso(u.createdAt),
        visits: last ? {
          days: new Set(ev.map((e) => e.at.slice(0, 10))).size, clicks: ev.filter((e) => e.type === "event").length,
          first: ev[0].at, last: last.at, lastPath: last.path, lastClick: last.type === "event" ? clickLabel(last.label) : null,
        } : null,
        cvs: c ? { count: n(c.count), first: iso(c.first), last: iso(c.last) } : null,
        scout: s ? { count: n(s.count), jobs: n(s.jobs), searches: n(s.searches), first: iso(s.first), last: iso(s.last) } : null,
        advisor: a ? { stage: (a.stage as string) ?? null, first: "", last: iso(a.last), messages: n(M.get(k)?.count) } : null,
        tracker: t ? { saved: n(t.saved), applied: n(t.applied), interview: n(t.interview), first: iso(t.first) } : null,
        orders: orders.filter((o) => o.email === k).map((o) => ({
          plan: String(o.plan), status: String(o.status), createdAt: iso(o.created_at), paidAt: o.paid_at ? iso(o.paid_at) : null,
        })),
      };
      return { ...buildJourney(facts), story: tellStory(facts, ev) };
    })
    .sort((x, y) => y.lastActivity.localeCompare(x.lastActivity));

  return { summary: summarize(journeys), journeys };
}

export interface TimelineItem { at: string; page: string; click: string | null }

/** הצעדים האחרונים של משתמש אחד, מהחדש לישן: עמודים שנפתחו וכפתורים שנלחצו. */
export async function getUserTimeline(email: string): Promise<TimelineItem[]> {
  const list = (await eventsByUser(await getAllUsers())).get(email.toLowerCase()) ?? [];
  return list.slice(-200).reverse().map((e) => ({
    at: e.at,
    page: pageLabel(e.path),
    click: e.type === "event" ? clickLabel(e.label) ?? "כפתור" : null,
  }));
}
