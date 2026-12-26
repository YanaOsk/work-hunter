import { describe, it, expect } from "vitest";
import { scoreCv, matchJob, detectLevel, normalize } from "@/lib/cvScore";
import { EMPTY_CV, type CvData } from "@/lib/cvBuilder";

function cv(p: Omit<Partial<CvData>, "personal"> & { personal?: Partial<CvData["personal"]> }): CvData {
  return { ...EMPTY_CV, ...p, personal: { ...EMPTY_CV.personal, ...(p.personal ?? {}) }, template: p.template ?? "plain" };
}

const warehouse = cv({
  personal: { fullName: "משה כהן", title: "עובד מחסן | זמין למשמרות", phone: "052-1234567", email: "moshe@gmail.com", location: "אשדוד" },
  experiences: [{ id: "1", role: "מלקט", company: "שופרסל אונליין", location: "", start: "2023", end: "", current: true, description: "ליקוט והכנת הזמנות עם מסופון\nקבלת סחורה וסידור מדפים" }],
  skills: "אמינות, עבודה בצוות, עבודה פיזית, רישיון מלגזה",
  languages: "עברית, רוסית",
  summary: "זמין למשמרות כולל לילות וסופ\"ש, יכול להתחיל מיד.",
});

describe("זיהוי סוג המשרה", () => {
  it("מחסן, קופה ושליחויות הן משרות פשוטות", () => {
    expect(detectLevel(warehouse)).toBe("basic");
    expect(detectLevel(cv({ personal: { title: "קופאית" } }))).toBe("basic");
    expect(detectLevel(cv({}), "דרוש שליח עם קטנוע")).toBe("basic");
  });
  it("מנהלת מוצר היא משרה מקצועית", () => {
    expect(detectLevel(cv({ personal: { title: "מנהלת מוצר" } }))).toBe("professional");
  });
});

describe("ציון קורות חיים", () => {
  it("עובד מחסן מסודר מקבל ציון גבוה בלי לדרוש מספרים או לינקדאין", () => {
    const r = scoreCv(warehouse);
    expect(r.level).toBe("basic");
    expect(r.score).toBeGreaterThanOrEqual(85);
    expect(r.checks.find((c) => c.id === "numbers")).toBeUndefined();
    expect(r.checks.find((c) => c.id === "availability")?.ok).toBe(true);
  });

  it("קורות חיים ריקים מקבלים ציון נמוך עם טיפים", () => {
    const r = scoreCv(cv({}));
    expect(r.score).toBeLessThan(40);
    expect(r.checks.find((c) => c.id === "phone")?.ok).toBe(false);
  });

  it("בלי ניסיון, התנדבות נחשבת במשרה פשוטה", () => {
    const r = scoreCv(cv({ personal: { title: "קופאית" }, volunteering: "חלוקת מזון בעמותה" }));
    expect(r.checks.find((c) => c.id === "experience")?.ok).toBe(true);
  });

  it("מזהה תעודת זהות ומצב משפחתי", () => {
    const r = scoreCv(cv({ ...warehouse, summary: "נשוי + 2. ת\"ז 123456789" }));
    expect(r.checks.find((c) => c.id === "sensitive")?.ok).toBe(false);
  });

  it("תבנית בעמודות מורידה ציון", () => {
    expect(scoreCv({ ...warehouse, template: "accent" }).checks.find((c) => c.id === "template")?.ok).toBe(false);
  });

  it("משרה מקצועית בודקת הישגים עם מספרים", () => {
    const pro = cv({
      personal: { fullName: "דנה לוי", title: "מנהלת מוצר", phone: "0541234567", email: "d@x.co", location: "תל אביב", linkedin: "linkedin.com/in/d" },
      summary: "מנהלת מוצר עם 6 שנות ניסיון במוצרי SaaS, מתמחה במחקר משתמשים, אפיון והובלת צוותי פיתוח לתוצאות עסקיות מדידות.",
      experiences: [{ id: "1", role: "מנהלת מוצר", company: "Monday", location: "", start: "2020", end: "", current: true, description: "הובלתי השקה של 3 פיצ'רים\nהגדלתי שימור ב-12%" }],
      skills: "Jira, Figma, SQL, מחקר משתמשים, אפיון",
      languages: "עברית, אנגלית",
    });
    const r = scoreCv(pro);
    expect(r.level).toBe("professional");
    expect(r.checks.find((c) => c.id === "numbers")?.ok).toBe(true);
    expect(r.score).toBeGreaterThanOrEqual(85);
  });
});

describe("התאמה למודעה", () => {
  const ad = "דרוש/ה עובד/ת מחסן למשמרות, כולל לילות. רישיון מלגזה – חובה. רישיון נהיגה – יתרון. זמינות מיידית. ידע ב-SAP יתרון.";

  it("מוצא דרישות ומסמן מה חסר", () => {
    const r = matchJob(warehouse, ad);
    const byId = Object.fromEntries(r.requirements.map((x) => [x.id, x.inCv]));
    expect(byId.forklift).toBe(true);
    expect(byId.nights).toBe(true);
    expect(byId.shifts).toBe(true);
    expect(byId.immediate).toBe(true);
    expect(byId.license_b).toBe(true); // "רישיון מלגזה" מכיל "רישיון" — מקבלים כמופיע
    expect(byId["t:sap"]).toBe(false);
    expect(r.match).toBeGreaterThan(50);
    expect(r.requirements[0].inCv).toBe(false); // החסרים קודם
  });

  it("משרה בלי ניסיון מקבלת הערה מתאימה", () => {
    const r = matchJob(cv({}), "דרושה קופאית לסופר, גם ללא ניסיון, משמרות בוקר וערב");
    expect(r.notes.some((n) => n.includes("לא דורשת ניסיון"))).toBe(true);
    expect(r.requirements.some((x) => x.id === "cashier")).toBe(true);
  });

  it("מבין תחיליות בעברית (ובמחסן, למשמרות)", () => {
    const r = matchJob(cv({ skills: "ניסיון במחסן" }), "עבודה במחסן ובאריזה, למשמרות");
    expect(r.requirements.find((x) => x.id === "warehouse")?.inCv).toBe(true);
  });

  it("ניקוד וגרשיים לא מפריעים", () => {
    expect(normalize("סוֹפ״ש")).toBe('סופ"ש');
  });
});
