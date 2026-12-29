"use client";

import { useState, useEffect, useCallback } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { findPurchasable, type Plan } from "@/lib/plans";
import { queueAutoStart } from "@/lib/autoStart";

export default function CheckoutPage({
  planId,
  returnTo,
  orderId,
  failed,
}: {
  planId: string;
  returnTo?: string;
  orderId?: string;
  failed?: boolean;
}) {
  const router = useRouter();
  const { data: session, status } = useSession();

  const plan: Plan | null = findPurchasable(planId);

  const [loading, setLoading] = useState(false);
  const [terms, setTerms] = useState(false);
  const [error, setError] = useState(failed ? "התשלום לא הושלם. אפשר לנסות שוב." : "");
  const [success, setSuccess] = useState(false);
  const [verifyTimedOut, setVerifyTimedOut] = useState(false);
  const [countdown, setCountdown] = useState(3);

  useEffect(() => {
    if (status === "unauthenticated") router.replace("/auth/signin");
  }, [status, router]);

  // חזרה מ-Morning עם מזהה הזמנה: בודקים מול השרת עד שהתשלום מאומת
  useEffect(() => {
    if (!orderId || status !== "authenticated") return;
    let cancelled = false;
    let tries = 0;
    const tick = async () => {
      if (cancelled) return;
      tries++;
      try {
        const res = await fetch(`/api/checkout/status?order=${encodeURIComponent(orderId)}`);
        const d = await res.json().catch(() => ({}));
        if (d.status === "paid") { if (!cancelled) setSuccess(true); return; }
      } catch { /* ננסה שוב */ }
      if (tries >= 30) { if (!cancelled) setVerifyTimedOut(true); return; }
      setTimeout(tick, 3000);
    };
    tick();
    return () => { cancelled = true; };
  }, [orderId, status]);

  const doReturnRedirect = useCallback(() => {
    if (returnTo) {
      router.replace(decodeURIComponent(returnTo));
    }
  }, [returnTo, router]);

  useEffect(() => {
    if (!success || !returnTo) return;
    if (countdown <= 0) {
      doReturnRedirect();
      return;
    }
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [success, returnTo, countdown, doReturnRedirect]);

  if (status === "loading" || !session) {
    return (
      <div style={{ background: "var(--background)" }} className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-purple-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!plan) {
    return (
      <div style={{ background: "var(--background)" }} className="min-h-screen flex flex-col items-center justify-center gap-4 text-white">
        <p className="text-lg">מסלול לא נמצא</p>
        <button onClick={() => router.push("/pricing")} className="text-purple-400 hover:text-purple-300 transition">
          חזרה לתמחור
        </button>
      </div>
    );
  }

  async function handlePay() {
    if (!terms) { setError("צריך לאשר את תנאי השימוש לפני התשלום."); return; }
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId, returnTo: returnTo ? decodeURIComponent(returnTo) : undefined, terms }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok || !d.url) throw new Error(d.error ?? `שגיאה (${res.status})`);
      // מעבר לטופס התשלום המאובטח של Morning
      window.location.href = d.url;
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "שגיאה לא צפויה");
      setLoading(false);
    }
  }

  if (orderId && !success) {
    return (
      <div style={{ background: "var(--background)" }} className="min-h-screen flex items-center justify-center px-4" dir="rtl">
        <div className="max-w-md w-full text-center">
          {verifyTimedOut ? (
            <>
              <h1 className="text-white text-xl font-bold mb-3">התשלום עדיין בבדיקה</h1>
              <p className="text-white/60 text-sm mb-6">
                אם החיוב בוצע, המסלול ייפתח תוך כמה דקות ונשלח לכם מייל אישור. אפשר לרענן את הדף.
              </p>
              <button
                onClick={() => router.push("/profile")}
                className="bg-purple-600 hover:bg-purple-500 text-white font-semibold px-8 py-3 rounded-xl transition text-sm"
              >
                לפרופיל שלי
              </button>
            </>
          ) : (
            <>
              <div className="w-10 h-10 border-2 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-5" />
              <p className="text-white/70 text-sm">מאמתים את התשלום...</p>
            </>
          )}
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div style={{ background: "var(--background)" }} className="min-h-screen flex items-center justify-center px-4">
        <div className="max-w-lg w-full text-center">
          {/* Confirmation badge */}
          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-emerald-500 to-green-400 flex items-center justify-center mx-auto mb-6 shadow-lg shadow-emerald-500/30">
            <svg className="w-10 h-10 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h1 className="text-white text-2xl font-bold mb-2">הרכישה הושלמה!</h1>
          <p className="text-white/60 text-sm mb-1">
            מסלול <span className="text-purple-300 font-semibold">{plan.nameHe}</span> פעיל עכשיו
          </p>

          {/* If we know where the user came from, redirect there automatically */}
          {returnTo ? (
            <div className="mt-8">
              <p className="text-white/50 text-sm mb-5">
                מחזירים אתכם לדף הקודם בעוד {countdown}...
              </p>
              <button
                onClick={doReturnRedirect}
                className="bg-purple-600 hover:bg-purple-500 text-white font-semibold px-8 py-3 rounded-xl transition text-sm"
              >
                חזרה עכשיו ←
              </button>
            </div>
          ) : (
            <>
              <p className="text-white/40 text-xs mb-10">מה תרצו לעשות עכשיו?</p>

              {/* Mode choice — same pattern as home page */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                {/* Job search */}
                <button
                  onClick={() => { queueAutoStart("jobs"); router.push("/"); }}
                  className="group relative bg-white/5 hover:bg-white/10 border border-white/10 hover:border-purple-500/50 rounded-3xl p-7 text-right transition-all duration-200 hover:shadow-xl hover:shadow-purple-900/30"
                >
                  <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                    <svg className="w-6 h-6 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                  </div>
                  <p className="text-white font-bold text-lg mb-1">חיפוש עבודה</p>
                  <p className="text-white/50 text-sm leading-relaxed">אמצא לכם משרות מתאימות עכשיו לפי הפרופיל שלכם</p>
                  <div className="absolute top-4 left-4 opacity-0 group-hover:opacity-100 transition-opacity">
                    <svg className="w-5 h-5 text-purple-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                  </div>
                </button>

                {/* Career advisor */}
                <button
                  onClick={() => router.push("/advisor?profileId=default-advisor")}
                  className="group relative bg-gradient-to-br from-purple-600/20 via-white/5 to-violet-600/20 hover:from-purple-600/30 hover:to-violet-600/30 border border-purple-500/40 hover:border-purple-500/70 rounded-3xl p-7 text-right transition-all duration-200 hover:shadow-xl hover:shadow-purple-900/40"
                >
                  <div className="w-12 h-12 rounded-2xl bg-purple-500/20 border border-purple-500/30 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                    <svg className="w-6 h-6 text-purple-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                    </svg>
                  </div>
                  <p className="text-white font-bold text-lg mb-1">ייעוץ תעסוקתי</p>
                  <p className="text-white/50 text-sm leading-relaxed">אבחון אישיות, כיוון מקצועי, שיפור קורות חיים וראיון מדומה</p>
                  <div className="absolute top-4 left-4 opacity-0 group-hover:opacity-100 transition-opacity">
                    <svg className="w-5 h-5 text-purple-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                  </div>
                </button>
              </div>

              <button
                onClick={() => router.push("/profile")}
                className="text-white/35 hover:text-white/60 text-sm transition"
              >
                לפרופיל שלי
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  const priceStr =
    plan.price === 0
      ? "חינם"
      : `${plan.displayPrice}${plan.per ? ` ${plan.per}` : ""}`;

  return (
    <div style={{ background: "var(--background)" }} className="min-h-screen py-10 px-4" dir="rtl">
      <div className="max-w-lg mx-auto space-y-5">

        {/* Header */}
        <div className="flex items-center gap-3 mb-2">
          <button
            onClick={() => router.back()}
            className="text-white/40 hover:text-white/70 transition px-3 py-2 rounded-xl hover:bg-white/5 text-sm"
          >
            חזרה
          </button>
          <div>
            <h1 className="text-white font-bold text-xl">תשלום מאובטח</h1>
            <p className="text-white/40 text-xs">Work Hunter</p>
          </div>
        </div>

        {/* Plan summary card */}
        <div className="bg-[#1a1730] border border-purple-500/25 rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white/45 text-xs uppercase tracking-wider mb-1">המסלול שנבחר</p>
              <p className="text-white font-bold text-lg">{plan.nameHe}</p>
            </div>
            <div className="text-right">
              <p className="text-purple-300 font-bold text-2xl">{plan.displayPrice}</p>
              {plan.per && <p className="text-white/40 text-xs">{plan.per}</p>}
            </div>
          </div>
          <div className="mt-4 pt-4 border-t border-white/8 flex flex-wrap gap-x-4 gap-y-1">
            {plan.featuresHe.slice(0, 3).map((f) => (
              <p key={f} className="text-white/50 text-xs flex items-center gap-1.5">
                <span className="text-emerald-400">✓</span>{f}
              </p>
            ))}
            {plan.featuresHe.length > 3 && (
              <p className="text-white/30 text-xs">+{plan.featuresHe.length - 3} נוספים</p>
            )}
          </div>
        </div>

        {/* Payment info — the card is entered on Morning's secure page */}
        <div className="bg-[#1a1730] border border-white/8 rounded-2xl p-5">
          <p className="text-white/70 text-sm leading-relaxed">
            בלחיצה על התשלום תועברו לדף תשלום מאובטח של Morning (חשבונית ירוקה). תשלום חד-פעמי למסלול, בלי חידוש אוטומטי. הקבלה תישלח למייל שלכם.
          </p>
        </div>

        {/* אישור התנאים לפני רכישה */}
        <label className="flex items-start gap-3 text-white/70 text-sm leading-relaxed cursor-pointer px-1">
          <input type="checkbox" className="mt-1 w-4 h-4 shrink-0 accent-[#5E6AD2]" checked={terms}
            onChange={(e) => { setTerms(e.target.checked); if (e.target.checked) setError(""); }} />
          <span>
            קראתי ואני מאשר/ת את <Link href="/terms" target="_blank" className="text-purple-400 hover:text-purple-300 underline">תנאי השימוש והביטול</Link> ואת <Link href="/privacy" target="_blank" className="text-purple-400 hover:text-purple-300 underline">מדיניות הפרטיות</Link>
          </span>
        </label>

        {/* Error */}
        {error && (
          <div className="bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm px-4 py-3 rounded-xl">
            {error}
          </div>
        )}

        {/* Pay button */}
        <button
          onClick={handlePay}
          disabled={loading}
          className="w-full bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-500 hover:to-violet-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-base py-4 rounded-2xl transition active:scale-[0.98] shadow-lg shadow-purple-900/40"
        >
          {loading ? (
            <span className="flex items-center justify-center gap-2">
              <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
              מעבד...
            </span>
          ) : (
            `שלם ${priceStr}`
          )}
        </button>

        {/* Trust line */}
        <div className="flex items-center justify-center gap-4 text-white/25 text-xs">
          <span className="flex items-center gap-1">
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
            תשלום מאובטח
          </span>
          <span>·</span>
          <span>SSL מוצפן</span>
          <span>·</span>
          <span>PCI DSS</span>
        </div>
      </div>
    </div>
  );
}
