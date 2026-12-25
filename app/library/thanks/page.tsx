"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

type State = { kind: "checking" } | { kind: "paid"; token: string | null; email: string } | { kind: "pending" } | { kind: "error" };

function Inner() {
  const order = useSearchParams().get("order") ?? "";
  const [st, setSt] = useState<State>({ kind: "checking" });

  useEffect(() => {
    let tries = 0, stop = false;
    const tick = async () => {
      tries++;
      try {
        const r = await fetch(`/api/library/status?order=${encodeURIComponent(order)}`, { cache: "no-store" });
        const d = await r.json();
        if (d.status === "paid") { setSt({ kind: "paid", token: d.token, email: d.email }); return; }
        if (d.status === "not-found") { setSt({ kind: "error" }); return; }
      } catch { /* ננסה שוב */ }
      if (stop) return;
      if (tries >= 20) { setSt({ kind: "pending" }); return; }
      setTimeout(tick, 3000);
    };
    tick();
    return () => { stop = true; };
  }, [order]);

  return (
    <div className="wh-acc min-h-screen flex items-center justify-center px-4 py-16" dir="rtl" style={{ background: "var(--acc-bg)" }}>
      <div className="acc-panel rounded-3xl p-7 sm:p-9 max-w-md w-full text-center">
        {st.kind === "checking" && (<>
          <div className="w-10 h-10 mx-auto border-[3px] rounded-full animate-spin" style={{ borderColor: "#F5CF47", borderTopColor: "transparent" }} />
          <h1 className="acc-text text-xl font-extrabold mt-5">מאמתים את התשלום…</h1>
          <p className="acc-muted text-sm mt-2">זה לוקח כמה שניות. לא לסגור את הדף.</p>
        </>)}
        {st.kind === "paid" && (<>
          <div className="text-5xl" aria-hidden>🎉</div>
          <h1 className="acc-text text-2xl font-extrabold mt-3">הספרייה שלך מוכנה!</h1>
          <p className="acc-muted text-sm mt-2 leading-relaxed">שלחנו את הקישור האישי גם למייל <span dir="ltr" className="font-semibold acc-text">{st.email}</span>. כדאי לשמור אותו.</p>
          {st.token && (
            <Link href={`/library/access/${st.token}`} className="inline-flex mt-6 rounded-2xl px-7 py-3.5 font-extrabold" style={{ background: "#F5CF47", color: "#1F1B10" }}>
              לכניסה לספרייה ←
            </Link>
          )}
        </>)}
        {st.kind === "pending" && (<>
          <div className="text-5xl" aria-hidden>⏳</div>
          <h1 className="acc-text text-xl font-extrabold mt-3">התשלום עוד בבדיקה</h1>
          <p className="acc-muted text-sm mt-2 leading-relaxed">ברגע שהוא יאושר, הקישור לספרייה יישלח למייל שלך. אפשר גם לרענן את הדף בעוד דקה.</p>
        </>)}
        {st.kind === "error" && (<>
          <h1 className="acc-text text-xl font-extrabold">לא מצאנו את ההזמנה</h1>
          <p className="acc-muted text-sm mt-2">אם חויבת ולא קיבלת קישור, כתבו לנו דרך <Link href="/contact" className="underline">צור קשר</Link>.</p>
        </>)}
      </div>
    </div>
  );
}

export default function LibraryThanksPage() {
  return <Suspense fallback={<div className="min-h-screen" style={{ background: "var(--background)" }} />}><Inner /></Suspense>;
}
