export const maxDuration = 60;
import { NextRequest, NextResponse } from "next/server";
import { geminiGenerate, safeParseJson, truncate } from "@/lib/gemini";
import { checkRateLimit } from "@/lib/rateLimit";
import { detectLevel } from "@/lib/cvScore";
import { isUrlOnly, fetchJobAdText } from "@/lib/jobAdFetch";
import { EMPTY_CV, CV_TEMPLATES, newId, type CvData, type CvTemplate } from "@/lib/cvBuilder";

/**
 * POST /api/cv-generate — בונה קורות חיים מלאים ממודעת דרושים + מה שהמשתמש סיפר על עצמו.
 * פרטי הקשר (טלפון, מייל) לא נשלחים לבינה המלאכותית: הם נכנסים ישר לקורות החיים.
 * התבנית נבחרת רק מתוך תבניות שמערכות סינון קוראות (atsSafe).
 */

const SAFE_TEMPLATES = CV_TEMPLATES.filter((t) => t.atsSafe).map((t) => t.id);

const SYSTEM = `את/ה כותב/ת קורות חיים מקצועי/ת בישראל. כותבים בעברית פשוטה וטבעית, כמו שמדברים היום.
מקבלים: מודעת דרושים + מה שהמועמד סיפר על עצמו (חופשי, לפעמים מבולגן). בונים קורות חיים מלאים שמותאמים בדיוק למשרה הזו.
חוקים:
- אסור להמציא שום עובדה: לא מקום עבודה, לא תאריך, לא מספר, לא תואר, לא רישיון, לא שפה ולא כישור שהמועמד לא כתב או סימן.
- חובה לכלול כל מקום עבודה, לימודים ושירות שהמועמד הזכיר, גם אם פחות רלוונטי למשרה. הרלוונטיות קובעת רק סדר ואורך תיאור, לא אם מופיע.
- תכונה שהמודעה מבקשת (למשל "עבודה פיזית", "יוזמה") נכנסת רק אם המועמד כתב או סימן אותה.
- אסור לנפח: "עבדתי במחסן" לא הופך ל"ניהלתי את המחסן", "עזרתי" לא הופך ל"הובלתי". שומרים על רמת האחריות שהמועמד תיאר.
- skills: רק מה שהמועמד כתב, סימן, או נובע ישירות ממה שתיאר (למשל "ליקוט" אם כתב שליקט). לא מעתיקים דרישות מהמודעה לכישורים.
- בלי משפטי סיסמה ריקים ("הבטחתי חוויית קנייה נעימה", "מוטיבציה גבוהה"). כל שורה אומרת מה המועמד עשה בפועל.
- מגדר: כותבים הכול בלשון המגדר שנמסר (זכר/נקבה), כולל שמות תפקידים ("מחסנאי" או "מחסנאית"), בלי "/ת".
- מותר ורצוי: לסדר, לנסח מחדש, להשתמש במילים של המודעה כשהן מתארות משהו שהמועמד באמת עשה, ולהקדים את מה שהכי רלוונטי למשרה.
- תאריכים: רק אם נכתבו. אם כתוב "שנתיים" בלי שנים — משאירים start/end ריקים ומזכירים את משך הזמן בתיאור.
- משרה פשוטה (מחסן, קופה, ניקיון, שליחויות, מלצרות, אבטחה, טיפול, ייצור): משפטים קצרים מאוד, בלי מילים גבוהות. בתקציר מדגישים זמינות, אמינות וניסיון מעשי. הכישורים: חוזקות + רישיונות + מה שהמשרה מבקשת ושהמועמד באמת יודע.
- משרה מקצועית: כל שורה בניסיון מתחילה בפועל, מילות מפתח מהמודעה בדיוק כמו שכתובות, הישגים עם מספרים רק אם נתנו מספרים.
- title: שם התפקיד כמו במודעה, ואפשר "|" ויתרון אמיתי אחד (למשל "עובד מחסן | רישיון מלגזה").
- summary: במשרה פשוטה 1–2 שורות, במקצועית 2–3.
- description של כל עבודה: 2–4 שורות, כל שורה בשורה חדשה (\\n).
- skills ו-languages: מחרוזת מופרדת בפסיקים.
- template: אחת מהרשימה בלבד: ${SAFE_TEMPLATES.join(", ")}. משרה פשוטה → "plain" או "meridian". מקצועית שמרנית (כספים, משפטים, ניהול) → "executive" או "meridian". הייטק ופיתוח → "tech" או "slate". סטודנטים ומשרה ראשונה בלי ניסיון → "minimal". שירות, מכירות, חינוך, בריאות → "slate" או "clean".
- missing: עד 4 דברים שהמודעה מבקשת ולא ברור אם יש למועמד — כשאלה קצרה אליו ("יש לך רישיון מלגזה?").
החזר JSON בלבד:
{"title":"","summary":"","experiences":[{"role":"","company":"","location":"","start":"","end":"","current":false,"description":""}],"educations":[{"degree":"","school":"","start":"","end":"","description":""}],"military":{"unit":"","role":"","start":"","end":""},"skills":"","languages":"","volunteering":"","template":"","missing":[""]}`;

