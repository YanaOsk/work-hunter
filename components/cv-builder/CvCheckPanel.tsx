"use client";

import { useMemo, useState } from "react";
import type { CvData } from "@/lib/cvBuilder";
import { scoreCv, matchJob } from "@/lib/cvScore";
import type { CvTailorResult } from "@/app/api/cv-tailor/route";

type Tab = "score" | "job";

function Ring({ value, label }: { value: number; label: string }) {
  const color = value >= 80 ? "#22C55E" : value >= 55 ? "#F5CF47" : "#F97316";
  const r = 34, c = 2 * Math.PI * r;
  return (
    <div className="relative w-24 h-24 flex-shrink-0">
      <svg viewBox="0 0 80 80" className="w-24 h-24 -rotate-90">
        <circle cx="40" cy="40" r={r} fill="none" stroke="currentColor" strokeOpacity=".12" strokeWidth="8" />
        <circle cx="40" cy="40" r={r} fill="none" stroke={color} strokeWidth="8" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - value / 100)} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-extrabold text-white tabular-nums">{value}</span>
        <span className="text-[10px] text-white/55">{label}</span>
      </div>
    </div>
  );
}

const Dot = ({ ok }: { ok: boolean }) => (
  <span className="w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold flex-shrink-0 mt-0.5"
    style={ok ? { background: "rgba(34,197,94,.15)", color: "#16A34A" } : { background: "rgba(249,115,22,.15)", color: "#EA580C" }}>
    {ok ? "✓" : "!"}
  </span>
);

