/**
 * סיכום במילים לכל משתמש במסך הניהול (יאנה, 29.12.2026): מאיפה הגיע, מה עשה, ומה היה הדבר האחרון.
 * נכתב לבד מתוך הפעולות שנרשמו, בלי AI ובלי עלות. לוגיקה בלבד, בלי מסד נתונים.
 */
import { STAGE_HE, clickLabel, pageLabel, type JourneyFacts } from "./userJourney";

export interface RawEvent {
  sessionId: string;
  userEmail: string | null;
  type: string;
  path: string;
  label: string | null;
  referrer: string | null;
  at: string;
}

const MIN = 60_000;
const ms = (s: string) => new Date(s).getTime() || 0;

/**
 * למי שייך כל אירוע:
 * 1. אירוע שנרשם כשהמשתמש מחובר.
 * 2. אירוע אנונימי ממכשיר ששייך למשתמש אחד בלבד (למשל לפני שהתחבר).
 * 3. מכשיר אנונימי שהיה היחיד בעמוד ההרשמה ברגע שהמשתמש נרשם (למי שנרשם לפני שהמעקב קושר לחשבון).
 * מכשיר ששייך ליותר ממשתמש אחד לא משויך לאף אחד.
 */
export function assignEvents(events: RawEvent[], users: { email: string; createdAt: string }[]): Map<string, RawEvent[]> {
  const owners = new Map<string, Set<string>>();
  for (const e of events) {
    if (!e.userEmail || e.sessionId === "anon") continue;
    if (!owners.has(e.sessionId)) owners.set(e.sessionId, new Set());
    owners.get(e.sessionId)!.add(e.userEmail.toLowerCase());
  }

  const guesses = new Map<string, Set<string>>();
  const signups = events.filter((e) => e.sessionId !== "anon" && e.path.startsWith("/auth/signin") && !owners.has(e.sessionId));
  for (const u of users) {
    const t = ms(u.createdAt);
    const near = new Set(signups.filter((e) => ms(e.at) >= t - 2 * MIN && ms(e.at) <= t + MIN).map((e) => e.sessionId));
    if (near.size !== 1) continue;
    const [sid] = near;
    if (!guesses.has(sid)) guesses.set(sid, new Set());
    guesses.get(sid)!.add(u.email.toLowerCase());
  }

  const out = new Map<string, RawEvent[]>();
  for (const e of events) {
    const set = owners.get(e.sessionId) ?? guesses.get(e.sessionId);
    const email = e.userEmail?.toLowerCase() ?? (set?.size === 1 ? [...set][0] : null);
    if (!email) continue;
    if (!out.has(email)) out.set(email, []);
    out.get(email)!.push(e);
  }
  for (const list of out.values()) list.sort((a, b) => ms(a.at) - ms(b.at));
  return out;
}

const SOURCES: [RegExp, string][] = [
  [/youtube|youtu\.be/, "מיוטיוב"], [/instagram/, "מאינסטגרם"], [/facebook|fb\./, "מפייסבוק"], [/tiktok/, "מטיק טוק"],
  [/linkedin|lnkd/, "מלינקדאין"], [/whatsapp|wa\.me/, "מוואטסאפ"], [/google/, "מגוגל"], [/bing|duckduckgo|yahoo/, "ממנוע חיפוש"], [/chatgpt|openai|claude|gemini|perplexity/, "מצ'אט AI"],
];

function source(events: RawEvent[]): string | null {
  const ref = events.find((e) => e.referrer)?.referrer;
  if (!ref) return null;
  let host: string;
  try { host = new URL(ref).hostname; } catch { return null; }
  if (/workhunter|work-hunter|accounts\.google/.test(host)) return null;
  return SOURCES.find(([re]) => re.test(host))?.[1] ?? `מהאתר ${host.replace(/^www\./, "")}`;
}

const FILTERS = /^(מרחוק בלבד|התאמה 80%\+|נקה סינון|חדש ראשון|התאמה הטובה ביותר|שמורים)$/;
const START_SEARCH = /נתחיל בחיפוש/;
const NOT_ANSWER = /למצוא עבודה|למצוא כיוון|איך זה עובד|מנתחים את הפרופיל|חיפוש עבודה|יצירת חשבון|הרשמה|התחבר/;

/** זמן שהייה באתר: הפסקה של יותר מחצי שעה לא נספרת. */
function minutesOnSite(events: RawEvent[]): number {
  let sum = 0;
  for (let i = 1; i < events.length; i++) {
    const gap = ms(events[i].at) - ms(events[i - 1].at);
    if (gap < 30 * MIN) sum += gap;
  }
  return Math.round(sum / MIN);
}

const times = (n: number) => (n === 1 ? "פעם אחת" : n === 2 ? "פעמיים" : `${n} פעמים`);

