"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import catalog from "@/lib/libraryCatalog.json";
import { LIBRARY_PRODUCT, LIBRARY_PROMO_END } from "@/lib/plans";
import SiteFooter from "@/components/SiteFooter";

const Y = "#F5CF47";
const INK = "#1F1B10";
const T = catalog.totals;

const SECTION_ORDER = ["חיפוש עבודה", "לכל התחומים", "קריירה וזכויות", "הייטק ובינה מלאכותית"];
const SECTION_NOTE: Record<string, string> = {
  "חיפוש עבודה": "מהכיוון הראשון ועד ההצעה החתומה",
  "לכל התחומים": "כלים שעובדים בכל מקצוע",
  "קריירה וזכויות": "מה מגיע לכם, ואיך מתקדמים",
  "הייטק ובינה מלאכותית": "לקראת 2027: כישורים, תפקידים וראיונות טכניים",
};

const VALUE_STACK = [
  { label: `${T.guides} מדריכים מעוצבים ב-PDF`, note: `${T.pages} עמודים של שיטה מסודרת`, worth: 810 },
  { label: `${T.videos} סרטונים קצרים`, note: "כל מדריך בסרטון של כדקה, לצפייה מהטלפון", worth: 270 },
  { label: `${T.guides} מצגות`, note: `${T.slides} שקפים לעבור מהר על החומר`, worth: 216 },
  { label: `${T.tasks} משימות מעשיות`, note: "להדפיס ולכתוב, או להקליד ישר בקובץ", worth: 265 },
];
const WORTH_TOTAL = VALUE_STACK.reduce((s, v) => s + v.worth, 0);

const FAQ = [
  { q: "צריך לפתוח חשבון באתר?", a: "לא. ממלאים שם, מייל וטלפון, משלמים, ומקבלים קישור אישי לספרייה במייל ומיד במסך." },
  { q: "איך מקבלים את המדריכים?", a: "מיד אחרי הרכישה נשלח אליכם מייל עם קישור אישי לספרייה, ובו כל המדריכים, הסרטונים והמצגות. הקישור נשאר פעיל, ואת כל הקבצים אפשר להוריד למחשב ולטלפון, כך שהם נשארים אצלכם לצמיתות." },
  { q: "המשימות באמת אפשר למלא בקובץ?", a: "כן. בכל מדריך יש דפי משימות עם שדות שאפשר להקליד בהם ישר ב-PDF, או להדפיס ולכתוב ביד." },
  { q: "זה מתאים גם למי שלא בהייטק?", a: "כן. רוב הספרייה מיועדת לכל מחפשי העבודה: כיוון, קורות חיים, לינקדאין, ראיונות ושכר. יש גם רובריקה נפרדת להייטק ובינה מלאכותית." },
  { q: "איך משלמים?", a: "בכרטיס אשראי בטופס המאובטח של Morning (חשבונית ירוקה). הקבלה נשלחת אוטומטית למייל." },
  { q: "אפשר לקבל החזר?", a: "זה מוצר דיגיטלי שנפתח מיד אחרי הרכישה. מדיניות הביטול מפורטת בתנאי השימוש." },
];

function useCountdown(endIso: string) {
  const end = useMemo(() => new Date(endIso).getTime(), [endIso]);
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  if (now === null || now >= end) return null;
  const s = Math.floor((end - now) / 1000);
  return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
}

function Countdown() {
  const c = useCountdown(LIBRARY_PROMO_END);
  if (!c) return null;
  const cell = (n: number, l: string) => (
    <div className="flex flex-col items-center min-w-[52px] rounded-xl px-2 py-1.5" style={{ background: "rgba(0,0,0,.06)" }}>
      <span className="text-xl font-extrabold tabular-nums leading-tight">{String(n).padStart(2, "0")}</span>
      <span className="text-[11px] opacity-70">{l}</span>
    </div>
  );
  return (
    <div className="flex flex-col items-center gap-2">
      <p className="text-xs font-semibold opacity-80">מחיר ההשקה נגמר בעוד</p>
      <div className="flex gap-1.5" dir="rtl">{cell(c.d, "ימים")}{cell(c.h, "שעות")}{cell(c.m, "דקות")}{cell(c.s, "שניות")}</div>
    </div>
  );
}

