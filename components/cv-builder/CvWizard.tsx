"use client";

import { useState } from "react";
import type { CvData } from "@/lib/cvBuilder";
import { CV_TEMPLATES } from "@/lib/cvBuilder";
import { scoreCv, matchJob } from "@/lib/cvScore";

/**
 * אשף "קורות חיים מותאמים למשרה": מדביקים מודעה, מספרים על עצמכם במילים פשוטות,
 * והמערכת פורסת הכול לקורות חיים מלאים בתבנית שמתאימה למשרה.
 */

const QUICK: { group: string; items: string[] }[] = [
  { group: "זמינות", items: ["זמין/ה למשמרות", "גם לילות", "גם סופ\"ש", "יכול/ה להתחיל מיד", "משרה חלקית", "משרה מלאה"] },
  { group: "רישיונות וכלים", items: ["רישיון נהיגה", "רכב פרטי", "קטנוע", "רישיון מלגזה", "קורס עזרה ראשונה", "רישיון נשק"] },
  { group: "שפות", items: ["עברית", "אנגלית", "רוסית", "ערבית", "אמהרית", "צרפתית", "ספרדית"] },
  { group: "חוזקות", items: ["אמינות", "עבודה בצוות", "יחס טוב ללקוחות", "עבודה פיזית", "דייקנות", "לומד/ת מהר"] },
];

const ABOUT_HINT = `כתבו חופשי, כמו שמספרים לחבר. למשל:
עבדתי שנתיים בשופרסל בקופה ובסידור מדפים, ולפני זה חצי שנה במחסן של זארה (ליקוט ואריזה).
סיימתי 12 שנות לימוד. שירתתי בצבא כנהג.
אני גר באשדוד.`;

type Step = 1 | 2 | 3;

