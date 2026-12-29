import { sql } from "./db";

export interface AnalyticsEvent {
  type: "pageview" | "event";
  path: string;
  event?: string;
  label?: string;
  sessionId: string;
  country?: string;
  countryCode?: string;
  region?: string;
  city?: string;
  referrer?: string;
  timestamp: string;
  isNewSession?: boolean;
  /** המשתמש המחובר, אם יש. נקבע בשרת לפי ההתחברות, אף פעם לא לפי מה שהדפדפן שולח. */
  userEmail?: string;
}

/**
 * האם לקשר עמודים ולחיצות לשם המשתמש. כבוי עד שהמשפט המתאים מופיע בעמוד הפרטיות (דביר מאשר את הנוסח).
 * להפעלה: משתנה הסביבה USER_CLICK_TRACKING=1.
 */
export const linkClicksToUsers = () => process.env.USER_CLICK_TRACKING === "1";

let columnReady: Promise<unknown> | null = null;
/** מוסיף פעם אחת את העמודה שמקשרת אירוע למשתמש (למעקב "מה עשו המשתמשים"). */
export function ensureUserEmailColumn() {
  columnReady ??= (async () => {
    const db = sql();
    await db`ALTER TABLE analytics_events ADD COLUMN IF NOT EXISTS user_email TEXT`;
    await db`CREATE INDEX IF NOT EXISTS idx_analytics_user ON analytics_events(user_email)`;
  })().catch((err) => { columnReady = null; throw err; });
  return columnReady;
}

/**
 * מכשירים שלא נספרים בסטטיסטיקה (יאנה, 28.12.2026): כל מכשיר שהמנהלת נכנסה ממנו
 * מסומן לפי מזהה הסשן שלו, וכל הכניסות ממנו לא נספרות — גם כשהיא לא מחוברת.
 */
async function ensureExcludedTable() {
  const db = sql();
  await db`CREATE TABLE IF NOT EXISTS analytics_excluded (session_id TEXT PRIMARY KEY, created_at TIMESTAMPTZ NOT NULL DEFAULT now())`;
  return db;
}

/** מסמן את המכשיר כלא-נספר ומוחק את מה שכבר נרשם ממנו. */
export async function excludeSession(sessionId: string) {
  const db = await ensureExcludedTable();
  await db`INSERT INTO analytics_excluded (session_id) VALUES (${sessionId}) ON CONFLICT DO NOTHING`;
  await db`DELETE FROM analytics_events WHERE session_id = ${sessionId}`;
}

export async function isExcludedSession(sessionId: string): Promise<boolean> {
  const db = await ensureExcludedTable();
  const rows = await db`SELECT 1 FROM analytics_excluded WHERE session_id = ${sessionId}`;
  return rows.length > 0;
}

/** איפוס הסטטיסטיקה: מוחק את כל האירועים. רשימת המכשירים המוחרגים נשארת. */
export async function resetAnalytics(): Promise<number> {
  const db = sql();
  const rows = await db`WITH d AS (DELETE FROM analytics_events RETURNING 1) SELECT COUNT(*)::int AS n FROM d`;
  return Number(rows[0]?.n ?? 0);
}

export async function recordEvent(event: AnalyticsEvent) {
  const db = sql();
  if (!linkClicksToUsers() || !event.userEmail) {
    await db`
      INSERT INTO analytics_events
        (type, path, event, label, session_id, country, country_code, region, city, referrer, timestamp, is_new_session)
      VALUES (
        ${event.type}, ${event.path}, ${event.event ?? null}, ${event.label ?? null},
        ${event.sessionId}, ${event.country ?? null}, ${event.countryCode ?? null},
        ${event.region ?? null}, ${event.city ?? null}, ${event.referrer ?? null},
        ${event.timestamp}, ${event.isNewSession ?? null}
      )
    `;
    return;
  }
  await ensureUserEmailColumn();
  await db`
    INSERT INTO analytics_events
      (type, path, event, label, session_id, country, country_code, region, city, referrer, timestamp, is_new_session, user_email)
    VALUES (
      ${event.type}, ${event.path}, ${event.event ?? null}, ${event.label ?? null},
      ${event.sessionId}, ${event.country ?? null}, ${event.countryCode ?? null},
      ${event.region ?? null}, ${event.city ?? null}, ${event.referrer ?? null},
      ${event.timestamp}, ${event.isNewSession ?? null}, ${event.userEmail.toLowerCase()}
    )
  `;
}

