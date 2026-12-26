export const maxDuration = 60;
import { NextRequest, NextResponse } from "next/server";
import { geminiGenerate, safeParseJson, truncate } from "@/lib/gemini";
import { checkRateLimit } from "@/lib/rateLimit";
import { detectLevel, matchJob } from "@/lib/cvScore";
import type { CvData } from "@/lib/cvBuilder";

export interface CvTailorResult {
  title: string;
  summary: string;
  bullets: { exp: number; text: string }[];
  addSkills: string[];
}

const SYSTEM = `את/ה כותב/ת קורות חיים בעברית פשוטה וטבעית, כמו שמדברים היום בישראל.
המשימה: להתאים קורות חיים קיימים למודעת דרושים אחת.
חוקים:
- אסור להמציא עובדות, מספרים, מקומות עבודה, רישיונות או כישורים. מנסחים מחדש רק מה שכתוב.
- דרישה מהמודעה שלא מופיעה בקורות החיים: לא מוסיפים אותה כעובדה. אפשר להציע אותה ב-addSkills רק עם הסימון "(אם נכון)".
- משרה פשוטה (מחסן, קופה, ניקיון, שליחויות, מלצרות, אבטחה, טיפול): משפטים קצרים מאוד, בלי מילים גבוהות, להדגיש זמינות, אמינות וניסיון מעשי.
- משרה מקצועית: פועל בתחילת שורה, מילות המפתח מהמודעה בדיוק כמו שהן כתובות.
- כותרת: שם התפקיד כמו במודעה, ואפשר להוסיף אחרי "|" יתרון אחד אמיתי מקורות החיים.
- תקציר: 2–3 שורות (במשרה פשוטה: 1–2).
- bullets: עד 2 שורות משופרות לכל עבודה, לפי מספר העבודה (exp, מתחיל מ-0).
החזר JSON בלבד: {"title":"","summary":"","bullets":[{"exp":0,"text":""}],"addSkills":[""]}`;

export async function POST(req: NextRequest) {
  const limited = await checkRateLimit(req, { bucket: "cv-tailor", windowMs: 60_000, maxRequests: 6 });
  if (limited) return limited;
  try {
    const { cvData, jobAd } = (await req.json()) as { cvData: CvData; jobAd: string };
    if (!cvData?.personal || typeof jobAd !== "string" || jobAd.trim().length < 30) {
      return NextResponse.json({ error: "הדביקו את כל מודעת הדרושים (לפחות כמה שורות)." }, { status: 400 });
    }
    const level = detectLevel(cvData, jobAd);
    const missing = matchJob(cvData, jobAd).requirements.filter((r) => !r.inCv).map((r) => r.label);
    const cv = {
      title: cvData.personal.title, summary: cvData.summary, skills: cvData.skills, languages: cvData.languages,
      experiences: cvData.experiences.map((e, i) => ({ exp: i, role: e.role, company: e.company, description: e.description })),
      volunteering: cvData.volunteering, military: cvData.military?.role,
    };
    const prompt = `סוג המשרה: ${level === "basic" ? "משרה פשוטה" : "משרה מקצועית"}
דרישות מהמודעה שלא נמצאו בקורות החיים: ${missing.join(", ") || "אין"}

מודעת הדרושים:
${truncate(jobAd, 4000)}

קורות החיים (JSON):
${truncate(JSON.stringify(cv), 6000)}`;
    const raw = await geminiGenerate(prompt, SYSTEM, 1500, true);
    const r = safeParseJson<Partial<CvTailorResult>>(raw, "cv-tailor");
    const nExp = cvData.experiences.length;
    const result: CvTailorResult = {
      title: String(r.title ?? "").slice(0, 120),
      summary: String(r.summary ?? "").slice(0, 600),
      bullets: (Array.isArray(r.bullets) ? r.bullets : [])
        .filter((b) => b && Number.isInteger(b.exp) && b.exp >= 0 && b.exp < nExp && typeof b.text === "string" && b.text.trim())
        .slice(0, nExp * 2).map((b) => ({ exp: b.exp, text: b.text.trim().slice(0, 220) })),
      addSkills: (Array.isArray(r.addSkills) ? r.addSkills : []).filter((s) => typeof s === "string" && s.trim()).slice(0, 8),
    };
    return NextResponse.json(result);
  } catch (err) {
    console.error("[cv-tailor]", err);
    return NextResponse.json({ error: "לא הצלחנו לנסח כרגע. נסו שוב בעוד רגע." }, { status: 500 });
  }
}
