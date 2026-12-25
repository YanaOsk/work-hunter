"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ONE_TIME_PRODUCTS, PLANS, type PlanId } from "@/lib/plans";

type Mode = "subscription" | "one-time";

const SUB_ORDER: { id: PlanId; tagHe: string; tagEn: string; featured?: boolean }[] = [
  { id: "monthly", tagHe: "לחיפוש עבודה פעיל", tagEn: "For an active job search" },
  { id: "quarterly", tagHe: "הכי משתלם לחיפוש רציני", tagEn: "Best value for a serious search", featured: true },
  { id: "annual", tagHe: "לצמיחה לאורך זמן", tagEn: "For long-term growth" },
];

const Check = ({ color = "var(--acc-purple)" }: { color?: string }) => (
  <svg className="w-4 h-4 flex-shrink-0 mt-0.5" viewBox="0 0 20 20" fill="currentColor" style={{ color }} aria-hidden>
    <path fillRule="evenodd" d="M16.704 5.29a1 1 0 010 1.414l-7.5 7.5a1 1 0 01-1.414 0l-3.5-3.5a1 1 0 111.414-1.414L8.5 12.083l6.79-6.793a1 1 0 011.414 0z" clipRule="evenodd" />
  </svg>
);

/** Pricing table: subscriptions and one-time purchases, in the account (grey + yellow) look. */
export default function PriceTable({ he, currentPlan }: { he: boolean; currentPlan?: string | null }) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("subscription");

  const seg = (m: Mode, label: string) => (
    <button
      type="button"
      onClick={() => setMode(m)}
      aria-pressed={mode === m}
      className="px-4 sm:px-6 py-2 rounded-xl text-sm font-semibold transition-colors"
      style={mode === m
        ? { background: "var(--acc-panel)", color: "var(--acc-text)", boxShadow: "0 1px 3px rgba(0,0,0,.08)" }
        : { color: "var(--acc-muted)" }}
    >
      {label}
    </button>
  );

  return (
    <section className="wh-acc rounded-3xl px-4 sm:px-8 py-8 sm:py-10" dir={he ? "rtl" : "ltr"} style={{ background: "var(--acc-bg)" }}>
      <div className="text-center max-w-xl mx-auto mb-7">
        <p className="acc-faint text-xs mb-1">{he ? "המחירון של Work Hunter" : "Work Hunter pricing"}</p>
        <h2 className="acc-text text-3xl sm:text-4xl font-extrabold tracking-[-0.02em]">
          {he ? "בוחרים איך לחפש" : "Choose how you search"}<span style={{ color: "var(--acc-purple)" }}>.</span>
        </h2>
        <p className="acc-muted text-sm sm:text-base mt-2">
          {he ? "מנוי למי שמחפש ברצינות, או תשלום חד-פעמי למי שצריך רק דבר אחד. בלי חידוש אוטומטי." : "A plan for a serious search, or a one-time purchase for a single need. No auto-renewal."}
        </p>
      </div>

      {/* Toggle */}
      <div className="flex justify-center mb-8">
        <div className="inline-flex p-1 rounded-2xl gap-1" style={{ background: "var(--acc-panel-2)", border: "1px solid var(--acc-border)" }}>
          {seg("subscription", he ? "מנויים" : "Plans")}
          {seg("one-time", he ? "חד-פעמי" : "One-time")}
        </div>
      </div>

      {mode === "subscription" ? (
        <>
          <div className="grid gap-4 md:grid-cols-3 max-w-5xl mx-auto items-stretch">
            {SUB_ORDER.map(({ id, tagHe, tagEn, featured }) => {
              const p = PLANS[id];
              const isCurrent = currentPlan === id;
              return (
                <div key={id}
                  className={`relative flex flex-col rounded-2xl p-6 ${featured ? "order-first md:order-none" : ""}`}
                  style={featured
                    ? { background: "#1C1C1E", color: "#FFFFFF", border: "1px solid #1C1C1E", boxShadow: "0 18px 40px rgba(28,28,30,.18)" }
                    : { background: "var(--acc-panel)", border: "1px solid var(--acc-border)" }}
                >
                  {featured && (
                    <span className="absolute -top-3 start-6 text-xs font-bold px-3 py-1 rounded-full" style={{ background: "var(--acc-purple)", color: "#1F1B10" }}>
                      {he ? "מומלץ" : "Recommended"}
                    </span>
                  )}
                  <p className="text-sm font-semibold" style={{ color: featured ? "rgba(255,255,255,.7)" : "var(--acc-muted)" }}>{he ? p.nameHe : p.nameEn}</p>
                  <div className="flex items-baseline gap-1.5 mt-2">
                    <span className="text-5xl font-extrabold tracking-tight tabular-nums" style={{ color: featured ? "#FFFFFF" : "var(--acc-text)" }}>{p.displayPrice}</span>
                    <span className="text-sm" style={{ color: featured ? "rgba(255,255,255,.55)" : "var(--acc-faint)" }}>{p.per}</span>
                  </div>
                  <p className="text-xs mt-1 h-4" style={{ color: featured ? "var(--acc-purple)" : "var(--acc-faint)" }}>
                    {he ? p.subPriceHe ?? "" : p.subPriceEn ?? ""}
                  </p>
                  <p className="text-sm font-medium mt-3 mb-4" style={{ color: featured ? "rgba(255,255,255,.85)" : "var(--acc-text)" }}>{he ? tagHe : tagEn}</p>
                  <ul className="flex flex-col gap-2.5 mb-6">
                    {p.featuresHe.map((f) => (
                      <li key={f} className="flex items-start gap-2 text-sm" style={{ color: featured ? "rgba(255,255,255,.8)" : "var(--acc-muted)" }}>
                        <Check />{f}
                      </li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    disabled={isCurrent}
                    onClick={() => router.push(`/checkout?plan=${id}`)}
                    className="mt-auto w-full py-3 rounded-xl text-sm font-bold transition disabled:opacity-60"
                    style={featured
                      ? { background: "var(--acc-purple)", color: "#1F1B10" }
                      : { background: "var(--acc-panel-2)", color: "var(--acc-text)", border: "1px solid var(--acc-border)" }}
                  >
                    {isCurrent ? (he ? "המסלול הנוכחי שלך" : "Your current plan") : (he ? `לבחירת ${p.nameHe}` : `Choose ${p.nameEn}`)}
                  </button>
                </div>
              );
            })}
          </div>
          <p className="acc-faint text-xs text-center mt-5">
            {he ? "התשלום חד-פעמי לכל תקופה ולא מתחדש לבד. רוצים להמשיך? פשוט רוכשים שוב." : "Each period is paid once and never renews by itself."}
          </p>
        </>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 max-w-5xl mx-auto items-stretch">
            {ONE_TIME_PRODUCTS.map((p) => (
              <div key={p.id} className="relative flex flex-col rounded-2xl p-5"
                style={{ background: "var(--acc-panel)", border: p.bestValue ? "2px solid var(--acc-purple)" : "1px solid var(--acc-border)" }}>
                {p.bestValue && (
                  <span className="absolute -top-3 start-5 text-xs font-bold px-3 py-1 rounded-full" style={{ background: "var(--acc-purple)", color: "#1F1B10" }}>
                    {he ? "הכי משתלם" : "Best value"}
                  </span>
                )}
                <div className="acc-tile w-10 h-10 rounded-xl flex items-center justify-center text-lg mb-3" aria-hidden>{p.icon}</div>
                <p className="acc-text font-bold">{he ? p.nameHe : p.nameEn}</p>
                <div className="flex items-baseline gap-1 mt-1">
                  <span className="acc-text text-4xl font-extrabold tabular-nums">₪{p.price}</span>
                  <span className="acc-faint text-xs">{he ? "חד-פעמי" : "once"}</span>
                </div>
                {p.worthHe && <p className="text-xs mt-0.5" style={{ color: "var(--acc-purple-strong)" }}>{p.worthHe}</p>}
                <ul className="flex flex-col gap-2 mt-4 mb-5">
                  {p.featuresHe.map((f) => (
                    <li key={f} className="acc-muted flex items-start gap-2 text-sm"><Check />{f}</li>
                  ))}
                </ul>
                <button type="button" onClick={() => router.push(`/checkout?plan=${p.id}`)}
                  className="mt-auto w-full py-2.5 rounded-xl text-sm font-bold transition"
                  style={p.bestValue
                    ? { background: "var(--acc-purple)", color: "#1F1B10" }
                    : { background: "var(--acc-panel-2)", color: "var(--acc-text)", border: "1px solid var(--acc-border)" }}>
                  {he ? "לרכישה" : "Buy"}
                </button>
              </div>
            ))}
          </div>
          <p className="acc-faint text-xs text-center mt-5">
            {he ? "צריכים יותר משתי פעולות? המנוי החודשי משתלם יותר." : "Need more than a couple? The monthly plan is better value."}
          </p>
        </>
      )}

      {/* Free tier */}
      <div className="max-w-5xl mx-auto mt-8 rounded-2xl px-5 py-4 flex flex-col sm:flex-row sm:items-center gap-3"
        style={{ background: "var(--acc-panel)", border: "1px solid var(--acc-border)" }}>
        <div className="flex-1">
          <p className="acc-text text-sm font-bold">{he ? "מתחילים בחינם" : "Start free"}</p>
          <p className="acc-muted text-xs mt-0.5">{PLANS.free.featuresHe.join(" · ")}</p>
        </div>
        <button type="button" onClick={() => router.push("/advisor")}
          className="text-sm font-bold px-4 py-2 rounded-xl flex-shrink-0" style={{ background: "var(--acc-purple-soft)", color: "var(--acc-purple-strong)" }}>
          {he ? "לאבחון החינמי" : "Free assessment"}
        </button>
      </div>
    </section>
  );
}
