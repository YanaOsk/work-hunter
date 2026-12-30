// @vitest-environment node
import { describe, it, expect, vi, afterEach } from "vitest";
import { htmlToText, sender, usesResend, mailInBackground } from "@/lib/mailer";
import { suggestEmail, validFormat } from "@/lib/emailAddress";

afterEach(() => { vi.unstubAllEnvs(); vi.restoreAllMocks(); });

describe("שליחת מיילים", () => {
  it("בלי מפתח של Resend נשאר Gmail, ועם מפתח וכתובת עובר לדומיין שלנו", () => {
    vi.stubEnv("SMTP_FROM", "Work Hunter <team@gmail.com>");
    vi.stubEnv("RESEND_API_KEY", "k");
    expect([usesResend(), sender()]).toEqual([false, "Work Hunter <team@gmail.com>"]);
    vi.stubEnv("MAIL_FROM", " Work Hunter <hello@workhunter.co.il> ");
    expect([usesResend(), sender()]).toEqual([true, "Work Hunter <hello@workhunter.co.il>"]);
  });
  it("גרסת טקסט עם הקישור", () => {
    expect(htmlToText('<head><style>x</style></head><h1>שלום נועה</h1><p>ברוכים&nbsp;הבאים</p><a href="https://a.co/x" style="q">להתחיל</a>')).toBe("שלום נועה\nברוכים הבאים\nלהתחיל: https://a.co/x");
  });
  it("כישלון בשליחה נרשם ולא מפיל את ההרשמה", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    mailInBackground("welcome", async () => { throw new Error("550"); });
    await new Promise((r) => setTimeout(r, 5));
    expect(log).toHaveBeenCalledWith("[email] welcome failed:", "Error: 550");
  });
});

describe("כתובת מייל בהרשמה", () => {
  it("מציע תיקון לטעויות נפוצות", () => {
    for (const d of ["gmial.com", "gmail.con", "gmai.com", "gmaill.com", "gmail.co", "gnail.com", "gmail.co.il"]) expect(suggestEmail(`noa@${d}`)).toBe("noa@gmail.com");
    expect(suggestEmail("noa@hotmial.com")).toBe("noa@hotmail.com");
    expect(suggestEmail("noa@walla.co")).toBe("noa@walla.co.il");
  });
  it("לא נוגע בכתובות תקינות", () => {
    for (const e of ["noa@gmail.com", "noa@walla.com", "noa@walla.co.il", "noa@company.co.il", "noa@mail.com", "noa", ""]) expect(suggestEmail(e)).toBeNull();
  });
  it("צורה", () => {
    expect(["a.b+c@gmail.com", "x@a-b.co.il"].every(validFormat)).toBe(true);
    expect(["shalo.@ll.ll", "a..b@gmail.com", "a@b", "a b@gmail.com", "a@.com"].some(validFormat)).toBe(false);
  });
});