export default function CvWizard({ current, hasContent, onDone, onClose }: {
  current: CvData; hasContent: boolean; onDone: (cv: CvData, jobAd: string) => void; onClose: () => void;
}) {
  const [step, setStep] = useState<Step>(1);
  const [jobAd, setJobAd] = useState("");
  const [f, setF] = useState({ fullName: current.personal.fullName, phone: current.personal.phone, email: current.personal.email, city: current.personal.location, about: "", gender: "" as "" | "m" | "f" });
  const [extras, setExtras] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [result, setResult] = useState<{ cv: CvData; missing: string[] } | null>(null);

  const toggle = (x: string) => setExtras((e) => (e.includes(x) ? e.filter((y) => y !== x) : [...e, x]));

  const generate = async () => {
    setBusy(true); setErr(null);
    try {
      const r = await fetch("/api/cv-generate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ jobAd, ...f, extras }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "שגיאה");
      // שומרים את התמונה והצבע שהמשתמש כבר בחר
      const cv: CvData = { ...d.cv, accentColor: current.accentColor, personal: { ...d.cv.personal, photo: current.personal.photo } };
      if (typeof d.jobAd === "string" && d.jobAd) setJobAd(d.jobAd);
      setResult({ cv, missing: d.missing ?? [] });
      setStep(3);
    } catch (e) { setErr(e instanceof Error ? e.message : "שגיאה"); }
    setBusy(false);
  };

  const input = "w-full rounded-xl px-3 py-2.5 text-sm bg-white/5 border border-white/15 text-white placeholder:text-current placeholder:opacity-40 outline-none focus:border-[#F5CF47]";
  const primary = "w-full py-3 rounded-xl text-sm font-extrabold bg-[#F5CF47] text-[#1F1B10] disabled:opacity-50";

  return (
    <div dir="rtl" className="text-right">
      <div className="flex items-start justify-between gap-3 mb-1">
        <h2 className="text-white font-extrabold text-xl">✨ קורות חיים מותאמים למשרה</h2>
        <button type="button" onClick={onClose} aria-label="סגירה" className="text-white/50 hover:text-white text-2xl leading-none">×</button>
      </div>
      <p className="text-white/55 text-sm mb-4">מדביקים מודעה, מספרים על עצמכם, ומקבלים קורות חיים מוכנים, בנויים בדיוק למשרה הזו.</p>

      <div className="flex gap-1.5 mb-5" aria-hidden>
        {[1, 2, 3].map((n) => <div key={n} className="h-1.5 flex-1 rounded-full" style={{ background: n <= step ? "#F5CF47" : "rgba(127,127,127,.25)" }} />)}
      </div>

      {step === 1 && (
        <div className="flex flex-col gap-3">
          <label className="text-white text-sm font-bold">1. לאיזו משרה אתם שולחים?</label>
          <p className="text-white/50 text-xs -mt-2">אפשר קישור למודעה או הטקסט שלה. מפייסבוק או מוואטסאפ עדיף להעתיק את הטקסט.</p>
          <textarea value={jobAd} onChange={(e) => setJobAd(e.target.value)} rows={8} className={input}
            placeholder="הדביקו כאן קישור למודעה (דרושים, AllJobs, ג׳ובמאסטר...) או את כל הטקסט שלה, כולל הדרישות." />
          <button type="button" className={primary} disabled={jobAd.trim().length < 20} onClick={() => setStep(2)}>המשך ←</button>
        </div>
      )}

      {step === 2 && (
        <div className="flex flex-col gap-3">
          <p className="text-white text-sm font-bold">2. ספרו על עצמכם</p>
          <div className="flex items-center gap-2">
            <span className="text-white/60 text-xs font-bold">לכתוב עליי בלשון:</span>
            {([["m", "זכר"], ["f", "נקבה"]] as const).map(([v, l]) => (
              <button key={v} type="button" aria-pressed={f.gender === v} onClick={() => setF({ ...f, gender: v })}
                className={`text-xs px-3 py-1.5 rounded-full border transition ${f.gender === v ? "bg-[#F5CF47] border-[#F5CF47] text-[#1F1B10] font-bold" : "border-white/15 text-white/80 hover:bg-white/10"}`}>
                {l}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input className={input} placeholder="שם מלא" value={f.fullName} onChange={(e) => setF({ ...f, fullName: e.target.value })} autoComplete="name" />
            <input className={input} placeholder="עיר מגורים" value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })} />
            <input className={input} placeholder="טלפון" dir="ltr" inputMode="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} autoComplete="tel" />
            <input className={input} placeholder="מייל" dir="ltr" inputMode="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} autoComplete="email" />
          </div>
          <textarea value={f.about} onChange={(e) => setF({ ...f, about: e.target.value })} rows={7} className={input} placeholder={ABOUT_HINT} />
          <p className="text-white/50 text-xs -mt-1">ניסיון, לימודים, צבא או שירות לאומי, התנדבות, עבודות קטנות. כל פרט עוזר. לא צריך לנסח יפה.</p>
          {QUICK.map((q) => (
            <div key={q.group}>
              <p className="text-white/60 text-xs font-bold mb-1.5">{q.group}</p>
              <div className="flex flex-wrap gap-1.5">
                {q.items.map((x) => {
                  const on = extras.includes(x);
                  return (
                    <button key={x} type="button" onClick={() => toggle(x)} aria-pressed={on}
                      className={`text-xs px-2.5 py-1.5 rounded-full border transition ${on ? "bg-[#F5CF47] border-[#F5CF47] text-[#1F1B10] font-bold" : "border-white/15 text-white/80 hover:bg-white/10"}`}>
                      {on ? "✓ " : ""}{x}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
          <p className="text-white/45 text-xs">הטלפון והמייל נכנסים ישר לקורות החיים ולא נשלחים לבינה המלאכותית.</p>
          {err && <p className="text-sm text-rose-400">{err}</p>}
          <div className="flex gap-2">
            <button type="button" onClick={() => setStep(1)} className="px-4 py-3 rounded-xl text-sm font-bold border border-white/15 text-white">→ חזרה</button>
            <button type="button" className={primary} disabled={busy || (f.about.trim().length < 20 && extras.length === 0)} onClick={generate}>
              {busy ? "בונים לכם קורות חיים… (עד חצי דקה)" : "✨ בנו לי קורות חיים"}
            </button>
          </div>
        </div>
      )}

      {step === 3 && result && (() => {
        const sc = scoreCv(result.cv, jobAd), m = matchJob(result.cv, jobAd);
        const tpl = CV_TEMPLATES.find((t) => t.id === result.cv.template);
        return (
          <div className="flex flex-col gap-3">
            <p className="text-white text-sm font-bold">3. קורות החיים מוכנים</p>
            <div className="grid grid-cols-3 gap-2 text-center">
              <Stat n={`${sc.score}`} l="ציון" />
              <Stat n={m.requirements.length ? `${m.match}%` : "—"} l="התאמה למשרה" />
              <Stat n={tpl?.labelHe ?? ""} l="תבנית" />
            </div>
            <div className="rounded-xl p-3 bg-white/5 border border-white/10">
              <p className="text-white font-bold">{result.cv.personal.title}</p>
              <p className="text-white/65 text-sm mt-1 leading-relaxed">{result.cv.summary}</p>
              <p className="text-white/45 text-xs mt-2">{result.cv.experiences.length} מקומות עבודה · {result.cv.educations.length} השכלה{result.cv.military.role ? " · שירות" : ""}</p>
            </div>
            {result.missing.length > 0 && (
              <div className="rounded-xl p-3" style={{ background: "rgba(245,207,71,.12)" }}>
                <p className="text-white text-sm font-bold mb-1">כדי לחזק עוד, ענו על זה בעורך:</p>
                <ul className="text-white/75 text-sm list-disc ps-5">{result.missing.map((q) => <li key={q}>{q}</li>)}</ul>
              </div>
            )}
            <p className="text-white/50 text-xs">כתבנו רק את מה שסיפרתם. עברו על הכול בעורך ותקנו מה שצריך.</p>
            {hasContent && <p className="text-amber-400 text-xs">שימו לב: זה יחליף את מה שכתוב כרגע בעורך.</p>}
            <div className="flex gap-2">
              <button type="button" onClick={() => setStep(2)} className="px-4 py-3 rounded-xl text-sm font-bold border border-white/15 text-white">→ לתקן פרטים</button>
              <button type="button" className={primary} onClick={() => onDone(result.cv, jobAd)}>לפתוח בעורך ←</button>
            </div>
          </div>
        );
      })()}
    </div>
  );
}

function Stat({ n, l }: { n: string; l: string }) {
  return (
    <div className="rounded-xl py-2.5 bg-white/5 border border-white/10">
      <div className="text-white font-extrabold text-lg truncate px-1">{n}</div>
      <div className="text-white/50 text-[11px]">{l}</div>
    </div>
  );
}