const Check = () => (
  <svg className="w-4 h-4 flex-shrink-0 mt-0.5" viewBox="0 0 20 20" fill="currentColor" aria-hidden style={{ color: "#C99A12" }}>
    <path fillRule="evenodd" d="M16.704 5.29a1 1 0 010 1.414l-7.5 7.5a1 1 0 01-1.414 0l-3.5-3.5a1 1 0 111.414-1.414L8.5 12.083l6.79-6.793a1 1 0 011.414 0z" clipRule="evenodd" />
  </svg>
);

function BuyButton({ big = false }: { big?: boolean }) {
  return (
    <a href="#buy"
      className={`inline-flex items-center justify-center gap-2 rounded-2xl font-extrabold transition hover:brightness-95 active:scale-[.98] ${big ? "px-8 py-4 text-lg" : "px-6 py-3 text-base"}`}
      style={{ background: Y, color: INK, boxShadow: "0 10px 30px rgba(245,207,71,.35)" }}>
      לרכישת הספרייה ב-₪{LIBRARY_PRODUCT.price} <span aria-hidden>←</span>
    </a>
  );
}

function GuideRow({ g }: { g: (typeof catalog.guides)[number] }) {
  return (
    <details className="group rounded-2xl acc-panel overflow-hidden">
      <summary className="flex items-start gap-3 p-4 cursor-pointer list-none [&::-webkit-details-marker]:hidden">
        <span className="text-2xl leading-none mt-0.5" aria-hidden>{g.emoji}</span>
        <span className="flex-1 min-w-0">
          <span className="block font-bold acc-text">{g.title}</span>
          <span className="block text-sm acc-muted mt-0.5">{g.subtitle}</span>
          <span className="flex flex-wrap gap-1.5 mt-2 text-[11px] font-semibold">
            <Chip>📄 {g.pages} עמ׳</Chip><Chip>🎬 סרטון</Chip><Chip>🖼️ {g.slides} שקפים</Chip><Chip>✍️ {g.tasks} משימות</Chip>
          </span>
        </span>
        <span className="acc-faint text-lg transition-transform group-open:rotate-180 mt-1" aria-hidden>⌄</span>
      </summary>
      <div className="px-4 pb-4 pt-0 ps-12">
        <p className="text-xs font-bold acc-faint mb-2">הפרקים</p>
        <ol className="flex flex-col gap-1.5 text-sm acc-muted list-decimal ps-4">
          {g.chapters.map((c) => <li key={c}>{c}</li>)}
        </ol>
        <p className="text-xs font-bold acc-faint mt-3 mb-1.5">ובנוסף</p>
        <div className="flex flex-wrap gap-1.5 text-xs">
          {[...g.extras, `${g.tasks} משימות להדפסה או הקלדה`, "סרטון קצר", "מצגת"].map((x) => <Chip key={x}>{x}</Chip>)}
        </div>
      </div>
    </details>
  );
}

function Chip({ children }: { children: React.ReactNode }) {
  return <span className="rounded-full px-2.5 py-1" style={{ background: "var(--acc-panel-2)", border: "1px solid var(--acc-border)", color: "var(--acc-muted)" }}>{children}</span>;
}

