/**
 * מסלול המשתמש: מה כל נרשם עשה באתר, ואיפה הוא עצר (יאנה, 29.12.2026).
 * הקובץ הזה הוא לוגיקה בלבד, בלי מסד נתונים. השאילתות ב-userJourneyData.ts.
 * לא נכנס לכאן תוכן אישי: לא טקסט של שיחות ולא תוכן של קורות חיים, רק מה נעשה ומתי.
 */

/** אחרי כמה ימים בלי פעילות נחשב שהמשתמש פרש. */
export const QUIET_DAYS = 7;
const DAY = 86_400_000;

export interface JourneyFacts {
  name: string;
  email: string;
  provider: string;
  createdAt: string;
  /** מתוך המעקב באתר. null = אין עדיין תיעוד כניסות של המשתמש הזה. */
  visits: { days: number; clicks: number; first: string; last: string; lastPath: string; lastClick: string | null } | null;
  cvs: { count: number; first: string; last: string } | null;
  /** searches = חיפושים שרצו עד הסוף; jobs = משרות שנשמרו מהם */
  scout: { count: number; jobs: number; searches: number; first: string; last: string } | null;
  advisor: { stage: string | null; first: string; last: string; messages: number } | null;
  tracker: { saved: number; applied: number; interview: number; first: string } | null;
  orders: { plan: string; status: string; createdAt: string; paidAt: string | null }[];
}

export type JourneyStatus = "paid" | "active" | "quiet" | "never";

export interface JourneyStep {
  key: string;
  label: string;
  done: boolean;
  detail?: string;
  at?: string;
}

export interface Journey {
  name: string;
  email: string;
  provider: string;
  createdAt: string;
  status: JourneyStatus;
  lastActivity: string;
  daysQuiet: number;
  steps: JourneyStep[];
  /** איפה עצר, או איפה נמצא עכשיו אם הוא עדיין פעיל */
  stoppedAt: string;
  /** false = המידע רק ממה שנשמר בחשבון, בלי עמודים ולחיצות */
  tracked: boolean;
}

export const STAGE_HE: Record<string, string> = {
  diagnosis: "אבחון",
  direction: "בחירת כיוון",
  cv: "קורות חיים",
  linkedin: "לינקדאין",
  strategy: "תוכנית פעולה",
  done: "סיום הייעוץ",
};

const PAGES: [RegExp, string][] = [
  [/^\/$/, "דף הבית והסקאוט"],
  [/^\/advisor/, "יועץ ה-AI"],
  [/^\/cv-builder/, "בניית קורות חיים"],
  [/^\/cv-examples/, "דוגמאות לקורות חיים"],
  [/^\/conversations/, "תוצאות של הסקאוט"],
  [/^\/tracker/, "מעקב הגשות"],
  [/^\/pricing/, "עמוד המחירים"],
  [/^\/checkout/, "עמוד התשלום"],
  [/^\/library\/access/, "הספרייה שנרכשה"],
  [/^\/library/, "ספריית המדריכים"],
  [/^\/auth\/signin/, "עמוד ההתחברות"],
  [/^\/auth/, "הרשמה והתחברות"],
  [/^\/profile/, "הפרופיל"],
  [/^\/settings/, "הגדרות"],
  [/^\/subscription/, "המנוי שלי"],
  [/^\/reviews/, "ביקורות"],
  [/^\/contact/, "צור קשר"],
];

export function pageLabel(path: string): string {
  return PAGES.find(([re]) => re.test(path))?.[1] ?? path;
}

/** הלחיצות נשמרות בצורה "[/עמוד] טקסט הכפתור". כאן נשאר רק הטקסט. */
export function clickLabel(label: string | null | undefined): string | null {
  const t = (label ?? "").replace(/^\[[^\]]*\]\s*/, "").trim();
  return t || null;
}

const time = (s?: string | null) => (s ? new Date(s).getTime() || 0 : 0);

