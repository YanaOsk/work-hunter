import { describe, it, expect } from "vitest";
import { htmlToText, isUrlOnly, fetchJobAdText } from "@/lib/jobAdFetch";

describe("קריאת מודעה מלינק", () => {
  it("מזהה לינק בלבד", () => {
    expect(isUrlOnly(" https://www.drushim.co.il/job/1/ab/ ")).toBe(true);
    expect(isUrlOnly("דרוש מחסנאי https://x.co")).toBe(false);
  });
  it("מעדיף JobPosting מובנה", () => {
    const html = `<script type="application/ld+json">{"@type":"JobPosting","title":"מחסנאי/ת","description":"<p>קבלה וליקוט</p><ul><li>ניסיון חובה</li></ul>"}</script><body>תפריט</body>`;
    const t = htmlToText(html);
    expect(t).toContain("מחסנאי/ת");
    expect(t).toContain("ניסיון חובה");
    expect(t).not.toContain("תפריט");
  });
  it("בלי JSON-LD: מנקה סקריפטים ותגיות", () => {
    const t = htmlToText("<script>var x=1</script><style>.a{}</style><div>דרוש/ה מחסנאי/ת</div><p>רכב צמוד &amp; שעות נוספות</p>");
    expect(t).toBe("דרוש/ה מחסנאי/ת\nרכב צמוד & שעות נוספות");
  });
  it("חוסם כתובות פנימיות", async () => {
    await expect(fetchJobAdText("http://localhost:3000/x")).rejects.toThrow();
    await expect(fetchJobAdText("http://169.254.169.254/latest")).rejects.toThrow();
    await expect(fetchJobAdText("file:///etc/passwd")).rejects.toThrow();
  });
});