export async function getAnalyticsSummary() {
  const db = sql();

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const weekAgo = new Date(today.getTime() - 6 * 86_400_000);
  const todayStr = today.toISOString();
  const weekAgoStr = weekAgo.toISOString();

  const [
    totalPageviewsRes,
    allSessionsRes,
    todaySessionsRes,
    weekSessionsRes,
    topPagesRes,
    topCountriesRes,
    israelCitiesRes,
    topEventsRes,
    dailyStatsRes,
    topReferrersRes,
  ] = await Promise.all([
    db`SELECT COUNT(*) AS cnt FROM analytics_events WHERE type = 'pageview'`,

    db`SELECT COUNT(DISTINCT session_id) AS cnt FROM analytics_events`,

    db`SELECT COUNT(DISTINCT session_id) AS cnt FROM analytics_events WHERE type = 'pageview' AND timestamp >= ${todayStr}`,

    db`SELECT COUNT(DISTINCT session_id) AS cnt FROM analytics_events WHERE type = 'pageview' AND timestamp >= ${weekAgoStr}`,

    db`
      SELECT path, COUNT(*) AS views, COUNT(DISTINCT session_id) AS visitors
      FROM analytics_events WHERE type = 'pageview'
      GROUP BY path ORDER BY views DESC LIMIT 12
    `,

    db`
      SELECT country, country_code AS "countryCode", COUNT(DISTINCT session_id) AS visitors
      FROM analytics_events
      WHERE type = 'pageview' AND country IS NOT NULL AND country != '' AND country != 'Local'
      GROUP BY country, country_code ORDER BY visitors DESC LIMIT 15
    `,

    db`
      SELECT city, COUNT(DISTINCT session_id) AS visitors
      FROM analytics_events
      WHERE type = 'pageview' AND country_code = 'IL' AND city IS NOT NULL AND city != ''
      GROUP BY city ORDER BY visitors DESC LIMIT 12
    `,

    db`
      SELECT event, label, COUNT(*) AS count
      FROM analytics_events WHERE type = 'event'
      GROUP BY event, label ORDER BY count DESC LIMIT 20
    `,

    db`
      SELECT LEFT(timestamp, 10) AS date, COUNT(DISTINCT session_id) AS visitors, COUNT(*) AS views
      FROM analytics_events
      WHERE type = 'pageview' AND timestamp >= ${weekAgoStr}
      GROUP BY LEFT(timestamp, 10) ORDER BY date ASC
    `,

    db`
      SELECT referrer AS "_id", COUNT(*) AS count
      FROM analytics_events
      WHERE type = 'pageview' AND referrer IS NOT NULL AND referrer != ''
      GROUP BY referrer ORDER BY count DESC LIMIT 8
    `,
  ]);

  return {
    totalPageviews: Number(totalPageviewsRes[0]?.cnt ?? 0),
    totalSessions: Number(allSessionsRes[0]?.cnt ?? 0),
    todaySessions: Number(todaySessionsRes[0]?.cnt ?? 0),
    weekSessions: Number(weekSessionsRes[0]?.cnt ?? 0),
    topPages: topPagesRes,
    topCountries: topCountriesRes,
    israelCities: israelCitiesRes,
    topEvents: topEventsRes,
    dailyStats: dailyStatsRes,
    topReferrers: topReferrersRes,
  };
}
