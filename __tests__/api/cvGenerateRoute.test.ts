import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const gen = vi.fn();
vi.mock("@/lib/gemini", async (orig) => {
  const real = await orig<typeof import("@/lib/gemini")>();
  return { ...real, geminiGenerate: (...a: unknown[]) => gen(...a) };
});
vi.mock("@/lib/rateLimit", () => ({ checkRateLimit: async () => null }));

import { POST } from "@/app/api/cv-generate/route";

const req = (body: unknown) => new NextRequest("http://x/api/cv-generate", { method: "POST", body: JSON.stringify(body) });
const AD = "דרוש עובד מחסן למשמרות, כולל לילות. רישיון מלגזה חובה. זמינות מיידית.";

describe("POST /api/cv-generate", () => {
  beforeEach(() => gen.mockReset());

  it("בונה קורות חיים, פרטי הקשר לא נשלחים לבינה המלאכותית", async () => {
    gen.mockResolvedValue(JSON.stringify({
      title: "עובד מחסן | רישיון מלגזה", summary: "זמין למשמרות כולל לילות.",
      experiences: [{ role: "מלקט", company: "זארה", description: "ליקוט\nאריזה" }, { role: "", company: "" }],
      educations: [], military: { role: "נהג" }, skills: "אמינות, רישיון מלגזה", languages: "עברית, רוסית",
      template: "accent", missing: ["יש לך רישיון מלגזה בתוקף?"],
    }));
    const res = await POST(req({ jobAd: AD, about: "עבדתי חצי שנה בזארה בליקוט ואריזה, שירתתי כנהג", fullName: "משה כהן", phone: "052-9998877", email: "moshe@x.co", city: "אשדוד", extras: ["גם לילות"] }));
    const d = await res.json();
    expect(res.status).toBe(200);
    const sent = JSON.stringify(gen.mock.calls[0]);
    expect(sent).not.toContain("052-9998877");
    expect(sent).not.toContain("moshe@x.co");
    expect(d.cv.personal.phone).toBe("052-9998877");
    expect(d.cv.personal.location).toBe("אשדוד");
    expect(d.cv.experiences).toHaveLength(1); // רשומה ריקה סוננה
    expect(d.cv.template).toBe("plain"); // "accent" לא בטוחה למערכות סינון → ברירת מחדל למשרה פשוטה
    expect(d.level).toBe("basic");
    expect(d.missing).toEqual(["יש לך רישיון מלגזה בתוקף?"]);
  });

  it("דוחה בלי מודעה או בלי פרטים", async () => {
    expect((await POST(req({ jobAd: "קצר", about: "x".repeat(30) }))).status).toBe(400);
    expect((await POST(req({ jobAd: AD, about: "" }))).status).toBe(400);
    expect(gen).not.toHaveBeenCalled();
  });
});
