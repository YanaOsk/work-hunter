"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useLanguage } from "../LanguageProvider";
import { getSampleCv } from "@/lib/cvSamples";
import { CV_ACCENT_COLORS, CV_TEMPLATES, type CvData, type CvTemplate } from "@/lib/cvBuilder";
import { getTemplateShowcaseCv } from "@/lib/cvTemplateSample";
import CvPreview from "./CvPreview";
import CvCarousel, { type CarouselItem } from "./CvCarousel";
import { CV_EXAMPLES, CV_EXAMPLE_CATEGORIES } from "@/lib/cvExamples";
import { EMPTY_FILTERS, GalleryFilterBar, TemplateThumb, filterTemplates, type GalleryFilters } from "./TemplateGallery";

const CATEGORIES = CV_EXAMPLE_CATEGORIES;
const EXAMPLES = CV_EXAMPLES;

const SAMPLE_KEY = "work_hunter_cv_sample";

function openInBuilder(router: ReturnType<typeof useRouter>, cv: CvData) {
  try { sessionStorage.setItem(SAMPLE_KEY, JSON.stringify(cv)); } catch {}
  router.push("/cv-builder");
}

function ExampleCard({ example }: { example: typeof EXAMPLES[0] }) {
  const { lang } = useLanguage();
  const router = useRouter();
  const preview = useMemo(() => {
    const cv = getSampleCv(example.id, "he");
    return cv ? { ...cv, template: example.template, accentColor: example.accent } : null;
  }, [example]);

  const handleOpen = () => {
    const cv = getSampleCv(example.id, lang);
    if (cv) openInBuilder(router, { ...cv, template: example.template, accentColor: example.accent });
    else router.push("/cv-builder");
  };
  const tplLabel = CV_TEMPLATES.find((t) => t.id === example.template)?.labelHe;

  return (
    <div className="flex flex-col rounded-xl overflow-hidden border border-white/[0.08] hover:border-white/20 transition-all bg-white/[0.03] hover:bg-white/[0.06]">
      <div className="p-3">
        {preview && <TemplateThumb data={preview} className="shadow-md" />}
      </div>
      <div className="px-3 pb-3">
        <p className="text-white text-[11px] font-semibold leading-tight truncate mb-0.5">{example.title}</p>
        <p className="text-white/35 text-[10px] mb-2">{example.exp} · {tplLabel}</p>
        <button
          onClick={handleOpen}
          className="w-full text-[10px] font-semibold py-1.5 rounded-lg transition-all hover:opacity-90 active:scale-[0.97] bg-white/10 text-white/85 hover:bg-white/15"
        >
          {lang === "he" ? "צפה בדוגמה" : "View Example"}
        </button>
      </div>
    </div>
  );
}

// ── Template preview modal ──────────────────────────────────────────────────