export function buildJourney(f: JourneyFacts, now = Date.now()): Journey {
  const paid = f.orders.find((o) => o.status === "paid");
  const lastOrder = [...f.orders].sort((a, b) => time(b.createdAt) - time(a.createdAt))[0];

  const steps: JourneyStep[] = [
    { key: "signup", label: "נרשם", done: true, at: f.createdAt, detail: f.provider === "google" ? "עם גוגל" : "עם מייל" },
    { key: "advisor", label: "יועץ ה-AI", done: !!f.advisor, at: f.advisor?.first,
      detail: f.advisor ? [f.advisor.stage && `הגיע לשלב: ${STAGE_HE[f.advisor.stage] ?? f.advisor.stage}`, f.advisor.messages > 0 && `${f.advisor.messages} הודעות`].filter(Boolean).join(", ") : undefined },
    { key: "cv", label: "שמר קורות חיים", done: !!f.cvs, at: f.cvs?.first, detail: f.cvs && f.cvs.count > 1 ? `${f.cvs.count} גרסאות` : undefined },
    { key: "scout", label: "חיפש עם הסקאוט", done: !!f.scout, at: f.scout?.first,
      detail: f.scout ? `${f.scout.count === 1 ? "שיחה אחת" : `${f.scout.count} שיחות`}, ${f.scout.jobs ? `${f.scout.jobs} משרות` : f.scout.searches ? "החיפוש הסתיים בלי משרות" : "בלי חיפוש עד הסוף"}` : undefined },
    { key: "saved", label: "שמר משרה", done: !!f.tracker, at: f.tracker?.first, detail: f.tracker ? `${f.tracker.saved} משרות` : undefined },
    { key: "applied", label: "סימן שהגיש", done: !!f.tracker?.applied, detail: f.tracker?.applied ? `${f.tracker.applied} הגשות${f.tracker.interview ? `, ${f.tracker.interview} ראיונות` : ""}` : undefined },
    { key: "checkout", label: "הגיע לתשלום", done: f.orders.length > 0, at: lastOrder?.createdAt },
    { key: "paid", label: "שילם", done: !!paid, at: paid?.paidAt ?? undefined },
  ];

  // כל הפעולות שיש להן תאריך, מהאחרונה לראשונה
  const marks = [
    { t: time(f.advisor?.last), text: `ביועץ ה-AI${f.advisor?.stage ? `, בשלב ${STAGE_HE[f.advisor.stage] ?? f.advisor.stage}` : ""}` },
    { t: time(f.cvs?.last), text: "אחרי ששמר קורות חיים" },
    { t: time(f.scout?.last), text: f.scout?.jobs ? "אחרי שקיבל משרות מהסקאוט" : f.scout?.searches ? "אחרי חיפוש שהסתיים בלי משרות" : "בשיחה עם הסקאוט, לפני שקיבל משרות" },
    { t: time(f.tracker?.first), text: "במעקב ההגשות" },
  ].filter((m) => m.t > 0).sort((a, b) => b.t - a.t);

  const last = Math.max(time(f.createdAt), time(f.visits?.last), marks[0]?.t ?? 0, time(lastOrder?.createdAt), time(paid?.paidAt));
  const daysQuiet = Math.max(0, Math.floor((now - last) / DAY));
  const didSomething = steps.slice(1).some((s) => s.done);

  let stoppedAt: string;
  const openOrder = lastOrder && lastOrder.status !== "paid" && !(paid && time(paid.paidAt) > time(lastOrder.createdAt));
  if (openOrder && last - time(lastOrder.createdAt) < DAY) {
    stoppedAt = "בתשלום: התחיל ולא סיים";
  } else if (f.visits && time(f.visits.last) >= (marks[0]?.t ?? 0) - 60_000) {
    const c = f.visits.lastClick;
    stoppedAt = `${pageLabel(f.visits.lastPath)}${c ? `. לחיצה אחרונה: "${c}"` : ""}`;
  } else if (marks[0]) {
    stoppedAt = marks[0].text;
  } else {
    stoppedAt = "מיד אחרי ההרשמה";
  }

  const status: JourneyStatus = paid ? "paid" : daysQuiet < QUIET_DAYS ? "active" : didSomething ? "quiet" : "never";
  return {
    name: f.name, email: f.email, provider: f.provider, createdAt: f.createdAt,
    status, lastActivity: new Date(last).toISOString(), daysQuiet, steps, stoppedAt, tracked: !!f.visits,
  };
}

export interface JourneySummary {
  total: number;
  byStatus: Record<JourneyStatus, number>;
  funnel: { key: string; label: string; count: number }[];
  /** איפה עצרו מי שפרשו, מהנפוץ לנדיר */
  dropOff: { place: string; count: number }[];
}

export function summarize(list: Journey[]): JourneySummary {
  const byStatus: Record<JourneyStatus, number> = { paid: 0, active: 0, quiet: 0, never: 0 };
  const places = new Map<string, number>();
  for (const j of list) {
    byStatus[j.status]++;
    if (j.status === "quiet" || j.status === "never") {
      const place = j.stoppedAt.split(". לחיצה אחרונה")[0];
      places.set(place, (places.get(place) ?? 0) + 1);
    }
  }
  const labels = list[0]?.steps ?? [];
  return {
    total: list.length,
    byStatus,
    funnel: labels.map((s, i) => ({ key: s.key, label: s.label, count: list.filter((j) => j.steps[i].done).length })),
    dropOff: [...places].map(([place, count]) => ({ place, count })).sort((a, b) => b.count - a.count).slice(0, 8),
  };
}
