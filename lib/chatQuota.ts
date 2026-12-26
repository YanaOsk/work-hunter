import { sql } from "./db";
import { getSubscription } from "./subscriptions";
import { getCredits, isActive } from "./credits";
import { FREE_CHAT_DAILY_LIMIT } from "./plans";
import { hasFreeAccess } from "./access";

export { FREE_CHAT_DAILY_LIMIT };

const ADMIN_EMAIL = "yanaoskin35@gmail.com";

/** Start of the current day in Israel, as a UTC ISO string (advisor_chat_log.created_at is ISO text in UTC). */
export function israelDayStartIso(now = new Date()): string {
  const tz = "Asia/Jerusalem";
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" })
      .formatToParts(now)
      .map((p) => [p.type, p.value]),
  );
  const offsetName = new Intl.DateTimeFormat("en-US", { timeZone: tz, timeZoneName: "shortOffset" })
    .formatToParts(now)
    .find((p) => p.type === "timeZoneName")?.value ?? "GMT+2";
  const m = offsetName.match(/GMT([+-])(\d{1,2})(?::(\d{2}))?/);
  const sign = m?.[1] === "-" ? -1 : 1;
  const offsetMin = m ? sign * (Number(m[2]) * 60 + Number(m[3] ?? 0)) : 120;
  const midnightUtc = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day)) - offsetMin * 60_000;
  return new Date(midnightUtc).toISOString();
}

/** True when chat is unlimited: admin, an active plan, or a one-time advisor purchase still in its 14 days. */
export async function hasUnlimitedChat(userEmail: string): Promise<boolean> {
  if (userEmail.toLowerCase() === ADMIN_EMAIL || hasFreeAccess(userEmail)) return true;
  try {
    const sub = await getSubscription(userEmail);
    if (sub && !sub.isExpired && sub.plan && sub.plan !== "free") return true;
  } catch { /* fall through to credits */ }
  try {
    const c = await getCredits(userEmail);
    if (isActive(c.advisorUntil)) return true;
  } catch { /* treat as free */ }
  return false;
}

let chatLogReady: Promise<void> | null = null;
/** Same schema as app/api/init-db. The table was missing in production, so make sure it exists. */
export function ensureChatLogTable(): Promise<void> {
  if (!chatLogReady) {
    chatLogReady = (async () => {
      const db = sql();
      await db`
        CREATE TABLE IF NOT EXISTS advisor_chat_log (
          id SERIAL PRIMARY KEY,
          user_email TEXT NOT NULL,
          created_at TEXT NOT NULL,
          user_message TEXT NOT NULL,
          advisor_response TEXT NOT NULL,
          context JSONB NOT NULL DEFAULT '{}',
          message_index INTEGER NOT NULL DEFAULT 0
        )
      `;
      await db`CREATE INDEX IF NOT EXISTS idx_advisor_chat_log_email ON advisor_chat_log(user_email)`;
      await db`CREATE INDEX IF NOT EXISTS idx_advisor_chat_log_created ON advisor_chat_log(created_at)`;
    })().catch((e) => { chatLogReady = null; throw e; });
  }
  return chatLogReady;
}

export async function countTodayMessages(userEmail: string): Promise<number> {
  await ensureChatLogTable();
  const db = sql();
  const rows = await db`
    SELECT COUNT(*)::int AS n FROM advisor_chat_log
    WHERE user_email = ${userEmail} AND created_at >= ${israelDayStartIso()}
  `;
  return Number(rows[0]?.n) || 0;
}

export interface ChatQuota {
  unlimited: boolean;
  limit: number;
  used: number;
  remaining: number;
}

export async function getChatQuota(userEmail: string): Promise<ChatQuota> {
  if (await hasUnlimitedChat(userEmail)) {
    return { unlimited: true, limit: FREE_CHAT_DAILY_LIMIT, used: 0, remaining: FREE_CHAT_DAILY_LIMIT };
  }
  const used = await countTodayMessages(userEmail);
  return { unlimited: false, limit: FREE_CHAT_DAILY_LIMIT, used, remaining: Math.max(0, FREE_CHAT_DAILY_LIMIT - used) };
}
