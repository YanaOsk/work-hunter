"use client";

import { useEffect, useRef, useState } from "react";
import CvPreview from "./CvPreview";
import { CV_TEMPLATES, CV_TEMPLATE_STYLES, type CvData, type CvTemplate, type CvTemplateStyle } from "@/lib/cvBuilder";

/** Renders a real CvPreview at a fixed design width and scales it down. */
export function TemplateThumb({ data, designWidth = 720, className = "" }: { data: CvData; designWidth?: number; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.3);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const update = () => setScale(el.clientWidth / designWidth);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [designWidth]);
  return (
    <div ref={box} className={`relative w-full overflow-hidden bg-white rounded-md ${className}`} style={{ aspectRatio: "210 / 297" }} aria-hidden>
      <div className="absolute top-0 left-0 origin-top-left pointer-events-none select-none" style={{ width: designWidth, transform: `scale(${scale})` }}>
        <CvPreview data={data} />
      </div>
    </div>
  );
}

export interface GalleryFilters {
  style: CvTemplateStyle | "all";
  photo: boolean;
  ats: boolean;
  oneColumn: boolean;
}

export function filterTemplates(f: GalleryFilters) {
  return CV_TEMPLATES.filter((tpl) =>
    (f.style === "all" || tpl.style === f.style) &&
    (!f.photo || tpl.supportsPhoto) &&
    (!f.ats || tpl.atsSafe) &&
    (!f.oneColumn || tpl.columns === 1),
  );
}

export function GalleryFilterBar({ lang, value, onChange }: { lang: "he" | "en"; value: GalleryFilters; onChange: (f: GalleryFilters) => void }) {
  const he = lang === "he";
  const chip = (active: boolean) =>
    `px-3 py-1 rounded-full text-xs font-medium transition border ${
      active ? "bg-purple-600 border-purple-500 text-white" : "bg-white/5 border-white/10 text-white/60 hover:text-white hover:bg-white/10"
    }`;
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <button type="button" className={chip(value.style === "all")} onClick={() => onChange({ ...value, style: "all" })}>{he ? "הכל" : "All"}</button>
      {CV_TEMPLATE_STYLES.map((s) => (
        <button type="button" key={s.id} className={chip(value.style === s.id)} onClick={() => onChange({ ...value, style: s.id })}>
          {he ? s.labelHe : s.labelEn}
        </button>
      ))}
      <span className="w-px h-5 bg-white/10 mx-1" />
      <button type="button" className={chip(value.photo)} onClick={() => onChange({ ...value, photo: !value.photo })} aria-pressed={value.photo}>{he ? "עם תמונה" : "Photo"}</button>
      <button type="button" className={chip(value.oneColumn)} onClick={() => onChange({ ...value, oneColumn: !value.oneColumn })} aria-pressed={value.oneColumn}>{he ? "עמודה אחת" : "One column"}</button>
      <button type="button" className={chip(value.ats)} onClick={() => onChange({ ...value, ats: !value.ats })} aria-pressed={value.ats}>{he ? "ידידותי ל-ATS" : "ATS-friendly"}</button>
    </div>
  );
}

export const EMPTY_FILTERS: GalleryFilters = { style: "all", photo: false, ats: false, oneColumn: false };

/** Grid of live template previews. */
export function TemplateGrid({ lang, data, selected, onSelect, filters }: {
  lang: "he" | "en";
  data: CvData;
  selected?: CvTemplate;
  onSelect: (id: CvTemplate) => void;
  filters: GalleryFilters;
}) {
  const he = lang === "he";
  const list = filterTemplates(filters);
  if (list.length === 0) {
    return <p className="text-white/40 text-sm py-10 text-center">{he ? "אין תבניות שמתאימות לסינון." : "No templates match these filters."}</p>;
  }
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
      {list.map((tpl) => (
        <button
          type="button"
          key={tpl.id}
          data-template={tpl.id}
          onClick={() => onSelect(tpl.id)}
          className={`group text-start rounded-xl p-2 border transition ${
            selected === tpl.id ? "border-purple-400 bg-purple-500/10" : "border-white/[0.08] bg-white/[0.03] hover:border-white/25 hover:bg-white/[0.06]"
          }`}
        >
          <TemplateThumb data={{ ...data, template: tpl.id }} className="shadow-lg group-hover:shadow-xl transition" />
          <div className="mt-2 px-1">
            <div className="flex items-center gap-1.5">
              <span className="text-white text-[13px] font-semibold">{he ? tpl.labelHe : tpl.labelEn}</span>
              {tpl.isNew && <span className="text-[9.5px] font-bold px-1.5 py-[1px] rounded-full bg-emerald-400/15 text-emerald-300">{he ? "חדש" : "New"}</span>}
              {tpl.atsSafe && <span className="text-[9.5px] font-semibold px-1.5 py-[1px] rounded-full bg-white/10 text-white/60">ATS</span>}
            </div>
            <p className="text-white/45 text-[11px] leading-snug mt-0.5 line-clamp-2">{he ? tpl.descHe : tpl.descEn}</p>
          </div>
        </button>
      ))}
    </div>
  );
}