interface GenOut {
  title?: string; summary?: string; skills?: string; languages?: string; volunteering?: string; template?: string; missing?: string[];
  experiences?: Array<Partial<{ role: string; company: string; location: string; start: string; end: string; current: boolean; description: string }>>;
  educations?: Array<Partial<{ degree: string; school: string; start: string; end: string; description: string }>>;
  military?: Partial<{ unit: string; role: string; start: string; end: string }>;
}

const s = (v: unknown, max = 600) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export async function POST(req: NextRequest) {
  const limited = await checkRateLimit(req, { bucket: "cv-generate", windowMs: 60_000, maxRequests: 4 });
  if (limited) return limited;
  try {
    const body = await req.json();
    let jobAd = s(body?.jobAd, 6000);
    let jobUrl = "";
    if (isUrlOnly(jobAd)) {
      jobUrl = jobAd;
      try {
        jobAd = await fetchJobAdText(jobUrl);
      } catch {
        return NextResponse.json({ error: "לא הצלחנו לקרוא את המודעה מהלינק. העתיקו והדביקו את הטקסט שלה במקום." }, { status: 422 });
      }
      if (jobAd.length < 80) return NextResponse.json({ error: "לא מצאנו מודעה בלינק הזה. העתיקו והדביקו את הטקסט שלה במקום." }, { status: 422 });
    }
    const about = s(body?.about, 6000);
    const extras: string[] = Array.isArray(body?.extras) ? body.extras.filter((x: unknown) => typeof x === "string").slice(0, 20) : [];
    if (jobAd.length < 20) return NextResponse.json({ error: "הדביקו את מודעת הדרושים (לפחות כמה שורות)." }, { status: 400 });
    if (about.length < 20 && extras.length === 0) return NextResponse.json({ error: "ספרו קצת על עצמכם: איפה עבדתם, מה למדתם, מה אתם יודעים לעשות." }, { status: 400 });

    const level = detectLevel({ ...EMPTY_CV }, jobAd);
    const gender = body?.gender === "f" ? "נקבה" : body?.gender === "m" ? "זכר" : "לא נמסר (השתמשו בצורה הכתובה במודעה)";
    const prompt = `סוג המשרה (זיהוי אוטומטי): ${level === "basic" ? "משרה פשוטה" : "משרה מקצועית"}
מגדר המועמד: ${gender}

מודעת הדרושים:
${truncate(jobAd, 4000)}

מה המועמד סיפר על עצמו:
${truncate(about, 4000)}
${extras.length ? `\nפרטים שסימן: ${extras.join(", ")}` : ""}`;

    const raw = await geminiGenerate(prompt, SYSTEM, 2500, true);
    const g = safeParseJson<GenOut>(raw, "cv-generate");

    const template: CvTemplate = SAFE_TEMPLATES.includes(g.template as CvTemplate)
      ? (g.template as CvTemplate)
      : level === "basic" ? "plain" : "meridian";

    const cv: CvData = {
      ...EMPTY_CV,
      personal: {
        ...EMPTY_CV.personal,
        fullName: s(body?.fullName, 80),
        phone: s(body?.phone, 30),
        email: s(body?.email, 120),
        location: s(body?.city, 60),
        title: s(g.title, 120),
      },
      summary: s(g.summary, 700),
      experiences: (g.experiences ?? []).filter((e) => s(e.role) || s(e.company)).slice(0, 8).map((e) => ({
        id: newId(), role: s(e.role, 100), company: s(e.company, 100), location: s(e.location, 60),
        start: s(e.start, 20), end: s(e.end, 20), current: e.current === true, description: s(e.description, 900),
      })),
      educations: (g.educations ?? []).filter((e) => s(e.degree) || s(e.school)).slice(0, 5).map((e) => ({
        id: newId(), degree: s(e.degree, 120), school: s(e.school, 120), location: "",
        start: s(e.start, 20), end: s(e.end, 20), current: false, description: s(e.description, 400),
      })),
      military: { ...EMPTY_CV.military, unit: s(g.military?.unit, 100), role: s(g.military?.role, 100), start: s(g.military?.start, 20), end: s(g.military?.end, 20) },
      skills: s(g.skills, 500),
      languages: s(g.languages, 200),
      volunteering: s(g.volunteering, 500),
      template,
    };
    const missing = (Array.isArray(g.missing) ? g.missing : []).filter((m) => typeof m === "string" && m.trim()).slice(0, 4);
    return NextResponse.json({ cv, missing, level, jobAd, jobUrl });
  } catch (err) {
    console.error("[cv-generate]", err);
    return NextResponse.json({ error: "לא הצלחנו לבנות כרגע. נסו שוב בעוד רגע." }, { status: 500 });
  }
}
