import { describe, it, expect } from "vitest";
import { pickNew, shouldRemind, runRetention, getAlert } from "@/lib/retention";
import { digestEmail, expiryEmail } from "@/lib/retentionEmails";
import { cvAdFor } from "@/components/SubscriberStart";
import { salaryInAd } from "@/components/JobCard";
import type { JobResult } from "@/lib/types";

const job = (url: string, matchScore: number) => ({ url, matchScore, title: "נציגה", company: "חברה", location: "חולון" }) as JobResult;
const NOW = Date.parse("2026-12-30T08:00:00Z");
const inDays = (d: number) => new Date(NOW + d * 86_400_000).toISOString();

describe("מיילים למנויים", () => {
  it("כבוי כברירת מחדל: לא נשלח ולא רץ חיפוש", async () => {
    expect(await runRetention()).toEqual({ on: false });
    expect(await getAlert("a@example.com")).toEqual({ available: false, enabled: false });
  });
  it("רק משרות חדשות ומתאימות, מהגבוהה לנמוכה", () => {
    expect(pickNew([job("a", 62), job("b", 90), job("c", 50), job("d", 80)], ["d"]).map((j) => j.url)).toEqual(["b", "a"]);
  });
  it("מתי מזכירים שהמנוי נגמר", () => {
    expect(shouldRemind("monthly", inDays(4), NOW)).toBe(true);
    expect(shouldRemind("monthly", inDays(9), NOW)).toBe(false);
    expect(shouldRemind("weekly", inDays(4), NOW)).toBe(false);
    expect(shouldRemind("weekly", inDays(1), NOW)).toBe(true);
    expect(shouldRemind("monthly", inDays(-1), NOW)).toBe(false);
    expect(shouldRemind("one-time", null, NOW)).toBe(false);
  });
  it("הנוסח נקי מקוד זדוני, מיחיד ורבים, ובלי 'ראה מודעה'", () => {
    const d = digestEmail({ name: "<b>נועה</b> לוי", appUrl: "https://x", offUrl: "https://x/off", jobs: [{ ...job("javascript:alert(1)", 90), title: "<script>", location: "ראה מודעה" }] });
    expect(d.subject).toBe("משרה חדשה אחת בשבילכם השבוע");
    expect(d.html).not.toMatch(/<script>|javascript:|ראה מודעה|<b>נועה/);
    expect(d.html).toContain("https://x/off");
    const e = expiryEmail({ name: "נועה", date: "3 בינואר", saved: 1, applied: 0, cvs: 2, appUrl: "https://x" });
    expect(e.html).toContain("שמרתם משרה אחת");
    expect(e.html).toContain("בניתם 2 גרסאות");
    expect(e.html).not.toContain("הגש");
  });
});

it("קורות חיים למשרה: קישור כשאפשר לפתוח, טקסט כשלא", () => {
  expect(cvAdFor({ url: "https://www.drushim.co.il/job/1", title: "א", company: "ב", description: "ג" })).toBe("https://www.drushim.co.il/job/1");
  expect(cvAdFor({ url: "https://www.facebook.com/groups/1", title: "א", company: "ראה מודעה", description: "ג" })).toBe("א\nג");
});

it("הערכת שכר לא מוצגת כשהמודעה כותבת שכר", () => {
  expect(salaryInAd('ממוצעי שכר של 13,000-14,000 אלף ש"ח בחודש')).toBe(true);
  expect(salaryInAd("שכר 45 ₪ לשעה, 9,000 ₪")).toBe(true);
  expect(salaryInAd("משמרות 08:30-15:30, 3 שנות ניסיון")).toBe(false);
});
