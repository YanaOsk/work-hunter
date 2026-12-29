import { describe, it, expect } from "vitest";
import { assignEvents, tellStory, type RawEvent } from "@/lib/userStory";
import type { JourneyFacts } from "@/lib/userJourney";

const at = (hms: string) => `2026-12-29T${hms}.000Z`;
const ev = (hms: string, path: string, click?: string, x: Partial<RawEvent> = {}): RawEvent => ({
  sessionId: "s1", userEmail: null, type: click ? "event" : "pageview", path, label: click ? `[${path}] ${click}` : null, referrer: null, at: at(hms), ...x,
});
const facts = (x: Partial<JourneyFacts> = {}): JourneyFacts => ({
  name: "נועם", email: "noam@example.com", provider: "email", createdAt: at("18:18:35"),
  visits: null, cvs: null, scout: null, advisor: null, tracker: null, orders: [], ...x,
});

describe("סיכום במילים", () => {
  it("מספר את כל המסלול לפי הסדר", () => {
    const events = [
      ev("18:15:35", "/", undefined, { referrer: "https://www.youtube.com/" }),
      ev("18:15:52", "/", "💼 למצוא עבודה"),
      ev("18:16:49", "/auth/signin", "המשך עם Google"),
      ev("18:18:35", "/auth/signin", "יצירת חשבון"),
      ev("18:20:27", "/", "מנתחים את הפרופיל שלכם..."),
      ev("18:20:39", "/", "עד 3 שנים"), ev("18:20:45", "/", "מרכז בלבד"), ev("18:20:57", "/", "12K-15K"),
      ev("18:21:14", "/", "הבנתי הכל! בואו נתחיל בחיפוש 🚀"),
      ev("18:21:32", "/", "מרחוק בלבד"), ev("18:21:33", "/", "התאמה 80%+"), ev("18:21:56", "/", "נקה סינון"),
      ev("18:22:31", "/advisor"), ev("18:23:04", "/advisor", "בואו נתחיל ←"),
      ev("18:25:00", "/advisor", "התנתק/י"), ev("18:25:03", "/auth/signin"),
    ];
    expect(tellStory(facts({
      scout: { count: 1, jobs: 0, searches: 1, first: at("18:20:33"), last: at("18:20:33") },
      advisor: { stage: "direction", first: "", last: at("18:24:48"), messages: 0 },
    }), events)).toEqual([
      "הגיע מיוטיוב. ניסה להיכנס עם גוגל. נרשם עם מייל, 3 דקות אחרי שנכנס לאתר.",
      "דיבר עם הסקאוט וענה: עד 3 שנים, מרכז בלבד, 12K-15K. ⚠️ החיפוש הסתיים בלי משרות. במסך התוצאות לחץ 3 פעמים על הסינונים.",
      "נכנס ליועץ ה-AI, סיים את האבחון והגיע לשלב: בחירת כיוון.",
      "התנתק מהחשבון. הדבר האחרון שנרשם: עמוד ההתחברות.",
      "היה באתר כ-9 דקות.",
    ]);
  });

  it("מי שנרשם ולא עשה כלום", () => {
    expect(tellStory(facts({ provider: "google" }), [])).toEqual(["נרשם עם גוגל.", "מאז לא עשה כלום באתר."]);
  });

  it("קורות חיים, מחירים ותשלום שלא הושלם", () => {
    const s = tellStory(facts({
      cvs: { count: 1, first: at("18:30:00"), last: at("18:30:00") },
      orders: [{ plan: "monthly", status: "pending", createdAt: at("18:40:00"), paidAt: null }],
    }), []);
    expect(s).toEqual(["נרשם עם מייל.", "בנה קורות חיים ושמר אותם.", "הגיע לתשלום ולא סיים."]);
  });
});

describe("שיוך אירועים", () => {
  const u = (email: string, hms: string) => ({ email, createdAt: at(hms) });

  it("מכשיר יחיד בעמוד ההרשמה ברגע ההרשמה שייך לנרשם, כולל מה שעשה לפני", () => {
    const m = assignEvents([ev("18:10:00", "/"), ev("18:18:30", "/auth/signin", "יצירת חשבון")], [u("noam@example.com", "18:18:35")]);
    expect(m.get("noam@example.com")?.length).toBe(2);
  });

  it("שני מכשירים באותו רגע: לא מנחשים", () => {
    const m = assignEvents([ev("18:18:30", "/auth/signin"), ev("18:18:31", "/auth/signin", undefined, { sessionId: "s2" })], [u("noam@example.com", "18:18:35")]);
    expect(m.size).toBe(0);
  });

  it("מכשיר של שני משתמשים: רק מה שנעשה בזמן שהיו מחוברים", () => {
    const m = assignEvents([
      ev("10:00:00", "/", undefined, { userEmail: "a@example.com" }), ev("11:00:00", "/", undefined, { userEmail: "B@example.com" }), ev("12:00:00", "/contact"),
    ], []);
    expect([m.get("a@example.com")?.length, m.get("b@example.com")?.length]).toEqual([1, 1]);
  });
});
