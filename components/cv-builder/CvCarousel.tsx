"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import type { CvData } from "@/lib/cvBuilder";
import { TemplateThumb } from "./TemplateGallery";

export interface CarouselItem {
  key: string;
  title: string;
  subtitle?: string;
  badges?: string[];
  /** Small marker shown in the strip under the preview (e.g. a colour dot). */
  swatch?: string;
  data: CvData;
}

interface Props {
  open: boolean;
  lang: "he" | "en";
  heading: string;
  hint?: string;
  items: CarouselItem[];
  initialKey?: string;
  /** Optional area above the preview (filters, category tabs). */
  toolbar?: ReactNode;
  confirmLabel: string;
  confirmNote?: string;
  onConfirm: (item: CarouselItem) => void;
  onClose: () => void;
  /** Fires on every flip, so the page behind can preview live if it wants. */
  onChange?: (item: CarouselItem) => void;
}

/** Full-screen flipper: one large live preview at a time, arrows / swipe / keys to move. */
export default function CvCarousel(props: Props) {
  // Mount the inner part only while open, so it starts fresh on the current choice each time.
  return props.open ? <CarouselInner {...props} /> : null;
}

function CarouselInner({
  open, lang, heading, hint, items, initialKey, toolbar, confirmLabel, confirmNote, onConfirm, onClose, onChange,
}: Props) {
  const he = lang === "he";
  const [index, setIndex] = useState(() => Math.max(0, items.findIndex((it) => it.key === initialKey)));
  const touchX = useRef<number | null>(null);
  const strip = useRef<HTMLDivElement>(null);

  const count = items.length;
  const safe = count ? Math.min(index, count - 1) : 0;
  const item = items[safe];

  const go = useCallback((delta: number) => {
    if (!count) return;
    setIndex((i) => (i + delta + count) % count);
  }, [count]);

  useEffect(() => {
    if (open && item) onChange?.(item);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, item?.key]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      // In RTL the "next" item sits to the left.
      if (e.key === "ArrowLeft") go(he ? 1 : -1);
      if (e.key === "ArrowRight") go(he ? -1 : 1);
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [open, go, he, onClose]);

  // Keep the active chip visible in the strip.
  useEffect(() => {
    const el = strip.current?.querySelector<HTMLElement>(`[data-idx="${safe}"]`);
    el?.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
  }, [safe]);

  if (!open) return null;

  const arrow = (dir: "prev" | "next") => {
    // Visual direction: in RTL "next" points left.
    const pointsLeft = (dir === "next") === he;
    return (
      <button
        type="button"
        onClick={() => go(dir === "next" ? 1 : -1)}
        className="flex-shrink-0 w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center bg-white/10 hover:bg-white/20 text-white border border-white/15 transition active:scale-95"
        aria-label={dir === "next" ? (he ? "הבא" : "Next") : (he ? "הקודם" : "Previous")}
      >
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
          <path strokeLinecap="round" strokeLinejoin="round" d={pointsLeft ? "M15 19l-7-7 7-7" : "M9 5l7 7-7 7"} />
        </svg>
      </button>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4" role="dialog" aria-modal="true" aria-label={heading} dir={he ? "rtl" : "ltr"}>
      <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full max-w-3xl max-h-[96vh] flex flex-col bg-gradient-to-br from-slate-800 to-slate-900 border border-white/10 rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-4 sm:px-5 pt-4 pb-2">
          <div className="min-w-0">
            <h2 className="text-white text-base sm:text-lg font-bold">{heading}</h2>
            {hint && <p className="text-white/45 text-xs mt-0.5">{hint}</p>}
          </div>
          <button type="button" onClick={onClose} className="text-white/50 hover:text-white p-1 flex-shrink-0" aria-label={he ? "סגירה" : "Close"}>
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        {toolbar && (
          <div className="px-4 sm:px-5 pb-2 overflow-x-auto [&>div]:flex-nowrap [&_button]:whitespace-nowrap [&_button]:flex-shrink-0" style={{ scrollbarWidth: "thin" }}>
            {toolbar}
          </div>
        )}

        {count === 0 || !item ? (
          <p className="text-white/40 text-sm py-16 text-center">{he ? "אין פריטים שמתאימים לסינון." : "Nothing matches these filters."}</p>
        ) : (
          <>
            {/* Stage */}
            <div
              className="flex-1 min-h-0 flex items-center justify-center gap-2 sm:gap-4 px-2 sm:px-4 py-2"
              onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }}
              onTouchEnd={(e) => {
                if (touchX.current === null) return;
                const dx = e.changedTouches[0].clientX - touchX.current;
                touchX.current = null;
                if (Math.abs(dx) < 45) return;
                // Swiping toward the reading direction moves forward.
                go((dx > 0) === he ? 1 : -1);
              }}
            >
              {arrow("prev")}
              <div className="flex-1 min-w-0 flex justify-center">
                <div className="w-full" style={{ maxWidth: "min(440px, calc((96dvh - 360px) * 0.707))" }}>
                  <TemplateThumb key={item.key} data={item.data} className="shadow-2xl" />
                </div>
              </div>
              {arrow("next")}
            </div>

            {/* Caption */}
            <div className="px-4 sm:px-5 pt-1 text-center">
              <div className="flex items-center justify-center gap-2 flex-wrap">
                {item.swatch && <span className="w-4 h-4 rounded-full border border-white/40" style={{ background: item.swatch }} />}
                <span className="text-white font-bold text-base">{item.title}</span>
                {item.badges?.map((b) => (
                  <span key={b} className="text-[10px] font-semibold px-1.5 py-[1px] rounded-full bg-white/10 text-white/70">{b}</span>
                ))}
                <span className="text-white/35 text-xs tabular-nums">{safe + 1} / {count}</span>
              </div>
              {item.subtitle && <p className="text-white/50 text-xs mt-0.5 line-clamp-2">{item.subtitle}</p>}
            </div>

            {/* Strip */}
            <div ref={strip} className="flex gap-1.5 overflow-x-auto px-4 sm:px-5 py-2.5" style={{ scrollbarWidth: "thin" }}>
              {items.map((it, i) => (
                <button
                  key={it.key}
                  type="button"
                  data-idx={i}
                  onClick={() => setIndex(i)}
                  title={it.title}
                  aria-label={it.title}
                  aria-current={i === safe}
                  className={
                    it.swatch
                      ? `flex-shrink-0 w-7 h-7 rounded-full border-2 transition ${i === safe ? "border-white scale-110" : "border-white/20 hover:border-white/60"}`
                      : `flex-shrink-0 px-2.5 py-1 rounded-full text-[11px] font-medium border transition whitespace-nowrap ${i === safe ? "bg-purple-600 border-purple-500 text-white" : "bg-white/5 border-white/10 text-white/60 hover:text-white"}`
                  }
                  style={it.swatch ? { background: it.swatch } : undefined}
                >
                  {it.swatch ? null : it.title}
                </button>
              ))}
            </div>

            {/* Action */}
            <div className="px-4 sm:px-5 pb-4 pt-1 border-t border-white/10">
              <button
                type="button"
                onClick={() => onConfirm(item)}
                className="w-full mt-3 bg-purple-600 hover:bg-purple-500 text-white text-sm font-semibold py-3 rounded-xl transition active:scale-[0.99]"
              >
                {confirmLabel}
              </button>
              {confirmNote && <p className="text-white/40 text-[11px] mt-1.5 text-center">{confirmNote}</p>}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
