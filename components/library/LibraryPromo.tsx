"use client";

import Link from "next/link";
import catalog from "@/lib/libraryCatalog.json";
import { LIBRARY_PRODUCT } from "@/lib/plans";

const T = catalog.totals;

/** מדור בדף הבית, אחרי היועץ והסקאוט: ספריית המדריכים למי שעושה הכול לבד. */
export default function LibraryPromo() {
  return (
    <section className="py-10 md:py-16 px-4 md:px-6" dir="rtl">
      <div className="wh-acc max-w-5xl mx-auto rounded-3xl overflow-hidden grid md:grid-cols-[1.2fr_1fr]" style={{ background: "var(--acc-panel)", border: "1px solid var(--acc-border)" }}>
        <div className="p-6 sm:p-9">
          <span className="inline-block text-xs font-bold px-3 py-1 rounded-full mb-3" style={{ background: "#F5CF47", color: "#1F1B10" }}>חדש · ספריית המדריכים</span>
          <h2 className="acc-text text-2xl sm:text-3xl font-extrabold tracking-[-0.02em] leading-tight">לאלה שיכולים לעשות הכול לבד, יצרנו ספריית מדריכים</h2>
          <p className="acc-muted text-sm sm:text-base mt-3 leading-relaxed">
            {T.guides} מדריכים מעשיים: כיוון, קורות חיים, לינקדאין, ראיונות, משא ומתן על שכר, ורובריקה שלמה להייטק ובינה מלאכותית. לכל מדריך יש סרטון, מצגת ודפי משימות.
          </p>
          <ul className="grid grid-cols-2 gap-2 mt-5 text-sm">
            {[`📘 ${T.guides} מדריכים`, `🎬 ${T.videos} סרטונים`, `🖼️ ${T.guides} מצגות`, `✍️ ${T.tasks} משימות`].map((x) => (
              <li key={x} className="rounded-xl px-3 py-2 acc-text font-semibold" style={{ background: "var(--acc-panel-2)", border: "1px solid var(--acc-border)" }}>{x}</li>
            ))}
          </ul>
          <div className="flex flex-wrap items-center gap-3 mt-6">
            <Link href="/library" className="inline-flex items-center gap-2 rounded-2xl px-6 py-3 font-extrabold transition hover:brightness-95" style={{ background: "#F5CF47", color: "#1F1B10" }}>
              לכל הפרטים ותוכן העניינים <span aria-hidden>←</span>
            </Link>
            <span className="acc-muted text-sm"><span className="line-through opacity-70">שווי מעל ₪1,500</span> · <b className="acc-text">₪{LIBRARY_PRODUCT.price} במחיר השקה</b></span>
          </div>
        </div>
        <div className="hidden md:flex items-center justify-center p-8" style={{ background: "linear-gradient(135deg, #F5CF47 0%, #F8DD7A 100%)" }} aria-hidden>
          <div className="relative w-52 h-64">
            {["#1C1C1E", "#3A3A3F", "#FFFFFF"].map((bg, i) => (
              <div key={bg} className="absolute rounded-2xl shadow-xl flex flex-col justify-end p-4"
                style={{ inset: 0, background: bg, transform: `rotate(${(i - 1) * 7}deg) translate(${(i - 1) * 14}px, ${(1 - i) * 6}px)`, color: i === 2 ? "#1C1C1E" : "#FFFFFF" }}>
                {i === 2 && (<>
                  <span className="text-3xl">📚</span>
                  <span className="font-extrabold text-lg leading-tight mt-2">ספריית המדריכים</span>
                  <span className="text-xs opacity-60 mt-1">Work Hunter</span>
                </>)}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