export default function CvCheckPanel({ data, initialAd = "", onApply, onClose }: { data: CvData; initialAd?: string; onApply: (d: CvData) => void; onClose: () => void }) {
  const [tab, setTab] = useState<Tab>(initialAd ? "job" : "score");
  const [ad, setAd] = useState(initialAd);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [sugg, setSugg] = useState<CvTailorResult | null>(null);
  const [applied, setApplied] = useState<Record<string, boolean>>({});

  const score = useMemo(() => scoreCv(data, ad), [data, ad]);
  const match = useMemo(() => (ad.trim().length >= 30 ? matchJob(data, ad) : null), [data, ad]);
  const failed = score.checks.filter((c) => !c.ok);
  const passed = score.checks.filter((c) => c.ok);

  const tailor = async () => {
    setBusy(true); setErr(null); setSugg(null); setApplied({});
    try {
      const r = await fetch("/api/cv-tailor", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ cvData: data, jobAd: ad }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "שגיאה");
      setSugg(d);
    } catch (e) { setErr(e instanceof Error ? e.message : "שגיאה"); }
    setBusy(false);
  };

  const apply = (key: string, next: CvData) => { onApply(next); setApplied((a) => ({ ...a, [key]: true })); };
  const addLine = (exp: number, text: string) => {
    const experiences = data.experiences.map((e, i) => (i === exp ? { ...e, description: [e.description.trim(), text].filter(Boolean).join("\n") } : e));
    return { ...data, experiences };
  };

  const segBtn = (t: Tab, label: string) => (
    <button type="button" onClick={() => setTab(t)}
      className={`flex-1 py-2 rounded-lg text-sm font-bold transition ${tab === t ? "bg-[#F5CF47] text-[#1F1B10]" : "text-white/60 hover:text-white"}`}>
      {label}
    </button>
  );

  return (
    <div dir="rtl" className="text-right">
      <div className="flex items-start justify-between gap-3 mb-4">
        <div>
          <h2 className="text-white font-extrabold text-xl">בדיקת קורות החיים</h2>
          <p className="text-white/55 text-sm mt-0.5">מה מערכות הסינון והמעסיקים יראו, ומה כדאי לתקן.</p>
        </div>
        <button type="button" onClick={onClose} aria-label="סגירה" className="text-white/50 hover:text-white text-2xl leading-none">×</button>
      </div>

      <div className="flex gap-1 p-1 rounded-xl bg-white/5 border border-white/10 mb-5">
        {segBtn("score", "ציון ותיקונים")}
        {segBtn("job", "התאמה למשרה")}
      </div>

      {tab === "score" && (
        <div>
          <div className="flex items-center gap-4 mb-5">
            <Ring value={score.score} label="מתוך 100" />
            <div>
              <p className="text-white font-bold">
                {score.score >= 80 ? "קורות חיים חזקים" : score.score >= 55 ? "בסיס טוב, יש מה לחזק" : "כדאי לתקן לפני ששולחים"}
              </p>
              <p className="text-white/55 text-sm mt-1">
                {score.level === "basic"
                  ? "בדקנו לפי מה שחשוב במשרות כמו מחסן, קופה, ניקיון, שליחויות, מלצרות ואבטחה: זמינות, פרטי קשר ברורים וחוזקות."
                  : "בדקנו לפי מה שחשוב במשרות מקצועיות: כותרת, תקציר, הישגים עם מספרים ומילות מפתח."}
              </p>
            </div>
          </div>
          {failed.length > 0 && <p className="text-white/70 text-xs font-bold mb-2">מה לתקן ({failed.length})</p>}
          <ul className="flex flex-col gap-2 mb-5">
            {failed.sort((a, b) => b.weight - a.weight).map((c) => (
              <li key={c.id} className="flex gap-2.5 rounded-xl p-3 bg-white/5 border border-white/10">
                <Dot ok={false} />
                <div><p className="text-white text-sm font-bold">{c.label}</p><p className="text-white/60 text-sm mt-0.5 leading-relaxed">{c.tip}</p></div>
              </li>
            ))}
          </ul>
          {passed.length > 0 && (
            <details className="rounded-xl bg-white/[0.03] border border-white/10">
              <summary className="cursor-pointer p-3 text-white/70 text-sm font-bold">מה כבר טוב ({passed.length})</summary>
              <ul className="flex flex-col gap-1.5 px-3 pb-3">
                {passed.map((c) => <li key={c.id} className="flex gap-2 text-sm text-white/70"><Dot ok />{c.label}</li>)}
              </ul>
            </details>
          )}
          <button type="button" onClick={() => setTab("job")} className="mt-5 w-full py-3 rounded-xl text-sm font-bold bg-white/5 border border-white/15 text-white hover:bg-white/10">
            יש לכם מודעה ספציפית? בדקו התאמה למשרה ←
          </button>
        </div>
      )}

      {tab === "job" && (
        <div>
          <label className="block text-white text-sm font-bold mb-1.5">הדביקו כאן את מודעת הדרושים</label>
          <textarea value={ad} onChange={(e) => { setAd(e.target.value); setSugg(null); }} rows={6}
            placeholder={"למשל: דרוש/ה עובד/ת מחסן למשמרות, כולל לילות. רישיון מלגזה – יתרון. זמינות מיידית."}
            className="w-full rounded-xl p-3 text-sm bg-white/5 border border-white/15 text-white placeholder:text-current placeholder:opacity-40 outline-none focus:border-[#F5CF47]" />

          {match && (
            <div className="mt-4">
              <div className="flex items-center gap-4 mb-4">
                <Ring value={match.match} label="התאמה" />
                <p className="text-white/70 text-sm leading-relaxed">
                  {match.requirements.length
                    ? `מצאנו ${match.requirements.length} דרישות במודעה. ${match.requirements.filter((r) => r.inCv).length} מהן כבר מופיעות בקורות החיים שלכם.`
                    : "בודקים את המודעה…"}
                </p>
              </div>
              {match.notes.map((n) => <p key={n} className="text-sm rounded-xl p-3 mb-2" style={{ background: "rgba(245,207,71,.12)", color: "inherit" }}><span className="text-white">💡 {n}</span></p>)}
              <ul className="flex flex-col gap-2">
                {match.requirements.map((r) => (
                  <li key={r.id} className="flex gap-2.5 rounded-xl p-3 bg-white/5 border border-white/10">
                    <Dot ok={r.inCv} />
                    <div><p className="text-white text-sm font-bold">{r.label}{r.inCv ? " · מופיע" : " · חסר"}</p>{!r.inCv && <p className="text-white/60 text-sm mt-0.5">{r.tip}</p>}</div>
                  </li>
                ))}
              </ul>

              <button type="button" onClick={tailor} disabled={busy}
                className="mt-4 w-full py-3 rounded-xl text-sm font-extrabold bg-[#F5CF47] text-[#1F1B10] disabled:opacity-60">
                {busy ? "מנסחים…" : "✨ נסחו לי את קורות החיים למשרה הזו"}
              </button>
              <p className="text-white/45 text-xs mt-1.5 text-center">הניסוח משתמש רק במה שכבר כתוב אצלכם. שום דבר לא משתנה בלי שתלחצו &quot;הוספה&quot;.</p>
              {err && <p className="text-sm mt-3 text-rose-400">{err}</p>}

              {sugg && (
                <div className="mt-5 flex flex-col gap-3">
                  {sugg.title && (
                    <Suggestion label="כותרת מוצעת" text={sugg.title} done={applied.title} action="החלפה"
                      onClick={() => apply("title", { ...data, personal: { ...data.personal, title: sugg.title } })} />
                  )}
                  {sugg.summary && (
                    <Suggestion label="תקציר מוצע" text={sugg.summary} done={applied.summary} action="החלפה"
                      onClick={() => apply("summary", { ...data, summary: sugg.summary })} />
                  )}
                  {sugg.bullets.map((b, i) => (
                    <Suggestion key={i} label={`שורה ל"${data.experiences[b.exp]?.role || "עבודה " + (b.exp + 1)}"`} text={b.text} done={applied["b" + i]} action="הוספה"
                      onClick={() => apply("b" + i, addLine(b.exp, b.text))} />
                  ))}
                  {sugg.addSkills.length > 0 && (
                    <div className="rounded-xl p-3 bg-white/5 border border-white/10">
                      <p className="text-white/60 text-xs font-bold mb-2">כדאי להוסיף לכישורים, רק אם זה נכון לגביכם</p>
                      <div className="flex flex-wrap gap-1.5">
                        {sugg.addSkills.map((s) => {
                          const clean = s.replace(/\(אם נכון\)/g, "").trim();
                          const k = "s:" + clean;
                          return (
                            <button key={s} type="button" disabled={applied[k]}
                              onClick={() => apply(k, { ...data, skills: [data.skills.trim(), clean].filter(Boolean).join(", ") })}
                              className="text-xs px-2.5 py-1 rounded-full border border-white/15 text-white hover:bg-white/10 disabled:opacity-50">
                              {applied[k] ? "✓ " : "+ "}{clean}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function Suggestion({ label, text, action, done, onClick }: { label: string; text: string; action: string; done?: boolean; onClick: () => void }) {
  return (
    <div className="rounded-xl p-3 bg-white/5 border border-white/10">
      <p className="text-white/55 text-xs font-bold mb-1">{label}</p>
      <p className="text-white text-sm leading-relaxed whitespace-pre-line">{text}</p>
      <button type="button" onClick={onClick} disabled={done}
        className="mt-2 text-xs font-bold px-3 py-1.5 rounded-lg bg-[#F5CF47] text-[#1F1B10] disabled:opacity-50">
        {done ? "✓ נוסף" : action}
      </button>
    </div>
  );
}
