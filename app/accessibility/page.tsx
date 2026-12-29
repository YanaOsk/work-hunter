import type { Metadata } from "next";
import Link from "next/link";
import SiteFooter from "@/components/SiteFooter";
import { BUSINESS } from "@/lib/business";

export const metadata: Metadata = {
  title: "הצהרת נגישות | Work Hunter",
  description: "הצהרת הנגישות של Work Hunter ודרכי פנייה בנושא נגישות.",
};

const LINK = "text-purple-400 hover:text-purple-300 underline";

export default function AccessibilityPage() {
  return (
    <>
      <div style={{ background: "var(--background)" }} className="min-h-screen">
        <div className="max-w-3xl mx-auto px-5 py-16 sm:py-24" dir="rtl">
          <Link href="/" className="text-purple-400 hover:text-purple-300 text-sm transition mb-10 inline-block">
            חזרה לעמוד הראשי
          </Link>
          <h1 className="text-3xl sm:text-4xl font-bold text-white mb-2">הצהרת נגישות</h1>
          <p className="text-white/40 text-sm mb-12">עודכן לאחרונה: 29 בדצמבר 2026</p>

          <div className="space-y-10 text-white/70 leading-relaxed text-[15px]">
            <section>
              <h2 className="text-white font-semibold text-lg mb-3">המטרה שלנו</h2>
              <p>
                אנחנו רוצים שכל אחד ואחת יוכלו להשתמש ב-Work Hunter, ושואפים לעמוד בתקן הישראלי ת&quot;י 5568 ברמה AA.
              </p>
            </section>
            <section>
              <h2 className="text-white font-semibold text-lg mb-3">מה המצב היום</h2>
              <p>
                האתר עוד לא עבר בדיקה של מורשה נגישות, וייתכן שחלקים ממנו עדיין לא נגישים לגמרי.
              </p>
            </section>
            <section>
              <h2 className="text-white font-semibold text-lg mb-3">נתקלתם בבעיה או צריכים התאמה?</h2>
              <p>
                כתבו לנו באיזה עמוד זה קרה, מה ניסיתם לעשות ובאיזה מכשיר. אם חלק מהאתר לא נגיש לכם,
                נעזור לקבל את המידע או השירות בדרך אחרת.
              </p>
              <ul className="mt-3 space-y-1.5">
                <li>טלפון: <a href={BUSINESS.phoneHref} className={LINK} dir="ltr">{BUSINESS.phone}</a></li>
                <li>מייל: <a href={`mailto:${BUSINESS.email}`} className={LINK} dir="ltr">{BUSINESS.email}</a></li>
              </ul>
            </section>
          </div>
        </div>
      </div>
      <SiteFooter />
    </>
  );
}
