"use client";

import { PLANS } from "@/lib/plans";

const FEATURES_EN = ["Unlimited Scout job search", "Unlimited career advisor", "Professional AI CV builder", "CV analysis and upgrade", "Smart CV translation (Hebrew ↔ English)"];

/** מה שרואה מי שחיפש בלי מנוי: כמה משרות נמצאו, ומה המנוי כולל. בלי שום פרט על המשרות. */
export default function ScoutGate({ count, facts = [], searching, lang, onChoose, credit }: {
  count: number;
  /** נתונים כלליים על המשרות (אחוז, אזור, מהבית). בלי שמות */
  facts?: string[];
  searching: boolean;
  lang: string;
  onChoose: () => void;
  /** שיחת סקאוט שכבר נקנתה ועוד לא נוצלה */
  credit?: { label: string; busy: boolean; onUse: () => void } | null;
}) {
  const he = lang === "he";
  if (searching) {
    return (
      <div className="flex flex-col items-center py-20 gap-4 text-center" role="status">
        <div className="w-8 h-8 rounded-full border-2 border-purple-500 border-t-transparent animate-spin" />
        <p className="text-white text-lg font-semibold">{he ? "הסקאוט עדיין מחפש" : "Scout is still searching"}</p>
        <p className="text-white/60 text-sm">{he ? (count === 1 ? "בינתיים נמצאה משרה אחת" : `בינתיים נמצאו ${count} משרות`) : `${count} found so far`}</p>
      </div>
    );
  }
  // הסקאוט ראשון ברשימה, כי בגללו הגיעו לכאן
  const features = he ? [...PLANS.monthly.featuresHe].reverse() : FEATURES_EN;
  return (
    <section className="bg-white/5 border border-purple-500/30 rounded-3xl px-5 py-10 sm:px-10 text-center max-w-xl mx-auto">
      <h2 className="text-white text-2xl sm:text-3xl font-bold leading-tight">
        {he ? (count === 1 ? "הסקאוט מצא לכם משרה אחת" : `הסקאוט מצא לכם ${count} משרות`) : `Scout found ${count} ${count === 1 ? "job" : "jobs"} for you`}
      </h2>
      {facts.length > 0 && (
        <ul className="flex flex-wrap justify-center gap-2 mt-4">
          {facts.map((f) => <li key={f} className="px-3.5 py-1.5 rounded-full bg-purple-600/20 border border-purple-500/30 text-white text-sm font-semibold">{f}</li>)}
        </ul>
      )}
      <p className="text-white/70 text-base mt-4">
        {he ? `כדי לראות ${count === 1 ? "אותה" : "אותן"} צריך מנוי. המנוי כולל את כל הכלים באתר:` : "You need a plan to see them. Every plan includes all the tools on the site:"}
      </p>
      <ul className="mt-6 mb-8 space-y-2.5 text-start max-w-sm mx-auto">
        {features.map((f) => (
          <li key={f} className="text-white/80 text-sm sm:text-base flex gap-2.5"><span className="text-emerald-400 font-bold" aria-hidden>✓</span>{f}</li>
        ))}
      </ul>
      {credit && (
        <button type="button" onClick={credit.onUse} disabled={credit.busy}
          className="w-full max-w-sm min-h-12 mb-3 rounded-xl font-semibold text-base border border-purple-500/40 text-purple-300 disabled:opacity-60">
          {credit.busy ? "..." : credit.label}
        </button>
      )}
      <button type="button" onClick={onChoose} className="w-full max-w-sm min-h-12 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-semibold text-base transition">
        {he ? "לבחירת מנוי" : "Choose a plan"}
      </button>
      <p className="text-white/50 text-xs mt-3">{he ? `החל מ-${PLANS.weekly.price} ₪ לשבוע, בלי חידוש אוטומטי` : `From ₪${PLANS.weekly.price} a week, no auto-renewal`}</p>
    </section>
  );
}