function TemplatePreviewModal({ id, onClose }: { id: CvTemplate; onClose: () => void }) {
  const router = useRouter();
  const [cvLang, setCvLang] = useState<"he" | "en">("he");
  const [photo, setPhoto] = useState(true);
  const [accent, setAccent] = useState("#2563eb");
  const [long, setLong] = useState(false);
  const sheet = useRef<HTMLDivElement>(null);
  const meta = CV_TEMPLATES.find((t) => t.id === id)!;
  const cv = useMemo(() => getTemplateShowcaseCv(cvLang, { template: id, photo: photo && !!meta.supportsPhoto, accent, long }), [cvLang, id, photo, accent, long, meta.supportsPhoto]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // Development-only hooks used by the visual regression script.
  useEffect(() => {
    if (process.env.NODE_ENV !== "development") return;
    const w = window as unknown as Record<string, unknown>;
    w.__cvShowcase = {
      set: (o: { lang?: "he" | "en"; photo?: boolean; accent?: string; long?: boolean }) => {
        if (o.lang) setCvLang(o.lang);
        if (o.photo !== undefined) setPhoto(o.photo);
        if (o.accent) setAccent(o.accent);
        if (o.long !== undefined) setLong(o.long);
      },
      pdf: async () => {
        const { renderCvPdf } = await import("@/lib/cvPdfExport");
        const el = sheet.current?.firstElementChild as HTMLElement;
        const images: string[] = [];
        const pdf = await renderCvPdf(el, { onPage: (u) => images.push(u) });
        return { pages: pdf.getNumberOfPages(), uri: pdf.output("datauristring"), images };
      },
    };
    return () => { delete w.__cvShowcase; };
  }, []);

  const tog = (active: boolean) => `px-3 py-1 rounded-full text-xs font-medium border transition ${active ? "bg-purple-600 border-purple-500 text-white" : "bg-white/5 border-white/10 text-white/60 hover:text-white"}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6" role="dialog" aria-modal="true" aria-label={meta.labelHe}>
      <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full max-w-5xl max-h-[94vh] flex flex-col md:flex-row bg-gradient-to-br from-slate-800 to-slate-900 border border-white/10 rounded-2xl shadow-2xl overflow-hidden">
        <div className="md:w-[290px] flex-shrink-0 p-5 border-b md:border-b-0 md:border-e border-white/10 overflow-y-auto">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-white text-xl font-bold">{meta.labelHe}</h3>
              <p className="text-white/50 text-xs mt-1 leading-relaxed">{meta.descHe}</p>
            </div>
            <button type="button" onClick={onClose} className="text-white/50 hover:text-white p-1" aria-label="סגירה">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>
          <p className="text-white/40 text-[11px] mt-4 mb-1.5">שפת קורות החיים</p>
          <div className="flex gap-1.5">
            <button type="button" className={tog(cvLang === "he")} onClick={() => setCvLang("he")}>עברית</button>
            <button type="button" className={tog(cvLang === "en")} onClick={() => setCvLang("en")}>English</button>
          </div>
          {meta.supportsPhoto && (
            <>
              <p className="text-white/40 text-[11px] mt-4 mb-1.5">תמונה</p>
              <div className="flex gap-1.5">
                <button type="button" className={tog(photo)} onClick={() => setPhoto(true)}>עם</button>
                <button type="button" className={tog(!photo)} onClick={() => setPhoto(false)}>בלי</button>
              </div>
            </>
          )}
          <p className="text-white/40 text-[11px] mt-4 mb-1.5">צבע</p>
          {(() => {
            const ci = Math.max(0, CV_ACCENT_COLORS.findIndex((c) => c.hex === accent));
            const step = (d: number) => setAccent(CV_ACCENT_COLORS[(ci + d + CV_ACCENT_COLORS.length) % CV_ACCENT_COLORS.length].hex);
            const btn = "w-8 h-8 rounded-full flex items-center justify-center bg-white/10 hover:bg-white/20 text-white border border-white/15 transition active:scale-95";
            return (
              <div className="flex items-center gap-2">
                <button type="button" className={btn} onClick={() => step(-1)} aria-label="הצבע הקודם">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
                </button>
                <div className="flex-1 flex items-center justify-center gap-2 min-w-0">
                  <span className="w-6 h-6 rounded-full border-2 border-white flex-shrink-0" style={{ background: accent }} />
                  <span className="text-white text-xs truncate">{CV_ACCENT_COLORS[ci].labelHe}</span>
                  <span className="text-white/35 text-[10px] tabular-nums">{ci + 1}/{CV_ACCENT_COLORS.length}</span>
                </div>
                <button type="button" className={btn} onClick={() => step(1)} aria-label="הצבע הבא">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
                </button>
              </div>
            );
          })()}
          <button
            type="button"
            onClick={() => openInBuilder(router, { ...cv, personal: { ...cv.personal, photo: "" } })}
            className="w-full mt-6 bg-purple-600 hover:bg-purple-500 text-white text-sm font-semibold py-2.5 rounded-lg transition"
          >
            השתמשו בתבנית הזו
          </button>
          <p className="text-white/35 text-[10.5px] mt-2 leading-relaxed">התוכן לדוגמה ייפתח בבונה קורות החיים, ושם מחליפים אותו בפרטים שלכם.</p>
        </div>
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-950/40">
          <div ref={sheet} className="max-w-[720px] mx-auto" data-preview-sheet>
            <CvPreview data={cv} />
          </div>
        </div>
      </div>
    </div>
  );
}

interface Props {
  compact?: boolean;
}

export default function CvExamplesContent({ compact = false }: Props) {
  const [activeCategory, setActiveCategory] = useState("all");
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<GalleryFilters>(EMPTY_FILTERS);
  const [previewId, setPreviewId] = useState<CvTemplate | null>(null);
  const [showGallery, setShowGallery] = useState(false);
  const galleryData = useMemo(() => getTemplateShowcaseCv("he", { photo: true }), []);
  const galleryItems = useMemo<CarouselItem[]>(
    () => filterTemplates(filters).map((tpl) => ({
      key: tpl.id,
      title: tpl.labelHe,
      subtitle: tpl.descHe,
      badges: [...(tpl.isNew ? ["חדש"] : []), ...(tpl.atsSafe ? ["ATS"] : [])],
      data: { ...galleryData, template: tpl.id },
    })),
    [filters, galleryData],
  );

  const filtered = EXAMPLES.filter(e => {
    const matchCat = activeCategory === "all" || e.category === activeCategory;
    const matchQ = !query || e.title.includes(query);
    return matchCat && matchQ;
  });

  return (
    <div dir="rtl">
      {!compact && (
        <div className="mb-8 text-center">
          <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-[-0.02em] mb-2">
            קורות חיים לכל מקצוע
          </h2>
          <p className="text-white/50 text-sm">
            {CV_TEMPLATES.length} תבניות עיצוב ודוגמאות מקצועיות בעברית. בחרו תבנית או מקצוע וצרו קורות חיים מותאמים אישית.
          </p>
        </div>
      )}

      {/* Templates */}
      <section className="mb-12" id="templates">
        <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
          <div>
            <h3 className="text-white text-lg font-bold">תבניות עיצוב</h3>
            <p className="text-white/40 text-xs mt-0.5">כל התבניות עובדות בעברית ובאנגלית, עם תמונה או בלי, ובכל צבע.</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setShowGallery(true)}
          className="w-full sm:w-auto flex items-center justify-center gap-3 px-5 py-3.5 rounded-xl text-white font-semibold transition border bg-gradient-to-r from-purple-600/30 to-indigo-600/30 border-purple-400/40 hover:from-purple-600/45 hover:to-indigo-600/45"
        >
          <span className="flex -space-x-2 rtl:space-x-reverse" aria-hidden>
            {["#4f46e5", "#e11d48", "#0d9488"].map((c) => (
              <span key={c} className="w-6 h-8 rounded-[3px] bg-white border border-black/10 shadow" style={{ borderTop: `4px solid ${c}` }} />
            ))}
          </span>
          פתיחת גלריית התבניות
          <span className="text-white/60 font-normal text-sm">· {CV_TEMPLATES.length} תבניות</span>
        </button>
        <CvCarousel
          open={showGallery}
          lang="he"
          heading="גלריית תבניות"
          hint="דפדפו בחצים או בהחלקה בין התבניות."
          items={galleryItems}
          toolbar={<GalleryFilterBar lang="he" value={filters} onChange={setFilters} />}
          confirmLabel="לתצוגה מלאה ובחירת צבע"
          onConfirm={(it) => { setShowGallery(false); setPreviewId(it.key as CvTemplate); }}
          onClose={() => setShowGallery(false)}
        />
      </section>

      <h3 className="text-white text-lg font-bold mb-4">דוגמאות לפי מקצוע</h3>

      {/* Search */}
      <div className="relative max-w-xs mb-6">
        <svg className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
        <input
          type="text"
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="חפש מקצוע..."
          className="w-full bg-white/[0.06] border border-white/[0.10] text-white placeholder:text-white/30 rounded-xl py-2 ps-4 pe-9 text-sm focus:outline-none focus:border-[var(--accent)]/50 transition"
        />
      </div>

      {/* Category tabs */}
      <div className="flex flex-wrap gap-2 mb-6">
        {CATEGORIES.map(cat => (
          <button
            key={cat.id}
            onClick={() => setActiveCategory(cat.id)}
            className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all border ${
              activeCategory === cat.id
                ? "bg-[var(--accent)] border-[var(--accent)] text-white shadow-md shadow-[var(--accent)]/25"
                : "bg-white/5 border-white/10 text-white/55 hover:text-white/80 hover:border-white/20"
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <p className="text-white/40 text-sm py-12 text-center">לא נמצאו תוצאות.</p>
      ) : (
        <>
          <p className="text-white/30 text-xs mb-4">{filtered.length} דוגמאות</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {filtered.map(ex => (
              <ExampleCard key={ex.id} example={ex} />
            ))}
          </div>
        </>
      )}

      {previewId && <TemplatePreviewModal id={previewId} onClose={() => setPreviewId(null)} />}
    </div>
  );
}
