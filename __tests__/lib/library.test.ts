import { describe, it, expect, beforeEach } from "vitest";
import { validateGuestDetails, isAccessToken, newAccessToken, libraryFileUrl } from "@/lib/library";
import { findPurchasable, LIBRARY_PRODUCT } from "@/lib/plans";
import { buildLibraryAccessEmailHtml } from "@/lib/email";

describe("ספריית המדריכים", () => {
  const good = { name: "יאנה גזלה", email: "Test@Example.com", phone: "050-123-4567", terms: true };

  it("מקבל פרטים תקינים ומנרמל אותם", () => {
    const v = validateGuestDetails(good);
    expect(v).toEqual({ ok: true, name: "יאנה גזלה", email: "test@example.com", phone: "0501234567" });
  });

  it("דוחה בלי הסכמה לתנאים", () => {
    expect(validateGuestDetails({ ...good, terms: false }).ok).toBe(false);
    expect(validateGuestDetails({ ...good, terms: "true" }).ok).toBe(false);
  });

  it("דוחה מייל וטלפון לא תקינים", () => {
    expect(validateGuestDetails({ ...good, email: "abc" }).ok).toBe(false);
    expect(validateGuestDetails({ ...good, phone: "03-1234567" }).ok).toBe(false);
    expect(validateGuestDetails({ ...good, phone: "+972501234567" }).ok).toBe(true);
    expect(validateGuestDetails({ ...good, name: "א" }).ok).toBe(false);
  });

  it("טוקן גישה באורך קבוע ואקראי", () => {
    const a = newAccessToken(), b = newAccessToken();
    expect(isAccessToken(a)).toBe(true);
    expect(a).not.toBe(b);
    expect(isAccessToken("../etc/passwd")).toBe(false);
  });

  it("המוצר נמצא בקופה במחיר 160", () => {
    const p = findPurchasable(LIBRARY_PRODUCT.id);
    expect(p?.price).toBe(160);
    expect(p?.oneTime).toBe(true);
  });

  describe("כתובות הקבצים", () => {
    beforeEach(() => { process.env.LIBRARY_FILES_BASE = "https://files.example/secret/"; });
    it("בונה כתובת רק למזהה מדריך תקין", () => {
      expect(libraryFileUrl("pdf", "J01")).toBe("https://files.example/secret/pdf/J01.pdf");
      expect(libraryFileUrl("video", "H09")).toBe("https://files.example/secret/video/H09.mp4");
      expect(libraryFileUrl("pdf", "../x")).toBeNull();
      process.env.LIBRARY_FILES_BASE = "﻿https://files.example/secret\r\n";
      expect(libraryFileUrl("pdf", "J01")).toBe("https://files.example/secret/pdf/J01.pdf");
    });
  });

  it("מייל הגישה כולל את הקישור ומסנן את השם", () => {
    const html = buildLibraryAccessEmailHtml("<b>דנה</b> כהן", "https://workhunter.co.il/library/access/abc");
    expect(html).toContain("https://workhunter.co.il/library/access/abc");
    expect(html).not.toContain("<b>דנה");
  });
});
