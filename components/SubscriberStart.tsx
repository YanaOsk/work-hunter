"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { JobResult } from "@/lib/types";

/** מודעות שהאתר לא יכול לפתוח לבד: שולחים את הטקסט שלהן במקום קישור. */
const CLOSED = /facebook\.com|linkedin\.com/i;

export function cvAdFor(job: Pick<JobResult, "url" | "title" | "company" | "description">): string {
  return job.url && !CLOSED.test(job.url) ? job.url : [job.title, job.company !== "ראה מודעה" && job.company, job.description].filter(Boolean).join("\n");
}

/** שלושה צעדים ראשונים, מיד אחרי תשלום. */
export function FirstSteps({ job, saved, lang }: { job: JobResult | undefined; saved: boolean; lang: string }) {
  const router = useRouter();
  const he = lang === "he";
  if (!job) return null;
  const openCv = () => {
    try { sessionStorage.setItem("wh_cv_job", cvAdFor(job)); } catch {}
    router.push("/cv-builder");
  };
  const btn = "min-h-11 px-5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-sm font-semibold transition flex-shrink-0";
  return (
    <section className="mb-6 bg-white/5 border border-purple-500/30 rounded-3xl p-5 sm:p-7">
      <h2 className="text-white text-xl font-bold">{he ? "המנוי פעיל. מתחילים מכאן" : "Your plan is active. Start here"}</h2>
      <ul className="mt-4 divide-y divide-white/10">
        <li className="flex items-center justify-between gap-3 py-3">
          <span className="text-white/80 text-base">{he ? "שמרו משרה שאהבתם, בסימנייה שליד אחוז ההתאמה" : "Save a job you like, using the bookmark"}</span>
          {saved && <b className="text-emerald-400 text-sm flex-shrink-0">{he ? "✓ נשמרה" : "✓ Saved"}</b>}
        </li>
        <li className="flex items-center justify-between gap-3 py-3">
          <span className="text-white/80 text-base min-w-0">{he ? "קורות חיים למשרה: " : "A CV for: "}<b className="text-white">{job.title}</b></span>
          <button type="button" onClick={openCv} className={btn}>{he ? "לבנות" : "Build"}</button>
        </li>
        <li className="flex items-center justify-between gap-3 py-3">
          <span className="text-white/80 text-base">{he ? "תרגול ראיון לאותה משרה" : "Practice the interview for it"}</span>
          <button type="button" onClick={() => router.push(`/advisor?view=interview&role=${encodeURIComponent(job.title.slice(0, 80))}`)} className={btn}>{he ? "לתרגל" : "Practice"}</button>
        </li>
      </ul>
    </section>
  );
}

/** בחירה לקבל משרות חדשות כל שבוע. לא מופיע כל עוד המיילים כבויים. */
export function WeeklyJobs({ lang }: { lang: string }) {
  const he = lang === "he";
  const [state, setState] = useState<{ available: boolean; enabled: boolean } | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    fetch("/api/alerts").then((r) => (r.ok ? r.json() : null)).then((d) => d && setState(d)).catch(() => {});
  }, []);
  if (!state?.available) return null;
  const set = async (enabled: boolean) => {
    setError(false);
    setState({ available: true, enabled });
    const ok = await fetch("/api/alerts", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ enabled }) }).then((r) => r.ok).catch(() => false);
    if (!ok) { setState({ available: true, enabled: !enabled }); setError(true); }
  };
  return (
    <div className="mb-6">
      <label className="flex items-center gap-3 bg-white/5 border border-white/10 rounded-2xl px-5 min-h-14 cursor-pointer">
        <input type="checkbox" checked={state.enabled} onChange={(e) => set(e.target.checked)} className="w-5 h-5 accent-purple-600 flex-shrink-0" />
        <span className="text-white text-base">{he ? "שלחו לי במייל משרות חדשות כל שבוע" : "Email me new jobs every week"}</span>
      </label>
      {error && <p role="alert" className="text-rose-400 text-sm mt-2">{he ? "השמירה לא הצליחה, נסו שוב" : "Couldn't save, try again"}</p>}
    </div>
  );
}