function BuyForm() {
  const params = useSearchParams();
  const [f, setF] = useState({ name: "", email: "", phone: "", terms: false, marketing: false });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(params.get("failed") ? "התשלום לא הושלם. אפשר לנסות שוב." : null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    if (!f.terms) { setErr("צריך לאשר את תנאי השימוש"); return; }
    setBusy(true);
    try {
      const r = await fetch("/api/library/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(f) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.url) throw new Error(d.error || "שגיאה ביצירת התשלום. נסו שוב.");
      window.location.href = d.url;
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : "שגיאה. נסו שוב.");
      setBusy(false);
    }
  };

  const input = "w-full rounded-xl px-4 py-3 text-base outline-none transition focus:ring-2";
  const inputStyle = { background: "var(--acc-panel-2)", border: "1px solid var(--acc-border)", color: "var(--acc-text)" } as const;

  return (
    <form onSubmit={submit} className="flex flex-col gap-3" noValidate>
      <label className="flex flex-col gap-1.5 text-sm font-semibold acc-text">שם מלא
        <input className={input} style={inputStyle} autoComplete="name" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-semibold acc-text">מייל (לשם יישלח הקישור)
        <input className={input} style={inputStyle} type="email" dir="ltr" autoComplete="email" inputMode="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-semibold acc-text">טלפון נייד
        <input className={input} style={inputStyle} type="tel" dir="ltr" autoComplete="tel" inputMode="tel" placeholder="050-0000000" required value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
      </label>
      <label className="flex items-start gap-2.5 text-sm acc-muted mt-1 cursor-pointer">
        <input type="checkbox" className="mt-1 w-4 h-4 accent-[#E0B42A]" checked={f.terms} onChange={(e) => setF({ ...f, terms: e.target.checked })} />
        <span>קראתי ואני מאשר/ת את <Link href="/terms" target="_blank" className="underline font-semibold acc-text">תנאי השימוש</Link> ואת <Link href="/privacy" target="_blank" className="underline font-semibold acc-text">מדיניות הפרטיות</Link></span>
      </label>
      <label className="flex items-start gap-2.5 text-sm acc-muted cursor-pointer">
        <input type="checkbox" className="mt-1 w-4 h-4 accent-[#E0B42A]" checked={f.marketing} onChange={(e) => setF({ ...f, marketing: e.target.checked })} />
        <span>אשמח לקבל טיפים ועדכונים מ-Work Hunter במייל (לא חובה)</span>
      </label>
      {err && <p role="alert" className="text-sm font-semibold rounded-xl px-3 py-2" style={{ background: "rgba(239,68,68,.1)", color: "#DC2626" }}>{err}</p>}
      <button type="submit" disabled={busy}
        className="mt-1 w-full rounded-2xl py-4 text-lg font-extrabold transition hover:brightness-95 disabled:opacity-60"
        style={{ background: Y, color: INK }}>
        {busy ? "מעבירים לתשלום…" : `להמשך לתשלום מאובטח · ₪${LIBRARY_PRODUCT.price}`}
      </button>
      <p className="text-xs acc-faint text-center">🔒 התשלום בכרטיס אשראי בטופס המאובטח של Morning. בלי חשבון ובלי מנוי.</p>
    </form>
  );
}