export function tellStory(f: JourneyFacts, events: RawEvent[]): string[] {
  const created = ms(f.createdAt);
  const clicks = events.filter((e) => e.type === "event").map((e) => ({ t: ms(e.at), path: e.path, text: clickLabel(e.label) ?? "" }));
  const parts: { t: number; text: string }[] = [];

  // הגעה והרשמה
  const from = source(events);
  const before = events.length ? Math.round((created - ms(events[0].at)) / MIN) : 0;
  const triedGoogle = f.provider !== "google" && clicks.some((c) => c.t <= created && /Google/i.test(c.text));
  parts.push({
    t: created,
    text: [
      from && `הגיע ${from}`,
      triedGoogle && "ניסה להיכנס עם גוגל",
      `נרשם עם ${f.provider === "google" ? "גוגל" : "מייל"}${before >= 1 && before < 60 ? `, ${before === 1 ? "דקה" : `${before} דקות`} אחרי שנכנס לאתר` : ""}`,
    ].filter(Boolean).join(". ") + ".",
  });

  // הסקאוט
  const go = clicks.find((c) => START_SEARCH.test(c.text));
  if (go || f.scout) {
    const t = go?.t ?? ms(f.scout!.first);
    const answers = go
      ? clicks.filter((c) => c.t < go.t && c.t > go.t - 15 * MIN && c.t > created && c.path === "/" && c.text.length <= 40 && !NOT_ANSWER.test(c.text) && !FILTERS.test(c.text)).slice(-5).map((c) => c.text)
      : [];
    const filters = clicks.filter((c) => c.t > t && FILTERS.test(c.text)).length;
    let s = `דיבר עם הסקאוט${answers.length ? ` וענה: ${answers.join(", ")}` : ""}.`;
    if (f.scout?.jobs) s += ` החיפוש הביא ${f.scout.jobs === 1 ? "משרה אחת" : `${f.scout.jobs} משרות`}.`;
    else if (f.scout?.searches) s += " ⚠️ החיפוש הסתיים בלי משרות.";
    else s += " לא הגיע לסוף החיפוש.";
    if (filters >= 3) s += ` במסך התוצאות לחץ ${times(filters)} על הסינונים.`;
    parts.push({ t, text: s });
  }

  // היועץ
  const adv = events.find((e) => e.path.startsWith("/advisor"));
  const started = clicks.some((c) => c.path.startsWith("/advisor"));
  if (f.advisor || adv) {
    const stage = f.advisor?.stage;
    let s = "נכנס ליועץ ה-AI";
    if (stage === "done") s += " וסיים את כל השלבים";
    else if (stage && stage !== "diagnosis") s += `, סיים את האבחון והגיע לשלב: ${STAGE_HE[stage] ?? stage}`;
    else if (started || f.advisor) s += ", התחיל את האבחון ולא סיים";
    else s += " ולא התחיל";
    if (f.advisor?.messages) s += `. שלח ${f.advisor.messages === 1 ? "הודעה אחת" : `${f.advisor.messages} הודעות`}`;
    parts.push({ t: adv ? ms(adv.at) : ms(f.advisor!.last), text: s + "." });
  }

  // קורות חיים
  const cvPage = events.find((e) => e.path.startsWith("/cv-builder"));
  if (f.cvs) parts.push({ t: ms(f.cvs.first), text: `בנה קורות חיים ושמר ${f.cvs.count === 1 ? "אותם" : `${f.cvs.count} גרסאות`}.` });
  else if (cvPage) parts.push({ t: ms(cvPage.at), text: "פתח את בניית קורות החיים ולא שמר." });

  // משרות, מחירים, ספרייה, תשלום
  if (f.tracker) parts.push({ t: ms(f.tracker.first), text: `שמר ${f.tracker.saved === 1 ? "משרה אחת" : `${f.tracker.saved} משרות`}${f.tracker.applied ? ` וסימן ${f.tracker.applied === 1 ? "הגשה אחת" : `${f.tracker.applied} הגשות`}` : ""}.` });
  const lib = events.find((e) => /^\/library(\/)?$/.test(e.path));
  if (lib) parts.push({ t: ms(lib.at), text: "הסתכל בספריית המדריכים." });
  const paid = f.orders.find((o) => o.status === "paid");
  const open = f.orders.find((o) => o.status !== "paid");
  const price = events.find((e) => /^\/(pricing|checkout)/.test(e.path));
  if (paid) parts.push({ t: ms(paid.paidAt ?? paid.createdAt), text: "שילם. 🎉" });
  else if (open) parts.push({ t: ms(open.createdAt), text: "הגיע לתשלום ולא סיים." });
  else if (price) parts.push({ t: ms(price.at), text: "ראה את המחירים ולא המשיך לתשלום." });

  const lines = parts.sort((a, b) => a.t - b.t).map((p) => p.text);
  if (lines.length === 1) lines.push("מאז לא עשה כלום באתר.");

  // סוף
  if (events.length) {
    const last = events[events.length - 1];
    const out = clicks.length > 0 && clicks.slice(-3).some((c) => /התנתק/.test(c.text));
    const lastText = last.type === "event" ? `לחיצה על "${clickLabel(last.label) ?? ""}" (${pageLabel(last.path)})` : pageLabel(last.path);
    const min = minutesOnSite(events);
    const days = new Set(events.map((e) => new Date(e.at).toLocaleDateString("he-IL", { timeZone: "Asia/Jerusalem" }))).size;
    lines.push(`${out ? "התנתק מהחשבון. " : ""}הדבר האחרון שנרשם: ${lastText}.`);
    lines.push(`היה באתר ${min < 1 ? "פחות מדקה" : min === 1 ? "כדקה" : `כ-${min} דקות`}${days > 1 ? `, ב-${days} ימים שונים` : ""}.`);
  }
  return lines;
}
