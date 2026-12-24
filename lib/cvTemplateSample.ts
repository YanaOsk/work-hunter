import type { CvData, CvTemplate } from "./cvBuilder";
import { getSampleCv } from "./cvSamples";

// Neutral illustrated portrait (no real person) used to preview photo layouts.
const AVATAR_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 240">
<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d9dde4"/><stop offset="1" stop-color="#b7bec9"/></linearGradient></defs>
<rect width="200" height="240" fill="url(#bg)"/>
<circle cx="100" cy="96" r="44" fill="#8a7466"/>
<path d="M30 240c4-52 34-80 70-80s66 28 70 80z" fill="#3f4a5a"/>
<path d="M78 150h44l-6 22h-32z" fill="#8a7466"/>
<path d="M56 90c0-30 20-50 44-50s44 18 44 46c-8-14-22-22-44-22s-36 10-44 26z" fill="#3a2e28"/>
</svg>`;

export const SAMPLE_PHOTO = `data:image/svg+xml;base64,${typeof btoa === "function" ? btoa(AVATAR_SVG) : Buffer.from(AVATAR_SVG).toString("base64")}`;

/** A complete CV (every section filled) for previewing templates. */
export function getTemplateShowcaseCv(
  lang: "he" | "en",
  opts: { template?: CvTemplate; photo?: boolean; accent?: string; long?: boolean } = {},
): CvData {
  const base = getSampleCv("product-manager", lang)!;
  const he = lang === "he";
  const cv: CvData = {
    ...base,
    template: opts.template ?? base.template,
    accentColor: opts.accent ?? "#2563eb",
    personal: { ...base.personal, photo: opts.photo ? SAMPLE_PHOTO : "", website: "michalcohen.dev" },
    military: he
      ? { unit: "חיל המודיעין", role: "קצינת מבצעים", start: "2013", end: "2015", reserveDuty: true }
      : { unit: "IDF Intelligence Corps", role: "Operations Officer", start: "2013", end: "2015", reserveDuty: true },
    volunteering: he
      ? "מנטורית בתוכנית ״Women in Product״ — ליווי 12 מנהלות מוצר בתחילת דרכן (2022–היום)."
      : "Mentor at the \"Women in Product\" program — coaching 12 early-career product managers (2022–present).",
    languages: he ? "עברית — שפת אם, אנגלית — רמה גבוהה, ספרדית — בסיסית" : "Hebrew — Native, English — Fluent, Spanish — Basic",
  };
  if (opts.long) {
    const more = he
      ? [
          { role: "אנליסטית מוצר", company: "Check Point", start: "2017-09", end: "2019-07", desc: "- ניתוח נתוני שימוש ב-SQL ו-Tableau עבור 40 לקוחות Enterprise\n- הגדרת KPIs למוצר חדש שהגיע ל-$2M ARR בשנה הראשונה\n- עבודה צמודה עם צוותי מכירות ו-Customer Success" },
          { role: "מנהלת קהילה", company: "Waze", start: "2015-10", end: "2017-08", desc: "- ניהול קהילת עורכי מפה של 5,000 מתנדבים\n- בניית תהליך onboarding שהכפיל את שימור המתנדבים\n- הפקת 3 כנסי קהילה ארציים" },
          { role: "עוזרת מחקר", company: "האוניברסיטה העברית", start: "2014-01", end: "2015-09", desc: "איסוף וניתוח נתונים למחקר בכלכלה התנהגותית, כולל כתיבת סקירות ספרות והכנת מצגות לכנסים בינלאומיים." },
        ]
      : [
          { role: "Product Analyst", company: "Check Point", start: "2017-09", end: "2019-07", desc: "- Analysed usage data in SQL and Tableau for 40 enterprise accounts\n- Defined KPIs for a new product that reached $2M ARR in year one\n- Partnered closely with Sales and Customer Success" },
          { role: "Community Manager", company: "Waze", start: "2015-10", end: "2017-08", desc: "- Managed a 5,000-volunteer map-editor community\n- Built an onboarding flow that doubled volunteer retention\n- Produced 3 national community conferences" },
          { role: "Research Assistant", company: "Hebrew University", start: "2014-01", end: "2015-09", desc: "Collected and analysed data for behavioural-economics research, wrote literature reviews and prepared slides for international conferences." },
        ];
    cv.experiences = [
      ...cv.experiences,
      ...more.map((m, i) => ({ id: `long${i}`, role: m.role, company: m.company, location: he ? "ישראל" : "Israel", start: m.start, end: m.end, current: false, description: m.desc })),
    ];
    cv.educations = [
      ...cv.educations,
      { id: "long-edu", degree: he ? "תואר שני במנהל עסקים (MBA)" : "MBA", school: he ? "אוניברסיטת תל אביב" : "Tel Aviv University", location: "", start: "2020", end: "2022", current: false, description: "" },
    ];
  }
  return cv;
}
