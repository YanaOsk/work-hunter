import { describe, it, expect } from "vitest";
import { buildJourney, clickLabel, pageLabel, summarize, type JourneyFacts } from "@/lib/userJourney";

const NOW = Date.parse("2026-12-29T10:00:00Z");
const ago = (d: number, min = 0) => new Date(NOW - d * 86_400_000 + min * 60_000).toISOString();
const facts = (x: Partial<JourneyFacts> = {}): JourneyFacts => ({
  name: "מאיה", email: "maya@example.com", provider: "email", createdAt: ago(20),
  visits: null, cvs: null, scout: null, advisor: null, tracker: null, orders: [], ...x,
});
const visit = (last: string, lastPath: string, lastClick: string | null = null) => ({ days: 1, clicks: 1, first: ago(20), last, lastPath, lastClick });

describe("מסלול משתמש", () => {
  it("נרשם ולא עשה כלום", () => {
    const j = buildJourney(facts(), NOW);
    expect(j.status).toBe("never");
    expect(j.stoppedAt).toBe("מיד אחרי ההרשמה");
    expect(j.daysQuiet).toBe(20);
  });

  it("משתמש ותיק בלי מעקב: העצירה נלקחת מהדבר האחרון שנשמר", () => {
    const j = buildJourney(facts({
      cvs: { count: 1, first: ago(19), last: ago(19) },
      advisor: { stage: "direction", first: ago(18), last: ago(15), messages: 4 },
    }), NOW);
    expect(j.status).toBe("quiet");
    expect(j.tracked).toBe(false);
    expect(j.stoppedAt).toBe("ביועץ ה-AI, בשלב בחירת כיוון");
  });

  it("עם מעקב: העמוד והלחיצה האחרונים", () => {
    const j = buildJourney(facts({ visits: visit(ago(9), "/pricing", "חודשי"), cvs: { count: 1, first: ago(10), last: ago(10) } }), NOW);
    expect(j.status).toBe("quiet");
    expect(j.stoppedAt).toBe('עמוד המחירים. לחיצה אחרונה: "חודשי"');
  });

  it("חיפוש שהסתיים בלי משרות מסומן ככה", () => {
    const j = buildJourney(facts({ scout: { count: 1, jobs: 0, searches: 1, first: ago(9), last: ago(9) } }), NOW);
    expect(j.stoppedAt).toBe("אחרי חיפוש שהסתיים בלי משרות");
    expect(j.steps.find((s) => s.key === "scout")?.detail).toBe("שיחה אחת, החיפוש הסתיים בלי משרות");
  });

  it("התחיל תשלום ולא סיים", () => {
    const j = buildJourney(facts({ visits: visit(ago(9, 5), "/checkout"), orders: [{ plan: "monthly", status: "pending", createdAt: ago(9), paidAt: null }] }), NOW);
    expect(j.stoppedAt).toBe("בתשלום: התחיל ולא סיים");
  });

  it("ניסיון שנכשל ואחריו תשלום נחשב ששילם", () => {
    const j = buildJourney(facts({ orders: [
      { plan: "monthly", status: "pending", createdAt: ago(9), paidAt: null },
      { plan: "monthly", status: "paid", createdAt: ago(9, 10), paidAt: ago(9, 12) },
    ] }), NOW);
    expect(j.status).toBe("paid");
    expect(j.stoppedAt).not.toContain("תשלום: התחיל");
  });

  it("פעיל בשבוע האחרון לא נחשב שפרש", () => {
    expect(buildJourney(facts({ visits: visit(ago(6), "/advisor") }), NOW).status).toBe("active");
    expect(buildJourney(facts({ visits: visit(ago(7), "/advisor") }), NOW).status).toBe("never");
  });

  it("סיכום: משפך ומקומות פרישה", () => {
    const S = summarize([
      buildJourney(facts(), NOW), buildJourney(facts(), NOW),
      buildJourney(facts({ visits: visit(ago(9), "/pricing", "חודשי"), cvs: { count: 1, first: ago(10), last: ago(10) } }), NOW),
    ]);
    expect(S.byStatus).toEqual({ paid: 0, active: 0, quiet: 1, never: 2 });
    expect(S.funnel.find((f) => f.key === "cv")?.count).toBe(1);
    expect(S.dropOff).toEqual([{ place: "מיד אחרי ההרשמה", count: 2 }, { place: "עמוד המחירים", count: 1 }]);
    expect(summarize([]).total).toBe(0);
  });

  it("שמות עמודים ולחיצות", () => {
    expect(pageLabel("/")).toBe("דף הבית והסקאוט");
    expect(pageLabel("/library/access/abc")).toBe("הספרייה שנרכשה");
    expect(clickLabel("[/cv-builder] מותאם למשרה")).toBe("מותאם למשרה");
    expect(clickLabel("[/x] ")).toBeNull();
  });
});
