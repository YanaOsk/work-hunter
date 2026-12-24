"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useLanguage } from "../LanguageProvider";
import { getSampleCv } from "@/lib/cvSamples";
import { CV_ACCENT_COLORS, CV_TEMPLATES, type CvData, type CvTemplate } from "@/lib/cvBuilder";
import { getTemplateShowcaseCv } from "@/lib/cvTemplateSample";
import CvPreview from "./CvPreview";
import { EMPTY_FILTERS, GalleryFilterBar, TemplateGrid, TemplateThumb, type GalleryFilters } from "./TemplateGallery";

const CATEGORIES = [
  { id: "all", label: "הכל" },
  { id: "tech", label: "טכנולוגיה" },
  { id: "marketing", label: "שיווק" },
  { id: "finance", label: "כספים" },
  { id: "medical", label: "רפואה" },
  { id: "education", label: "חינוך" },
  { id: "management", label: "ניהול" },
  { id: "design", label: "עיצוב" },
  { id: "law", label: "משפטים" },
  { id: "hr", label: "משאבי אנוש" },
];

// Each profession example is shown in a template that suits it.
const EXAMPLES: { id: string; title: string; category: string; accent: string; exp: string; template: CvTemplate }[] = [
  { id: "software-engineer", title: "מהנדס/ת תוכנה", category: "tech", accent: "#4f46e5", exp: "5 שנות ניסיון", template: "tech" },
  { id: "product-manager", title: "מנהל/ת מוצר", category: "tech", accent: "#2563eb", exp: "4 שנות ניסיון", template: "atlas" },
  { id: "data-scientist", title: "מדען/ית נתונים", category: "tech", accent: "#0891b2", exp: "3 שנות ניסיון", template: "slate" },
  { id: "devops", title: "מהנדס/ת DevOps", category: "tech", accent: "#0d9488", exp: "4 שנות ניסיון", template: "plain" },
  { id: "qa-engineer", title: "מהנדס/ת QA", category: "tech", accent: "#7c3aed", exp: "3 שנות ניסיון", template: "minimal" },
  { id: "fullstack", title: "מפתח/ת Full Stack", category: "tech", accent: "#1d4ed8", exp: "4 שנות ניסיון", template: "split" },
  { id: "marketing-manager", title: "מנהל/ת שיווק", category: "marketing", accent: "#e11d48", exp: "6 שנות ניסיון", template: "creative" },
  { id: "social-media", title: "מנהל/ת מדיה חברתית", category: "marketing", accent: "#db2777", exp: "2 שנות ניסיון", template: "campus" },
  { id: "content-writer", title: "כותב/ת תוכן", category: "marketing", accent: "#ea580c", exp: "3 שנות ניסיון", template: "clean" },
  { id: "sales-manager", title: "מנהל/ת מכירות", category: "marketing", accent: "#16a34a", exp: "5 שנות ניסיון", template: "bold" },
  { id: "accountant", title: "רואה חשבון", category: "finance", accent: "#1e3a5f", exp: "7 שנות ניסיון", template: "meridian" },
  { id: "financial-analyst", title: "אנליסט/ית פיננסי", category: "finance", accent: "#0369a1", exp: "4 שנות ניסיון", template: "ats" },
  { id: "cfo", title: "סמנכ\"ל/ית כספים", category: "finance", accent: "#92400e", exp: "12 שנות ניסיון", template: "exec2" },
  { id: "doctor", title: "רופא/ה", category: "medical", accent: "#134e4a", exp: "8 שנות ניסיון", template: "scholar" },
  { id: "nurse", title: "אח/ות", category: "medical", accent: "#0d9488", exp: "5 שנות ניסיון", template: "elegant" },
  { id: "physiotherapist", title: "פיזיותרפיסט/ית", category: "medical", accent: "#059669", exp: "4 שנות ניסיון", template: "accent" },
  { id: "teacher", title: "מורה", category: "education", accent: "#d97706", exp: "6 שנות ניסיון", template: "campus" },
  { id: "principal", title: "מנהל/ת בית ספר", category: "education", accent: "#15803d", exp: "10 שנות ניסיון", template: "meridian" },
  { id: "lecturer", title: "מרצה אקדמי/ת", category: "education", accent: "#7f1d1d", exp: "8 שנות ניסיון", template: "scholar" },
  { id: "project-manager", title: "מנהל/ת פרויקטים", category: "management", accent: "#4f46e5", exp: "6 שנות ניסיון", template: "gradient" },
  { id: "operations", title: "מנהל/ת תפעול", category: "management", accent: "#374151", exp: "7 שנות ניסיון", template: "split" },
  { id: "ceo", title: "מנכ\"ל/ית", category: "management", accent: "#0f172a", exp: "15 שנות ניסיון", template: "ivory" },
  { id: "ux-designer", title: "מעצב/ת UX/UI", category: "design", accent: "#9333ea", exp: "4 שנות ניסיון", template: "canvas" },
  { id: "graphic-designer", title: "מעצב/ת גרפי", category: "design", accent: "#c026d3", exp: "5 שנות ניסיון", template: "creative" },
  { id: "lawyer", title: "עורך/ת דין", category: "law", accent: "#1e293b", exp: "8 שנות ניסיון", template: "executive" },
  { id: "legal-advisor", title: "יועץ/ת משפטי", category: "law", accent: "#1e3a5f", exp: "6 שנות ניסיון", template: "ivory" },
  { id: "hr-manager", title: "מנהל/ת משאבי אנוש", category: "hr", accent: "#be123c", exp: "5 שנות ניסיון", template: "atlas" },
  { id: "recruiter", title: "רקרוטר/ית", category: "hr", accent: "#0ea5e9", exp: "3 שנות ניסיון", template: "slate" },
];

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
          <div className="flex flex-wrap gap-1.5 max-h-[110px] overflow-y-auto">
            {CV_ACCENT_COLORS.map((c) => (
              <button key={c.hex} type="button" title={c.labelHe} onClick={() => setAccent(c.hex)}
                className={`w-6 h-6 rounded-full border-2 transition ${accent === c.hex ? "border-white scale-110" : "border-white/20 hover:border-white/60"}`}
                style={{ background: c.hex }} />
            ))}
          </div>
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
  const galleryData = useMemo(() => getTemplateShowcaseCv("he", { photo: true }), []);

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
        <div className="mb-5"><GalleryFilterBar lang="he" value={filters} onChange={setFilters} /></div>
        <TemplateGrid lang="he" data={galleryData} filters={filters} onSelect={setPreviewId} />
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
          className="w-full bg-white/[0.06] border border-white/[0.10] text-white placeholder:text-white/30 rounded-xl py-2 ps-4 pe-9 text-sm focus:outline-none focus:border-[#5E6AD2]/50 transition"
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
                ? "bg-[#5E6AD2] border-[#5E6AD2] text-white shadow-md shadow-[#5E6AD2]/25"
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