export default function LibraryLanding() {
  const sections = SECTION_ORDER.map((s) => ({ name: s, guides: catalog.guides.filter((g) => g.section === s) })).filter((s) => s.guides.length);

  return (
    <div className="wh-acc min-h-screen" dir="rtl" style={{ background: "var(--acc-bg)" }}>
      {/* פתיח */}
      <section className="px-4 pt-10 pb-12 md:pt-16 md:pb-16">
        <div className="max-w-3xl mx-auto text-center">
          <span className="inline-block text-xs font-bold px-3 py-1 rounded-full mb-4" style={{ background: Y, color: INK }}>מחיר השקה לזמן מוגבל</span>
          <h1 className="acc-text text-3xl sm:text-5xl font-extrabold tracking-[-0.03em] leading-tight">
            כל מה שצריך כדי למצוא עבודה,<br className="hidden sm:block" /> בספרייה אחת<span style={{ color: "#E0B42A" }}>.</span>
          </h1>
          <p className="acc-muted text-base sm:text-lg mt-4 leading-relaxed max-w-2xl mx-auto">
            לאלה שיכולים לעשות הכול לבד: {T.guides} מדריכים מעשיים, מבחירת כיוון ועד חתימה על חוזה. עם סרטון, מצגת ודפי משימות לכל מדריך.
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-7 max-w-2xl mx-auto">
            {[[T.guides, "מדריכים"], [T.pages, "עמודים"], [T.videos, "סרטונים"], [T.tasks, "משימות"]].map(([n, l]) => (
              <div key={l} className="acc-panel rounded-2xl py-3">
                <div className="acc-text text-2xl font-extrabold tabular-nums">{n}</div>
                <div className="acc-muted text-xs">{l}</div>
              </div>
            ))}
          </div>
          <div className="mt-8 flex flex-col items-center gap-2">
            <p className="acc-muted text-sm"><span className="line-through opacity-70">שווי מעל ₪1,500</span> · <span className="acc-text font-extrabold">היום רק ₪{LIBRARY_PRODUCT.price}</span></p>
            <BuyButton big />
          </div>
        </div>
      </section>

      {/* מה יש בפנים */}
      <section className="px-4 pb-12">
        <div className="max-w-5xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            ["📘", "מדריכים מעוצבים", "שיטה צעד אחר צעד, עם דוגמאות, צ'קליסטים וטעויות נפוצות."],
            ["🎬", "סרטונים קצרים", "כל מדריך בסרטון של כדקה. לראות בדרך, בטלפון."],
            ["🖼️", "מצגות", "החומר בשקפים, לחזרה מהירה לפני ראיון."],
            ["✍️", "דפי משימות", "שדות שממלאים ישר ב-PDF, או מדפיסים וכותבים ביד."],
          ].map(([i, t, d]) => (
            <div key={t} className="acc-panel rounded-2xl p-5">
              <div className="text-2xl mb-2" aria-hidden>{i}</div>
              <h3 className="acc-text font-bold">{t}</h3>
              <p className="acc-muted text-sm mt-1 leading-relaxed">{d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* תוכן העניינים */}
      <section className="px-4 pb-14" id="toc">
        <div className="max-w-3xl mx-auto">
          <h2 className="acc-text text-2xl sm:text-3xl font-extrabold text-center tracking-[-0.02em]">תוכן העניינים המלא</h2>
          <p className="acc-muted text-sm text-center mt-2 mb-8">לחצו על מדריך כדי לראות את הפרקים ומה עוד יש בו.</p>
          <div className="flex flex-col gap-9">
            {sections.map((s) => (
              <div key={s.name}>
                <div className="flex items-baseline justify-between gap-3 mb-3">
                  <h3 className="acc-text text-lg font-extrabold">{s.name}</h3>
                  <span className="acc-faint text-xs">{s.guides.length} מדריכים · {SECTION_NOTE[s.name]}</span>
                </div>
                <div className="flex flex-col gap-2.5">{s.guides.map((g) => <GuideRow key={g.id} g={g} />)}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* מחיר ורכישה */}
      <section className="px-4 pb-14" id="buy">
        <div className="max-w-4xl mx-auto grid gap-5 md:grid-cols-2 items-start">
          <div className="rounded-3xl p-6 sm:p-7" style={{ background: "#1C1C1E", color: "#FFFFFF" }}>
            <p className="text-sm font-semibold" style={{ color: Y }}>מה מקבלים</p>
            <ul className="flex flex-col gap-3 mt-4">
              {VALUE_STACK.map((v) => (
                <li key={v.label} className="flex items-start justify-between gap-3">
                  <span className="flex gap-2"><Check /><span><span className="font-bold block">{v.label}</span><span className="text-xs opacity-60">{v.note}</span></span></span>
                  <span className="text-sm opacity-60 line-through tabular-nums whitespace-nowrap">₪{v.worth.toLocaleString("he-IL")}</span>
                </li>
              ))}
            </ul>
            <div className="border-t mt-5 pt-4 flex items-center justify-between" style={{ borderColor: "rgba(255,255,255,.12)" }}>
              <span className="text-sm opacity-70">שווי כולל</span>
              <span className="font-bold line-through opacity-70 tabular-nums">מעל ₪{(Math.floor(WORTH_TOTAL / 100) * 100).toLocaleString("he-IL")}</span>
            </div>
            <div className="rounded-2xl mt-4 p-5 text-center" style={{ background: Y, color: INK }}>
              <p className="text-sm font-bold">היום, במחיר השקה</p>
              <p className="text-5xl font-extrabold tracking-tight my-1 tabular-nums">₪{LIBRARY_PRODUCT.price}</p>
              <p className="text-xs font-semibold opacity-80 mb-3">תשלום אחד · בלי מנוי · גישה קבועה בקישור אישי</p>
              <Countdown />
            </div>
          </div>

          <div className="acc-panel rounded-3xl p-6 sm:p-7">
            <h2 className="acc-text text-xl font-extrabold">רכישה בלי חשבון</h2>
            <p className="acc-muted text-sm mt-1 mb-5">ממלאים פרטים, עוברים לתשלום, והקישור לספרייה מגיע מיד.</p>
            <BuyForm />
          </div>
        </div>
      </section>

      {/* שאלות */}
      <section className="px-4 pb-16">
        <div className="max-w-2xl mx-auto">
          <h2 className="acc-text text-2xl font-extrabold text-center mb-5">שאלות נפוצות</h2>
          <div className="flex flex-col gap-2.5">
            {FAQ.map((x) => (
              <details key={x.q} className="acc-panel rounded-2xl group">
                <summary className="p-4 font-bold acc-text cursor-pointer list-none flex justify-between gap-3 [&::-webkit-details-marker]:hidden">
                  {x.q}<span className="acc-faint transition-transform group-open:rotate-180" aria-hidden>⌄</span>
                </summary>
                <p className="px-4 pb-4 acc-muted text-sm leading-relaxed">{x.a}</p>
              </details>
            ))}
          </div>
          <div className="text-center mt-8"><BuyButton /></div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
