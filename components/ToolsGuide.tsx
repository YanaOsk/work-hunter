"use client";

import Link from "next/link";
import { AppMode } from "@/lib/types";
import { useLanguage } from "./LanguageProvider";

/** "איזה כלי מתאים לי?" — הסבר קצר בדף הבית: למי כל כלי ומה מקבלים. */
export default function ToolsGuide({ onChoose }: { onChoose: (mode: AppMode) => void }) {
  const { lang } = useLanguage();
  const he = lang === "he";

  const tools = he
    ? [
        { icon: "🧭", name: "יועץ הקריירה AI", who: "מתחילים מחדש, מרגישים תקועים או רוצים להחליף מקצוע ולא יודעים לאן?", what: "יועץ חכם של בינה מלאכותית, לא בן אדם. זמין בכל שעה: אבחון קצר, ובסופו כיוון ברור ותוכנית צעדים.", includes: ["בודקים במה אתם טובים ומה מתאים לאופי שלכם", "מקבלים כיוון: איזו עבודה, לימודים או עסק משלכם", "משפרים יחד את קורות החיים", "מתאמנים על ראיון עבודה לפני הראיון האמיתי", "מקבלים תוכנית ברורה: מה עושים, צעד אחרי צעד", "שואלים את יועץ ה-AI כל שאלה, בצ\u0027אט, בכל שעה"], cta: "לייעוץ", go: () => onChoose("advisor") },
        { icon: "🔎", name: "סקאוט, הרובוט שלנו", who: "יודעים מה אתם מחפשים?", what: "רובוט חיפוש חכם שסורק בשבילכם את כל אתרי הדרושים, ומביא משרות לפי התנאים שלכם: אזור, שעות, שכר וניסיון.", includes: ["שיחה קצרה עם הרובוט: רקע, ניסיון ומה אתם מחפשים", "אזור, מרחק נסיעה, שכר ואילוצים אישיים", "חיפוש ב-LinkedIn, AllJobs, ג\u0027ובמאסטר, דרושים וקבוצות פייסבוק", "רשימת משרות מדורגת לפי התאמה, עם קישור ישיר לכל אחת"], cta: "למצוא משרות", go: () => onChoose("jobs") },
        { icon: "📄", name: "קורות חיים", who: "צריכים קורות חיים, או לשפר את מה שיש?", what: "מדביקים מודעה ומספרים על עצמכם, ומקבלים קורות חיים מותאמים למשרה, עם ציון ותיקונים.", includes: ["קורות חיים שמותאמים למשרה שבחרתם", "20 עיצובים מוכנים לבחירה", "ציון לקורות החיים, ומה כדאי לתקן", "בודקים מה המעסיק מבקש ומה חסר אצלכם", "עוזרים לנסח יפה יותר, ומתרגמים לאנגלית", "מעלים קורות חיים קיימים, ומורידים PDF מוכן"], cta: "לבניית קורות חיים", href: "/cv-builder" },
        { icon: "📚", name: "ספריית המדריכים", who: "מעדיפים לעשות הכול לבד?", what: "27 מדריכים מעשיים עם סרטונים ומשימות, מכיוון ועד חוזה.", includes: ["27 מדריכים מעוצבים ב-PDF", "סרטון קצר ומצגת לכל מדריך", "265 משימות להדפסה או להקלדה בקובץ", "כיוון, קורות חיים, לינקדאין, ראיונות ושכר", "רובריקה להייטק ובינה מלאכותית"], cta: "לספרייה", href: "/library" },
      ]
    : [
        { icon: "🧭", name: "Career advisor", who: "Starting over, feeling stuck or want to switch careers?", what: "A short assessment that ends with a clear direction and next steps.", cta: "Get advice", go: () => onChoose("advisor") },
        { icon: "🔎", name: "Scout", who: "Know what you're looking for?", what: "Scout searches every job board and brings jobs that fit your terms.", cta: "Find jobs", go: () => onChoose("jobs") },
        { icon: "📄", name: "Resume", who: "Need a resume, or a better one?", what: "Paste a job ad, tell us about yourself, get a resume tailored to it.", cta: "Build a resume", href: "/cv-builder" },
        { icon: "📚", name: "Guide library", who: "Prefer to do it yourself?", what: "27 practical guides with videos and tasks.", cta: "Open the library", href: "/library" },
      ];

  return (
    <section className="py-10 md:py-16 px-4 md:px-6" dir={he ? "rtl" : "ltr"}>
      <div className="max-w-5xl mx-auto">
        <h2 className="text-2xl sm:text-3xl font-bold text-white text-center tracking-[-0.02em]">{he ? "איזה כלי מתאים לי?" : "Which tool is for me?"}</h2>
        <p className="text-white/55 text-sm sm:text-base text-center mt-2 mb-8">{he ? "ארבעה כלים, כל אחד לשלב אחר בחיפוש." : "Four tools, one for each stage of the search."}</p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {tools.map((t) => {
            const btn = "mt-auto inline-flex items-center gap-1.5 text-sm font-bold text-[#B8860B] hover:underline";
            return (
              <div key={t.name} className="flex flex-col rounded-2xl p-5 border border-white/10 bg-white/[0.03]">
                <div className="text-2xl mb-2" aria-hidden>{t.icon}</div>
                <h3 className="text-white font-extrabold text-lg">{t.name}</h3>
                <p className="text-white font-semibold text-sm mt-1.5 leading-relaxed">{t.who}</p>
                <p className="text-white/60 text-sm mt-1 mb-3 leading-relaxed">{t.what}</p>
                {"includes" in t && Array.isArray(t.includes) && (
                  <details className="group mb-4 rounded-xl border border-white/10 bg-white/[0.03]">
                    <summary className="cursor-pointer list-none flex items-center justify-between gap-2 px-3 py-2 text-sm font-bold text-white [&::-webkit-details-marker]:hidden">
                      {he ? "מה זה כולל?" : "What\u0027s included?"}
                      <span className="text-white/50 transition-transform group-open:rotate-180" aria-hidden>⌄</span>
                    </summary>
                    <ul className="px-3 pb-3 flex flex-col gap-1.5">
                      {t.includes.map((x: string) => (
                        <li key={x} className="flex gap-2 text-sm text-white/70 leading-relaxed"><span className="text-[#B8860B] font-bold" aria-hidden>✓</span>{x}</li>
                      ))}
                    </ul>
                  </details>
                )}
                {"href" in t && t.href ? (
                  <Link href={t.href} className={btn}>{t.cta} <span aria-hidden>{he ? "←" : "→"}</span></Link>
                ) : (
                  <button type="button" onClick={"go" in t ? t.go : undefined} className={btn + " text-start"}>{t.cta} <span aria-hidden>{he ? "←" : "→"}</span></button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
