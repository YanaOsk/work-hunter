import type { Metadata } from "next";
import Link from "next/link";
import SiteFooter from "@/components/SiteFooter";
import { BUSINESS } from "@/lib/business";
import { LIBRARY_PRODUCT, ONE_TIME_PRODUCTS } from "@/lib/plans";

export const metadata: Metadata = {
  title: "תנאי שימוש | Work Hunter",
  description: "תנאי השימוש של Work Hunter — הגדרות, זכויות, מגבלות ומדיניות ביטול.",
};

const LAST_UPDATED = "29 בדצמבר 2026";
const COMPANY = "Work Hunter";
const EMAIL = BUSINESS.email;
// טלפון וכתובת נוספו לבקשת דביר, 29.12.2026 (נדרש לאישור הסליקה)
const OPERATOR = BUSINESS.operator;

export default function TermsPage() {
  return (
    <>
    <div style={{ background: "var(--background)" }} className="min-h-screen ">
      <div className="max-w-3xl mx-auto px-5 py-16 sm:py-24" dir="rtl">

        <Link href="/" className="text-purple-400 hover:text-purple-300 text-sm transition mb-10 inline-block">
          חזרה לעמוד הראשי
        </Link>

        <h1 className="text-3xl sm:text-4xl font-bold text-white mb-2">תנאי שימוש</h1>
        <p className="text-white/40 text-sm mb-12">עודכן לאחרונה: {LAST_UPDATED}</p>

        <div className="space-y-10 text-white/70 leading-relaxed text-[15px]">

          <section>
            <h2 className="text-white font-semibold text-lg mb-3">1. הסכמה לתנאים</h2>
            <p>
              ברוכים הבאים ל-{COMPANY}. השירות מופעל על ידי {OPERATOR} (להלן: &quot;אנחנו&quot;).
              השימוש באתר מהווה הסכמה מלאה לתנאי שימוש אלה ולמדיניות הפרטיות. אם אינכם מסכימים לתנאים, אנא הפסיקו את השימוש.
            </p>
            <p className="mt-3">
              השימוש בשירות מותר מגיל 16. רכישת מסלול בתשלום מותרת מגיל 18, או מתחת לגיל 18 באישור הורה או אפוטרופוס.
            </p>
          </section>

          <section>
            <h2 className="text-white font-semibold text-lg mb-3">2. תיאור השירות</h2>
            <p>
              {COMPANY} היא פלטפורמת ייעוץ קריירה מבוססת בינה מלאכותית המציעה:
            </p>
            <ul className="space-y-2 list-disc list-inside marker:text-purple-400 mt-2">
              <li>אבחון כישורים ומיפוי חוזקות.</li>
              <li>ניתוח כיוון קריירה — שכיר, עצמאי או לימודים.</li>
              <li>בנייה ושיפור קורות חיים בעזרת AI.</li>
              <li>ייעוץ אסטרטגיית חיפוש עבודה ושוק נסתר.</li>
              <li>ראיונות דמה עם פידבק בשיטת STAR.</li>
              <li>חיפוש משרות מותאם אישית (בתלות בזמינות השירות).</li>
            </ul>
            <p className="mt-3">
              השירות אינו מהווה ייעוץ משפטי, פיננסי, פסיכולוגי, רפואי או ייעוץ תעסוקתי מוסמך,
              ואינו תחליף לאיש מקצוע. תוצאות ה-AI הן המלצות כלליות בלבד, וההחלטות הסופיות נתונות למשתמש.
            </p>
          </section>

          <section>
            <h2 className="text-white font-semibold text-lg mb-3">2א. בינה מלאכותית יכולה לטעות</h2>
            <p>
              חלק גדול מהשירות מופק באופן אוטומטי על ידי מערכות בינה מלאכותית (AI). מערכות כאלה עלולות לטעות,
              להשמיט פרטים, להציג מידע לא מדויק או לא עדכני, או לתת המלצה שאינה מתאימה לכם. לכן:
            </p>
            <ul className="space-y-2 list-disc list-inside marker:text-purple-400 mt-2">
              <li>יש לבדוק כל תוכן לפני שמשתמשים בו, ובמיוחד קורות חיים, מכתבים מקדימים ופרטים שנשלחים למעסיקים.</li>
              <li>איננו מתחייבים שתמצאו עבודה, שתוזמנו לראיון, או שתקבלו שכר או תנאים מסוימים.</li>
              <li>אבחוני אישיות וכיווני קריירה הם כלי עזר להתבוננות, ולא אבחון מקצועי או פסיכולוגי.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-white font-semibold text-lg mb-3">2ב. משרות ומעסיקים של צד שלישי</h2>
            <p>
              המשרות שמוצגות בשירות נאספות ממקורות ציבוריים ומאתרים של צד שלישי. איננו המעסיקים,
              איננו מתווכים בהעסקה, ואיננו בודקים את המעסיקים, את נכונות המודעות או את זמינותן.
              משרה עשויה להיות מאוישת, לא מדויקת או לא אמינה.
            </p>
            <p className="mt-3">
              לעולם אין לשלם כסף למעסיק כתנאי לקבלה לעבודה, ואין למסור פרטים רגישים (כמו פרטי חשבון בנק או כרטיס אשראי)
              לפני שבדקתם את המעסיק. כל קשר עם מעסיק הוא באחריותכם בלבד.
            </p>
          </section>

          <section>
            <h2 className="text-white font-semibold text-lg mb-3">2ג. אחריות המשתמש</h2>
            <p>
              השימוש בשירות, וכל החלטה שתקבלו בעקבותיו, הם באחריותכם המלאה והבלעדית. בכלל זה:
              ההחלטה להגיש מועמדות, לעזוב עבודה, לבחור תחום לימודים או כיוון קריירה, והתוכן שאתם שולחים בשמכם.
              אתם אחראים לכך שהמידע שאתם מזינים נכון, שיש לכם זכות להשתמש בו, ושהוא אינו פוגע בזכויות של אחרים.
            </p>
          </section>

          <section>
            <h2 className="text-white font-semibold text-lg mb-3">3. חשבון משתמש</h2>
            <p>
              אתם אחראים לשמירת פרטי הגישה לחשבונכם ולכל פעילות שמתבצעת תחתיו.
              בעת הרשמה עליכם למסור פרטים מדויקים ועדכניים. אין להעביר גישה לחשבון לאחרים.
              אנו שומרים לעצמנו את הזכות להשעות או לסגור חשבון שמפר את התנאים.
            </p>
          </section>

          <section>
            <h2 className="text-white font-semibold text-lg mb-3">4. מסלולים ותשלום</h2>

            <div className="space-y-4">
              <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                <p className="text-white font-medium mb-1">תוכנית חינמית</p>
                <p className="text-sm">גישה חלקית לכלים — אבחון, ניתוח כיוון, ותצוגה מוגבלת של סיכומים. ללא הגבלת זמן.</p>
              </div>
              <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                <p className="text-white font-medium mb-1">מנוי שבועי — ₪25</p>
                <p className="text-sm">גישה מלאה לכל הכלים למשך 7 ימים ממועד הרכישה. תשלום חד-פעמי.</p>
              </div>
              <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                <p className="text-white font-medium mb-1">מנוי חודשי — ₪49</p>
                <p className="text-sm">גישה מלאה למשך 30 יום ממועד הרכישה. תשלום חד-פעמי.</p>
              </div>
              <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                <p className="text-white font-medium mb-1">מנוי ל-3 חודשים — ₪99</p>
                <p className="text-sm">גישה מלאה למשך 90 יום ממועד הרכישה. תשלום חד-פעמי.</p>
              </div>
              <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                <p className="text-white font-medium mb-1">מנוי שנתי — ₪249</p>
                <p className="text-sm">גישה מלאה למשך 365 יום ממועד הרכישה. תשלום חד-פעמי.</p>
              </div>
              <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                <p className="text-white font-medium mb-1">{LIBRARY_PRODUCT.nameHe} — ₪{LIBRARY_PRODUCT.price}</p>
                <p className="text-sm">מדריכים, סרטונים, מצגות ודפי משימות דיגיטליים, עם גישה קבועה בקישור אישי. תשלום חד-פעמי, בלי צורך בחשבון.</p>
              </div>
              <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                <p className="text-white font-medium mb-2">רכישות חד-פעמיות</p>
                <ul className="text-sm space-y-1.5">
                  {ONE_TIME_PRODUCTS.map((p) => (
                    <li key={p.id}>{p.nameHe} — ₪{p.price}: {p.featuresHe.join(", ")}.</li>
                  ))}
                </ul>
              </div>
            </div>

            <p className="mt-4">
              המחירים המוצגים הם המחירים הסופיים לתשלום. העסק הוא עוסק פטור, ולכן לא נגבה מע&quot;מ. התשלום מתבצע בדף המאובטח של Morning (חשבונית ירוקה),
              והקבלה נשלחת למייל. אנו עשויים לשנות מחירים מעת לעת. שינוי מחיר לא חל על מסלול שכבר נרכש.
            </p>
          </section>

          <section>
            <h2 className="text-white font-semibold text-lg mb-3">5. מדיניות ביטול והחזר</h2>
            <p>
              השירות הוא שירות דיגיטלי של מידע ותוכן, שנפתח לשימוש מיד עם התשלום. בהתאם לסעיף 14ג(ד) לחוק הגנת הצרכן,
              התשנ&quot;א-1981, זכות הביטול בעסקת מכר מרחוק אינה חלה על מידע ותוכן דיגיטלי שאספקתם החלה.
              לכן, ברגע שהמסלול נפתח ונעשה בו שימוש, לא יינתן החזר כספי, מלא או חלקי, גם אם לא ניצלתם את כל תקופת המסלול.
            </p>
            <p className="mt-3">
              סעיף זה חל על כל מה שנמכר באתר: המנויים, הרכישות החד-פעמיות וספריית המדריכים.
            </p>
            <p className="mt-3">
              <span className="text-white/90 font-medium">לפני כל שימוש:</span> אם רכשתם מסלול ולא השתמשתם בו כלל, אפשר לבקש ביטול
              בתוך 14 ימים מהרכישה. במקרה כזה יוחזר התשלום בניכוי דמי ביטול של 5% מהמחיר או 100 ₪, הנמוך מביניהם, כקבוע בחוק.
            </p>
            <p className="mt-3">
              <span className="text-white/90 font-medium">תקלה מצדנו:</span> אם נתקלתם בתקלה טכנית שמנעה לחלוטין גישה לשירות, פנו אלינו תוך 72 שעות מהרכישה
              ב-<a href={`mailto:${EMAIL}`} className="text-purple-400 hover:text-purple-300 underline" dir="ltr">{EMAIL}</a> ונבחן כל מקרה לגופו.
            </p>
            <p className="mt-3">
              <strong className="text-white/80">ללא חידוש אוטומטי:</strong> כל המנויים נרכשים בתשלום חד-פעמי דרך Morning (חשבונית ירוקה), ואינם מתחדשים אוטומטית.
              בסוף התקופה הגישה המלאה מסתיימת, ואפשר לרכוש מסלול חדש בכל עת. פרטי כרטיס האשראי אינם נשמרים אצלנו.
            </p>
          </section>

          <section>
            <h2 className="text-white font-semibold text-lg mb-3">6. שימוש מותר ואסור</h2>
            <p className="text-white/90 font-medium mb-2">מותר:</p>
            <ul className="space-y-1.5 list-disc list-inside marker:text-green-400">
              <li>שימוש אישי לצורכי חיפוש עבודה, פיתוח קריירה ושיפור מקצועי.</li>
              <li>שיתוף ממצאים עם יועץ קריירה או מנטור אישי.</li>
            </ul>
            <p className="text-white/90 font-medium mt-4 mb-2">אסור:</p>
            <ul className="space-y-1.5 list-disc list-inside marker:text-rose-400">
              <li>שימוש מסחרי — מכירה חוזרת, שיווק, שילוב בשירותים של צד שלישי — ללא אישור בכתב.</li>
              <li>יצירת חשבונות מרובים לעקיפת הגבלות שימוש.</li>
              <li>הזנת מידע שגוי, מטעה או פוגעני למערכת.</li>
              <li>ניסיון לפרוץ, לעקוף, להנדס לאחור או לגרד נתונים מהשירות.</li>
              <li>שימוש אוטומטי (bots, scrapers) ללא הסכמה מפורשת.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-white font-semibold text-lg mb-3">7. קניין רוחני</h2>
            <p>
              כל הטכנולוגיה, הקוד, העיצוב, הפרומפטים והמתודולוגיה של {COMPANY} הם קניין
              בלעדי של החברה ומוגנים בזכויות יוצרים וסימני מסחר. השימוש בשירות אינו מקנה
              זכות כלשהי בקניין הרוחני.
            </p>
            <p className="mt-3">
              תוכן שאתם מזינים (קורות חיים, תשובות) נשאר בבעלותכם המלאה. אתם מעניקים לנו
              רישיון מוגבל לעבד אותו לצורך מתן השירות בלבד.
            </p>
          </section>

          <section>
            <h2 className="text-white font-semibold text-lg mb-3">8. הגבלת אחריות</h2>
            <p>
              השירות ניתן &quot;כמות שהוא&quot; (AS IS) ו&quot;כפי שהוא זמין&quot;. איננו מתחייבים שהשירות יהיה זמין תמיד או נקי מתקלות,
              שתוצאות ה-AI יהיו מדויקות, או שהמשרות המוצגות יתאימו לצרכיכם.
            </p>
            <p className="mt-3">
              במידה המרבית שהדין מתיר, לא נישא באחריות לכל נזק, הפסד או הוצאה, ישירים או עקיפים,
              הנובעים מהשימוש בשירות או מהסתמכות עליו, ובכלל זה: אובדן הזדמנות תעסוקתית, אובדן הכנסה,
              החלטות קריירה או לימודים, או קשר עם מעסיק או צד שלישי.
            </p>
            <p className="mt-3">
              בכל מקרה, האחריות הכוללת שלנו לא תעלה על הסכום ששילמתם לנו בשלושת החודשים שקדמו לאירוע
              שבגינו נתבעת האחריות.
            </p>
          </section>

          <section>
            <h2 className="text-white font-semibold text-lg mb-3">9. שינויים בשירות</h2>
            <p>
              אנו שומרים לעצמנו את הזכות לשנות, להוסיף או להסיר פיצ׳רים מהשירות בכל עת.
              שינויים מהותיים יפורסמו מראש. הפסקת שירות מוחלטת תיעשה עם הודעה מוקדמת של
              לפחות 30 יום, ומנויים פעילים יקבלו החזר יחסי.
            </p>
          </section>

          <section>
            <h2 className="text-white font-semibold text-lg mb-3">10. שיפוי</h2>
            <p>
              אתם מתחייבים לשפות את {COMPANY} מפני כל תביעה, הפסד או נזק שינבעו
              משימוש בלתי מורשה בשירות, הפרת תנאי שימוש אלה, או הפרת זכויות של צד שלישי.
            </p>
          </section>

          <section>
            <h2 className="text-white font-semibold text-lg mb-3">11. דין חל וסמכות שיפוט</h2>
            <p>
              תנאים אלה כפופים לדיני מדינת ישראל. כל סכסוך יידון בבתי המשפט המוסמכים
              במחוז תל אביב, בכפוף לניסיון ראשוני ליישוב בדרכי גישור.
            </p>
          </section>

          <section>
            <h2 className="text-white font-semibold text-lg mb-3">12. יצירת קשר</h2>
            <p>
              מפעיל השירות: {OPERATOR}. לשאלות, בקשות ביטול, הצעות או תלונות:
            </p>
            <ul className="mt-2 space-y-1.5">
              <li>טלפון: <a href={BUSINESS.phoneHref} className="text-purple-400 hover:text-purple-300 underline" dir="ltr">{BUSINESS.phone}</a></li>
              <li>כתובת: {BUSINESS.addressHe}</li>
              <li>מייל: <a href={`mailto:${EMAIL}`} className="text-purple-400 hover:text-purple-300 underline" dir="ltr">{EMAIL}</a></li>
            </ul>
          </section>

        </div>

        <div className="mt-16 pt-8 border-t border-white/10 flex flex-wrap gap-4 text-white/30 text-sm">
          <Link href="/privacy" className="hover:text-white/60 transition">מדיניות פרטיות</Link>
          <Link href="/" className="hover:text-white/60 transition">עמוד ראשי</Link>
        </div>

      </div>
    </div>
    <SiteFooter />
    </>
  );
}
