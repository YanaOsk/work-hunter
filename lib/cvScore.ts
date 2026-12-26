import type { CvData } from "./cvBuilder";
import { CV_TEMPLATES } from "./cvBuilder";

/**
 * בדיקת קורות חיים (ציון ATS) והתאמה למודעת דרושים — בלי בינה מלאכותית: מהיר, חינמי ועקבי.
 * מתאים לכל סוגי העבודות: מזהה אם מדובר במשרה פשוטה (מחסן, קופה, ניקיון, שליחויות...)
 * או מקצועית, ובודק כל אחת לפי מה שבאמת חשוב בה.
 */

export type CvLevel = "basic" | "professional";

export interface CvCheck {
  id: string;
  label: string;
  ok: boolean;
  weight: number;
  tip: string;
}

export interface CvScoreResult {
  score: number;
  level: CvLevel;
  checks: CvCheck[];
}

// ── טקסט ────────────────────────────────────────────────────────────────

/** מנרמל לחיפוש: בלי ניקוד, גרשיים אחידים, אותיות קטנות, רווח אחד. */
export function normalize(s: string): string {
  return (s || "")
    .replace(/[֑-ׇ]/g, "")
    .replace(/[״”“]/g, '"')
    .replace(/[׳’‘`]/g, "'")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/** כל הטקסט של קורות החיים, לחיפוש. */
export function cvText(cv: CvData): string {
  const p = cv.personal;
  return normalize([
    p.fullName, p.title, p.location, cv.summary, cv.skills, cv.languages, cv.volunteering,
    ...cv.experiences.flatMap((e) => [e.role, e.company, e.location, e.description]),
    ...cv.educations.flatMap((e) => [e.degree, e.school, e.description]),
    cv.military?.unit, cv.military?.role,
  ].filter(Boolean).join(" \n "));
}

/** מילה עברית עם תחיליות אפשריות (ו, ה, ב, ל, מ, ש, כ) וגבול מילה. */
function he(word: string): string {
  return `(?:^|[^א-תa-z0-9])[והבלמשכ]{0,2}${word}`;
}
const rx = (...parts: string[]) => new RegExp(parts.join("|"), "i");

// ── משרות פשוטות ────────────────────────────────────────────────────────

const BASIC_ROLE = rx(
  he("מחסנ"), he("מחסן"), he("ליקוט"), he("מלקט"), he("אריזה"), he("אורז"), he("מלגז"), he("קופאי"), he("קופה"),
  he("ניקיון"), he("מנקה"), he("עובד[ת]? ניקיון"), he("שליח"), he("שליחויות"), he("משלוחים"), he("נהג"), he("מלצר"),
  he("ברמן"), he("טבח"), he("מטבח"), he("שוטף"), he("מאבטח"), he("שומר"), he("סדרן"), he("מטפל"), he("סיעוד"),
  he("סייע"), he("בייביסיטר"), he("מוכר"), he("מוכרת"), he("סדרן"), he("פועל"), he("ייצור"), he("קו ייצור"),
  he("אחזקה"), he("גינון"), he("גנן"), he("שיפוצ"), he("הפצה"), he("קבלה"), he("עובד[ת]? כללי"), he("דייל"),
  he("מילוי מדפים"), he("בית חולים"), he("קייטרינג"), he("חלוקה"),
);

export function detectLevel(cv: CvData, jobAd = ""): CvLevel {
  const focus = normalize([cv.personal.title, ...cv.experiences.slice(0, 2).map((e) => e.role), jobAd].join(" "));
  return BASIC_ROLE.test(focus) ? "basic" : "professional";
}

// ── עזרים ───────────────────────────────────────────────────────────────

const PHONE = /(?:\+972|0)[\s-]?5\d(?:[\s-]?\d){7}|(?:\+972|0)[\s-]?[2-9](?:[\s-]?\d){7}/;
const EMAIL = /[^\s@]+@[^\s@]+\.[^\s@]{2,}/;
const SENSITIVE = rx("ת\\.?ז\\.?", 'ת"ז', "תעודת זהות", "מצב משפחתי", he("נשוי"), he("נשואה"), he("רווק"), he("רווקה"),
  he("גרוש"), he("גרושה"), "שנת לידה", "תאריך לידה", "גיל ?:", "(?:^|\\D)\\d{9}(?:\\D|$)");
const AVAILABILITY = rx(he("זמינות"), he("זמין"), he("זמינה"), he("משמרות"), he("משמרת"), he("לילות"), 'סופ"ש', "סופי שבוע",
  he("מיידי"), he("מיידית"), he("גמיש"), he("גמישה"), he("גמישות"), "שעות נוספות", he("חגים"));
const ACTION_VERB = rx(he("ניהלתי"), he("הובלתי"), he("הקמתי"), he("שיפרתי"), he("הגדלתי"), he("קיצרתי"), he("חסכתי"), he("פיתחתי"),
  he("בניתי"), he("אחראי"), he("אחראית"), he("טיפלתי"), he("הדרכתי"), he("מכרתי"), he("השגתי"), he("ייעלתי"), he("ניהול"),
  he("הובלת"), he("led"), he("managed"), he("built"), he("improved"));

function bullets(cv: CvData): string[] {
  return cv.experiences.flatMap((e) => (e.description || "").split(/\n|•|·|;|(?<=\.)\s/)).map((s) => s.trim()).filter((s) => s.length > 3);
}
function listCount(s: string): number {
  return (s || "").split(/[,،\n•·|;]/).map((x) => x.trim()).filter(Boolean).length;
}
function words(s: string): number {
  return (s.match(/[א-תa-z0-9]+/gi) || []).length;
}

// ── הציון ───────────────────────────────────────────────────────────────

export function scoreCv(cv: CvData, jobAd = ""): CvScoreResult {
  const level = detectLevel(cv, jobAd);
  const basic = level === "basic";
  const p = cv.personal;
  const text = cvText(cv);
  const exps = cv.experiences.filter((e) => e.role.trim() || e.company.trim());
  const bl = bullets(cv);
  const total = words(text);
  const tpl = CV_TEMPLATES.find((t) => t.id === cv.template);
  const checks: CvCheck[] = [];
  const add = (id: string, label: string, ok: boolean, weight: number, tip: string) => checks.push({ id, label, ok, weight, tip });

  add("name", "שם מלא", p.fullName.trim().split(/\s+/).length >= 2, 4, "כתבו שם פרטי ושם משפחה בראש הדף.");
  add("phone", "טלפון תקין", PHONE.test(p.phone || ""), 10, "בלי טלפון מעסיק לא יכול לחזור אליכם. כתבו נייד בפורמט 050-1234567.");
  add("email", "מייל תקין", EMAIL.test(p.email || ""), basic ? 4 : 6, "הוסיפו כתובת מייל רצינית, רצוי עם השם שלכם.");
  add("city", "עיר מגורים", !!p.location.trim(), basic ? 8 : 4,
    basic ? "כתבו עיר מגורים. במשרות כמו מחסן, קופה או ניקיון, מעסיקים מעדיפים מי שגר קרוב." : "ציינו עיר מגורים, מעסיקים מסננים גם לפי אזור.");
  add("title", "כותרת עם התפקיד שאתם מחפשים", !!p.title.trim(), 10,
    basic ? "כתבו מתחת לשם את סוג העבודה שאתם מחפשים, למשל: \"עובד מחסן | זמין למשמרות\"." : "כתבו מתחת לשם את שם התפקיד, בדיוק כמו במודעה.");
  add("experience", basic ? "ניסיון או עיסוק קודם" : "ניסיון תעסוקתי", exps.length > 0 || (basic && !!(cv.volunteering.trim() || cv.military?.role?.trim())), 10,
    basic ? "אין ניסיון? כתבו כל עבודה קטנה, התנדבות, שירות צבאי או לאומי, או עזרה בעסק משפחתי. גם זה ניסיון." : "הוסיפו את מקומות העבודה שלכם, מהאחרון לראשון.");
  add("desc", "תיאור קצר לכל עבודה", exps.length > 0 && exps.every((e) => (e.description || "").trim().length >= 15), basic ? 6 : 8,
    basic ? "לכל עבודה כתבו 2–3 שורות פשוטות: מה עשיתם. למשל: \"ליקוט והכנת הזמנות, עבודה עם מסופון\"." : "לכל תפקיד כתבו 2–4 שורות: מה עשיתם ומה יצא מזה.");
  add("sensitive", "בלי פרטים מיותרים (ת\"ז, גיל, מצב משפחתי)", !SENSITIVE.test(text), 5, "מחקו תעודת זהות, גיל ומצב משפחתי. לא צריך אותם, והם רק מקשים לעבור סינון.");
  add("languages", "שפות", listCount(cv.languages) > 0, basic ? 6 : 4,
    basic ? "כתבו את כל השפות שאתם מדברים, למשל עברית, רוסית, ערבית, אמהרית. בעבודה מול קהל זה יתרון גדול." : "הוסיפו שפות ורמה, למשל: אנגלית ברמה גבוהה.");
  add("template", "תבנית שמערכות סינון קוראות", !!tpl?.atsSafe, 8, `התבנית "${tpl?.labelHe ?? ""}" בנויה בעמודות. אם שולחים דרך אתרי דרושים, עדיף תבנית בעמודה אחת כמו "תמר" או "אלון".`);
  const minW = basic ? 50 : 120, maxW = basic ? 450 : 750;
  add("length", "אורך מתאים", total >= minW && total <= maxW, 5,
    total < minW ? "קורות החיים קצרים מדי. הוסיפו עוד פרטים על הניסיון והכישורים." : "קורות החיים ארוכים מדי. קצרו לעמוד אחד או שניים, ושאירו את מה שהכי רלוונטי.");

  if (basic) {
    add("availability", "זמינות (משמרות, לילות, סופ\"ש, התחלה מיידית)", AVAILABILITY.test(text), 10,
      "במשרות כאלה זמינות היא הדבר הראשון שבודקים. כתבו למשל: \"זמין למשמרות, כולל לילות וסופ\"ש. יכול להתחיל מיד\".");
    add("strengths", "חוזקות אישיות (אמינות, עבודה בצוות, שירות)", listCount(cv.skills) >= 3, 6,
      "כתבו לפחות 3 חוזקות: אמינות, דייקנות, עבודה בצוות, יחס טוב ללקוחות, עבודה פיזית.");
    add("short", "שורות קצרות וברורות", bl.length === 0 || bl.reduce((s, b) => s + b.length, 0) / bl.length <= 110, 4,
      "קצרו את השורות. מעסיק קורא מהר, ושורה קצרה וברורה עובדת יותר טוב.");
  } else {
    const sumLines = (cv.summary || "").trim();
    add("summary", "תקציר של 2–4 שורות", words(sumLines) >= 15 && words(sumLines) <= 90, 8, "כתבו בראש הדף 2–4 שורות: מי אתם, במה אתם חזקים ומה אתם מחפשים.");
    const withNum = bl.filter((b) => /\d/.test(b)).length;
    add("numbers", "הישגים עם מספרים", bl.length > 0 && withNum / bl.length >= 0.3, 10,
      "הוסיפו מספרים לפחות לשליש מהשורות: כמה, כמה זמן, כמה אחוז. למשל: \"קיצרתי את זמן הטיפול מ-3 ימים ליום אחד\".");
    add("verbs", "שורות שמתחילות בפעולה", bl.length > 0 && bl.filter((b) => ACTION_VERB.test(" " + normalize(b).slice(0, 25))).length / bl.length >= 0.4, 6,
      "פתחו כל שורה בפועל: ניהלתי, הובלתי, שיפרתי, הקמתי.");
    add("skills", "לפחות 5 כישורים", listCount(cv.skills) >= 5, 6, "הוסיפו כישורים, כלים ותוכנות. כתבו אותם בדיוק כמו במודעות.");
    add("linkedin", "קישור ללינקדאין", !!p.linkedin.trim(), 3, "הוסיפו קישור לפרופיל הלינקדאין שלכם.");
  }

  const max = checks.reduce((s, c) => s + c.weight, 0);
  const got = checks.reduce((s, c) => s + (c.ok ? c.weight : 0), 0);
  return { score: Math.round((got / max) * 100), level, checks };
}

// ── התאמה למודעה ────────────────────────────────────────────────────────

export interface JobRequirement {
  id: string;
  label: string;
  inCv: boolean;
  tip: string;
}

export interface JobMatchResult {
  match: number;
  level: CvLevel;
  requirements: JobRequirement[];
  /** הערה כללית, למשל כשהמשרה לא דורשת ניסיון. */
  notes: string[];
}

interface ReqDef { id: string; label: string; ad: RegExp; cv?: RegExp; tip: string }

/** דרישות נפוצות בכל סוגי המשרות, מהפשוטות ועד המקצועיות. */
const REQS: ReqDef[] = [
  { id: "license_b", label: "רישיון נהיגה", ad: rx("רי?שיון נהיגה", "רי?שיון ב(?:'|\\s|$)", "רי?שיון רכב"), cv: rx("רי?שיון"), tip: "אם יש לכם רישיון נהיגה, כתבו את זה בפרטים האישיים או בכישורים." },
  { id: "license_heavy", label: "רישיון משאית", ad: rx("רי?שיון (?:משאית|c1|c\\b|ג)", "משאית"), cv: rx("משאית", "c1", "רי?שיון ג"), tip: "ציינו את סוג הרישיון המדויק (C1, C)." },
  { id: "forklift", label: "רישיון מלגזה", ad: rx(he("מלגז")), tip: "יש לכם רישיון מלגזה? כתבו אותו בכישורים, זה יתרון גדול במחסנים." },
  { id: "own_vehicle", label: "רכב או קטנוע", ad: rx("רכב פרטי", "רכב משלך", "רכב צמוד", he("קטנוע"), he("אופנוע"), "בעל רכב", "בעלת רכב"), cv: rx("רכב", "קטנוע", "אופנוע"), tip: "אם יש לכם רכב או קטנוע, כתבו את זה." },
  { id: "shifts", label: "משמרות", ad: rx(he("משמרות"), he("משמרת")), cv: AVAILABILITY, tip: "כתבו שאתם זמינים למשמרות, ואילו." },
  { id: "nights", label: "לילות", ad: rx(he("לילות"), "משמרות? לילה"), cv: rx("לילות", "לילה"), tip: "המודעה מבקשת משמרות לילה. אם זה מתאים לכם, כתבו את זה." },
  { id: "weekends", label: "סופי שבוע", ad: rx('סופ"ש', "סופי שבוע", he("שישי"), he("שבת")), cv: rx('סופ"ש', "סופי שבוע", "שישי", "שבת"), tip: "כתבו אם אתם זמינים בסופי שבוע." },
  { id: "immediate", label: "התחלה מיידית", ad: rx(he("מיידי"), he("מיידית"), "זמינות מיידית"), cv: rx("מיידי", "מיד"), tip: "כתבו \"זמין להתחיל מיד\" אם זה נכון." },
  { id: "physical", label: "עבודה פיזית", ad: rx("עבודה פיזית", "הרמת משאות", "נשיאת משקל", "עמידה ממושכת", "כושר גופני"), cv: rx("פיזי", "משאות", "כושר"), tip: "כתבו שאתם בכושר טוב ולא חוששים מעבודה פיזית." },
  { id: "customer", label: "שירות לקוחות ועבודה מול קהל", ad: rx("שירות לקוחות", "תודעת שירות", "קבלת קהל", "מול קהל", "יחסי אנוש", he("שירותי")), cv: rx("שירות", "לקוחות", "קהל"), tip: "הדגישו ניסיון מול לקוחות, גם מעבודה במסעדה, בחנות או בהתנדבות." },
  { id: "sales", label: "מכירות", ad: rx(he("מכירות"), "יעדי מכירה", he("מכירה")), cv: rx("מכירות", "מכירה", "מכרתי"), tip: "כתבו ניסיון במכירות, ואם יש, גם תוצאה (\"עמדתי ביעדים\")." },
  { id: "cashier", label: "עבודה בקופה", ad: rx(he("קופה"), he("קופאי")), cv: rx("קופה", "קופאי"), tip: "עבדתם פעם בקופה? כתבו את זה במפורש." },
  { id: "teamwork", label: "עבודה בצוות", ad: rx("עבודה בצוות", "יכולת עבודה בצוות", "שחקן צוות"), cv: rx("צוות"), tip: "הוסיפו \"עבודה בצוות\" לחוזקות." },
  { id: "reliability", label: "אמינות ואחריות", ad: rx(he("אמינות"), he("אחריות"), he("רצינות"), he("דייקנות"), he("אמין")), cv: rx("אמינות", "אמין", "אחריות", "אחראי", "רציני", "דייק"), tip: "כתבו בחוזקות: אמינות, אחריות, דייקנות." },
  { id: "computer", label: "שימוש במחשב", ad: rx("ידע במחשב", "שליטה במחשב", "יישומי מחשב", "אופיס", "office"), cv: rx("מחשב", "אופיס", "office", "word", "excel", "אקסל"), tip: "ציינו את התוכנות שאתם מכירים (וורד, אקסל, מייל)." },
  { id: "excel", label: "אקסל", ad: rx("אקסל", "excel"), cv: rx("אקסל", "excel"), tip: "כתבו \"אקסל\" בכישורים, ואת הרמה." },
  { id: "english", label: "אנגלית", ad: rx(he("אנגלית"), "english"), cv: rx("אנגלית", "english"), tip: "הוסיפו אנגלית לשפות, עם רמה." },
  { id: "russian", label: "רוסית", ad: rx(he("רוסית")), tip: "הוסיפו רוסית לשפות." },
  { id: "arabic", label: "ערבית", ad: rx(he("ערבית")), tip: "הוסיפו ערבית לשפות." },
  { id: "amharic", label: "אמהרית", ad: rx(he("אמהרית")), tip: "הוסיפו אמהרית לשפות." },
  { id: "french", label: "צרפתית", ad: rx(he("צרפתית")), tip: "הוסיפו צרפתית לשפות." },
  { id: "security", label: "קורס מאבטחים או רישיון נשק", ad: rx("קורס מאבטחים", "רי?שיון נשק", "נושא נשק", he("נשק")), cv: rx("נשק", "מאבטח", "קורס אבטחה"), tip: "ציינו קורס מאבטחים, רישיון נשק או שירות קרבי." },
  { id: "first_aid", label: "עזרה ראשונה", ad: rx("עזרה ראשונה", "מגיש עזרה"), cv: rx("עזרה ראשונה"), tip: "יש לכם קורס עזרה ראשונה? כתבו אותו." },
  { id: "kitchen", label: "ניסיון במטבח", ad: rx(he("מטבח"), he("טבח"), "בטיחות מזון", "תעודת תברואן"), cv: rx("מטבח", "טבח", "מזון", "שף"), tip: "כתבו ניסיון במטבח, גם ממקום עבודה קטן." },
  { id: "warehouse", label: "ניסיון במחסן או לוגיסטיקה", ad: rx(he("מחסן"), he("ליקוט"), he("לוגיסטיקה"), he("הפצה"), he("אריזה"), "מסופון"), cv: rx("מחסן", "ליקוט", "לוגיסטיקה", "הפצה", "אריזה", "מסופון"), tip: "פרטו מה עשיתם במחסן: ליקוט, אריזה, קבלת סחורה, מסופון." },
  { id: "care", label: "טיפול באנשים (קשישים, ילדים, סיעוד)", ad: rx(he("קשישים"), he("סיעוד"), he("מטפל"), he("ילדים"), he("גן"), he("סייעת")), cv: rx("קשיש", "סיעוד", "מטפל", "ילדים", "גן", "סייע", "בייביסיטר"), tip: "כתבו כל ניסיון בטיפול: במשפחה, בבייביסיטר או בהתנדבות." },
  { id: "cleaning", label: "ניקיון", ad: rx(he("ניקיון"), he("נקיון")), cv: rx("ניקיון", "נקיון", "ניקי"), tip: "ציינו ניסיון בניקיון, גם בבתים פרטיים." },
  { id: "driving_job", label: "נהיגה ומשלוחים", ad: rx(he("משלוחים"), he("שליחויות"), he("חלוקה"), he("נהג")), cv: rx("משלוח", "שליח", "חלוקה", "נהג", "נהיגה"), tip: "כתבו ניסיון בנהיגה או במשלוחים, ואם אתם מכירים את האזור." },
  { id: "degree", label: "תואר אקדמי", ad: rx("תואר ראשון", "תואר אקדמי", "ב\\.?א\\b", "b\\.?sc", "תואר שני"), cv: rx("תואר", "b\\.?a", "b\\.?sc", "ba\\b", "בוגר", "בוגרת", "אוניברסיט", "מכללה"), tip: "פרטו את התואר בהשכלה: שם התואר, המוסד והשנה." },
];

/** מונחים באנגלית מהמודעה (SAP, CRM, Priority...) — בודקים אם מופיעים בקורות החיים. */
function latinTerms(ad: string): string[] {
  const stop = new Set(["and", "the", "for", "with", "or", "of", "to", "in", "a", "an", "is", "on", "at", "we", "you", "our"]);
  const found = (ad.match(/[A-Za-z][A-Za-z0-9+#.]{1,20}/g) || []).map((w) => w.replace(/\.$/, ""));
  const uniq = new Map<string, string>();
  for (const w of found) {
    const k = w.toLowerCase();
    if (stop.has(k) || k.length < 2 || ["excel", "english", "office", "word"].includes(k)) continue;
    if (!uniq.has(k)) uniq.set(k, w);
  }
  return [...uniq.values()].slice(0, 12);
}

export function matchJob(cv: CvData, jobAd: string): JobMatchResult {
  const ad = normalize(jobAd);
  const text = cvText(cv);
  const level = detectLevel(cv, jobAd);
  const requirements: JobRequirement[] = [];
  for (const r of REQS) {
    if (!r.ad.test(ad)) continue;
    requirements.push({ id: r.id, label: r.label, inCv: (r.cv ?? r.ad).test(text), tip: r.tip });
  }
  for (const term of latinTerms(jobAd)) {
    const esc = term.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    requirements.push({ id: "t:" + term.toLowerCase(), label: term, inCv: new RegExp(`(^|[^a-z0-9])${esc}([^a-z0-9]|$)`, "i").test(text),
      tip: `המודעה מזכירה "${term}". אם יש לכם ניסיון עם זה, כתבו את המילה בדיוק ככה.` });
  }
  const notes: string[] = [];
  const years = ad.match(/(\d+)\+?\s*(?:שנות|שנים של)\s*ניסיון|ניסיון של\s*(\d+)/);
  if (years) notes.push(`המודעה מבקשת ${years[1] || years[2]} שנות ניסיון. כתבו תאריכים ברורים לכל עבודה, כדי שיראו את הוותק.`);
  if (/ללא ניסיון|אין צורך בניסיון|לא נדרש ניסיון|גם ללא ניסיון/.test(ad)) notes.push("המשרה לא דורשת ניסיון. הדגישו זמינות, אמינות ורצון ללמוד.");
  if (requirements.length === 0) notes.push("לא מצאנו דרישות מוכרות במודעה. ודאו שהעתקתם את כל המודעה, כולל הדרישות.");
  const ok = requirements.filter((r) => r.inCv).length;
  const match = requirements.length ? Math.round((ok / requirements.length) * 100) : 0;
  requirements.sort((a, b) => Number(a.inCv) - Number(b.inCv));
  return { match, level, requirements, notes };
}
