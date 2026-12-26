import { describe, it, expect, afterEach } from "vitest";
import { hasFreeAccess } from "@/lib/access";

describe("גישה חינמית", () => {
  afterEach(() => { delete process.env.FREE_ACCESS_EMAILS; });
  it("יאנה מקבלת הכול חינם, בלי תלות באותיות גדולות", () => {
    expect(hasFreeAccess("yanaoskin35@gmail.com")).toBe(true);
    expect(hasFreeAccess(" YanaOskin35@Gmail.com ")).toBe(true);
  });
  it("משתמש אחר לא", () => {
    expect(hasFreeAccess("someone@gmail.com")).toBe(false);
    expect(hasFreeAccess(null)).toBe(false);
  });
  it("אפשר להוסיף כתובות במשתנה סביבה", () => {
    process.env.FREE_ACCESS_EMAILS = "a@b.co, C@D.co";
    expect(hasFreeAccess("c@d.co")).toBe(true);
  });
});
