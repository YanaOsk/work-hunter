"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useLanguage } from "./LanguageProvider";

/**
 * לוח מונפש בדף הבית: הסקאוט שולח כרטיסים והלוח מתמלא לבד, בלולאה.
 * האנימציה רצה רק כשהלוח על המסך. מי שביקש פחות תנועה רואה לוח מלא וקבוע.
 * הצבעים כתובים ישירות (inline), כי הלוח נשאר בהיר גם בעיצוב הכהה.
 */

type Kind = "jobs" | "cv" | "week" | "track" | "prep" | "ask";
interface Panel { k: Kind; x: number; y: number; w: number; h: number; bg: string; title: string }
interface Item { k: Kind; x: number; y: number; w: number; h: number; at: number; rot: number; sp: number; style?: CSSProperties; node: ReactNode }
interface Layout { W: number; H: number; scout: { x: number; y: number; r: number }; panels: Panel[]; items: Item[]; days: { x: number; y: number; w: number; t: string }[]; title: number }

const INK = "#1F1B10";
const LOOP = 12.4;
const FADE_AT = 11.7;

const JOBS = ["נציגת שירות", "מנהל משרד", "מוכרת בחנות", "רכז גיוס", "עוזרת אישית", "פקיד קבלה", "מתאמת פגישות", "אחראי משמרת", "רכזת לקוחות", "בק אופיס"];
const TERMS = ["קרוב לבית", "עד 16:00", "מהבית", "היברידי", "גמיש", "בלי שבת"];
const DAYS = ["ראשון", "שני", "שלישי", "רביעי", "חמישי"];
const WEEK: [string, string][] = [
  ["משרות חדשות", "12 מהסקאוט"], ["קורות חיים", "לנציגת שירות"], ["ראיון 10:00", "מוכנים!"], ["מעקב הגשות", ""], ["ראיון שני", "14:30"],
  ["מסמנים תנאים", "קרוב לבית"], ["שולחים הגשות", "3 משרות"], ["הודעת תודה", "אחרי הראיון"], ["קורות חיים", "לרכז גיוס"], ["בודקים שכר", "עם היועץ"],
  ["בוחרים תבנית", "ירוק או כחול?"], ["מתרגלים ראיון", "20 דקות"], ["משרות חדשות", "8 מהסקאוט"], ["שולחים הגשות", "2 משרות"], ["הצעה!", "בודקים תנאים"],
  ["מה הכיוון?", "עם היועץ"], ["שאלות לראיון", "3 שאלות"], ["מכתב מקדים", "קצר"], ["ראיון 9:30", "בזום"], ["סוף שבוע!", ""],
];
const TRACK: [string, string, string][] = [["נציגת שירות", "ראיון", "#C9F0DB"], ["מנהל משרד", "נשלח", "#F1F1F3"], ["רכזת לקוחות", "נשלח", "#F1F1F3"], ["פקיד קבלה", "ענו!", "#F5CF47"], ["בק אופיס", "נשלח", "#F1F1F3"]];
const PREP = ["ספרו לי על עצמכם", "למה דווקא אצלנו?", "מה היה הכי קשה?", "יש לכם שאלות?"];
const ASK = ["איזה כיוון מתאים לי?", "מה טווח השכר?", "איך עונים על זה?", "מה הצעד הבא?"];
const TINT = ["#FFF1C4", "#FFE1EA", "#DDF5E7", "#DDF0FF", "#ECE5FF", "#FFE7D8"];

/** מספרים אקראיים קבועים, כדי שהשרת והדפדפן יציירו אותו לוח בדיוק. */
function rng(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

function buildLayout(narrow: boolean): Layout {
  const R = rng(narrow ? 11 : 7);
  const shuffled = (n: number) => Array.from({ length: n }, (_, i) => [R(), i]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const when = (n: number, i: number, a = 0.4, b = 8.4) => Math.round((a + (b - a) * Math.pow((i + 0.6 * R()) / n, 0.8)) * 1000) / 1000;
  const round = (v: number) => Math.round(v * 100) / 100;
  const items: Item[] = [];
  const add = (k: Kind, x: number, y: number, w: number, h: number, at: number, node: ReactNode, style?: CSSProperties, rot = 0) =>
    items.push({ k, x, y, w, h, at, node, style, rot: round(rot), sp: round(R()) });

  const two = (a: string, b: string, big: number, small: number) => (
    <>
      <span style={{ display: "block", fontSize: big, fontWeight: 700, lineHeight: 1.15 }}>{a}</span>
      {b && <span style={{ display: "block", fontSize: small, marginTop: 3, opacity: 0.68 }}>{b}</span>}
    </>
  );

  const S = narrow
    ? { W: 720, H: 1130, title: 28, scout: { x: 360, y: 1044, r: 70 } }
    : { W: 1600, H: 900, title: 25, scout: { x: 768, y: 780, r: 84 } };
  const panels: Panel[] = narrow
    ? [
        { k: "jobs", x: 20, y: 20, w: 680, h: 354, bg: "#ECE5FF", title: "משרות שהסקאוט מצא" },
        { k: "cv", x: 20, y: 394, w: 330, h: 300, bg: "#FFE1EA", title: "קורות חיים" },
        { k: "track", x: 370, y: 394, w: 330, h: 300, bg: "#FFF1C4", title: "מעקב הגשות" },
        { k: "week", x: 20, y: 714, w: 680, h: 246, bg: "#FFFFFF", title: "השבוע שלי" },
      ]
    : [
        { k: "jobs", x: 1150, y: 24, w: 426, h: 440, bg: "#ECE5FF", title: "משרות שהסקאוט מצא" },
        { k: "cv", x: 1150, y: 486, w: 426, h: 390, bg: "#FFE1EA", title: "קורות חיים מותאמים" },
        { k: "week", x: 410, y: 24, w: 716, h: 648, bg: "#FFFFFF", title: "השבוע שלי" },
        { k: "track", x: 24, y: 24, w: 362, h: 304, bg: "#FFF1C4", title: "מעקב הגשות" },
        { k: "prep", x: 24, y: 350, w: 362, h: 254, bg: "#DDF0FF", title: "תרגול ראיון" },
        { k: "ask", x: 24, y: 626, w: 362, h: 250, bg: "#DDF5E7", title: "שאלו את היועץ" },
      ];
  const P = Object.fromEntries(panels.map((p) => [p.k, p])) as Partial<Record<Kind, Panel>>;

  // משרות
  {
    const p = P.jobs!, c = narrow ? 2 : 2, r = narrow ? 4 : 6, n = c * r, cw = (p.w - 28) / c, ch = narrow ? 70 : 62;
    shuffled(n).forEach((q, i) =>
      add("jobs", p.x + 14 + (q % c) * cw, p.y + 60 + Math.floor(q / c) * ch, cw - 8, ch - 8, when(n, i),
        <>
          <span style={{ position: "absolute", left: 12, top: narrow ? 14 : 12, width: 12, height: 12, borderRadius: 9, background: "#4ADE80" }} />
          {two(JOBS[q % JOBS.length], TERMS[(q * 5 + 1) % TERMS.length], narrow ? 23 : 18, narrow ? 18 : 14)}
        </>, { padding: narrow ? "7px 14px" : "7px 12px" }, (R() - 0.5) * 2));
  }
  // קורות חיים: תבניות אמיתיות מהאתר
  {
    const p = P.cv!, c = narrow ? 3 : 5, r = 2, n = c * r, cw = (p.w - 24) / c, ch = narrow ? 118 : 160;
    shuffled(n).forEach((q, i) =>
      add("cv", p.x + 12 + (q % c) * cw, p.y + 58 + Math.floor(q / c) * ch, cw - 8, ch - 8, when(n, i, 0.9),
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`/board/p${q % 10}.webp`} alt="" loading="lazy" style={{ width: "100%", height: "auto", display: "block" }} />, undefined, (R() - 0.5) * 4));
  }
  // השבוע
  const wk = P.week!, wc = (wk.w - 28) / 5, wTop = narrow ? 88 : 104;
  {
    const r = narrow ? 2 : 4, n = 5 * r, ch = narrow ? 76 : 132;
    shuffled(n).forEach((q, i) => {
      const [a, b] = WEEK[q], d = q % 5, hot = /^ראיון|הצעה/.test(a);
      add("week", wk.x + wk.w - 14 - (d + 1) * wc + 4, wk.y + wTop + Math.floor(q / 5) * ch, wc - 8, ch - 8, when(n, i, 0.7),
        two(a, narrow ? "" : b, narrow ? 20 : 19, 15), { padding: narrow ? "9px 10px" : "11px 12px", background: hot ? "#F5CF47" : TINT[(q * 3 + d) % 6], borderColor: "transparent" }, (R() - 0.5) * 1.8);
    });
  }
  const days = DAYS.map((t, i) => ({ t, x: wk.x + wk.w - 14 - (i + 1) * wc, y: wk.y + (narrow ? 54 : 66), w: wc }));
  // מעקב
  TRACK.slice(0, narrow ? 4 : 5).forEach(([a, s, c], i) => {
    const p = P.track!, h = narrow ? 58 : 48;
    add("track", p.x + 12, p.y + 58 + i * h, p.w - 24, h - 8, 1.2 + i * 1.5,
      <span style={{ display: "flex", justifyContent: "space-between", alignItems: "center", height: "100%", fontSize: narrow ? 21 : 18, fontWeight: 600 }}>
        {a}<span style={{ background: c, borderRadius: 20, padding: "1px 12px", fontSize: narrow ? 18 : 15 }}>{s}</span>
      </span>, { padding: "0 14px" });
  });
  // תרגול ויועץ (רק במסך רחב)
  if (!narrow) {
    const bubble = (k: "prep" | "ask", list: string[], from: number) => list.forEach((t, i) => {
      const p = P[k]!;
      add(k, i % 2 ? p.x + 12 : p.x + 62, p.y + 58 + i * 47, p.w - 74, 40, from + i * 1.7,
        <span style={{ fontSize: 18, fontWeight: 600 }}>{t}</span>, { padding: "7px 16px", borderRadius: 20, background: i % 2 ? "#fff" : "#F5CF47", borderColor: "transparent" });
    });
    bubble("prep", PREP, 1.6);
    bubble("ask", ASK, 2.1);
  }
  return { ...S, panels, items, days };
}

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

export default function TeamBoard() {
  const { lang } = useLanguage();
  const wrap = useRef<HTMLDivElement>(null);
  const cards = useRef<(HTMLDivElement | null)[]>([]);
  const counts = useRef<Partial<Record<Kind, HTMLSpanElement | null>>>({});
  const scout = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const narrow = width > 0 && width < 640;
  const L = useMemo(() => buildLayout(narrow), [narrow]);
  const scale = width / L.W;

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const measure = () => setWidth(el.clientWidth);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [lang]);

  useEffect(() => {
    const el = wrap.current;
    if (!el || !width) return;

    const draw = (time: number) => {
      const t = time % LOOP;
      const fade = t > FADE_AT ? Math.max(0, 1 - (t - FADE_AT) / 0.45) : 1;
      const n: Partial<Record<Kind, number>> = {};
      L.items.forEach((o, i) => {
        const c = cards.current[i];
        if (!c) return;
        const p = Math.min(1, Math.max(0, (t - o.at) / 0.8));
        // כרטיס שכבר נחת לא משתנה, אז לא כותבים אותו שוב בכל פריים
        const key = p <= 0 || fade <= 0 ? "off" : p >= 1 && fade >= 1 ? "set" : "";
        if (p > 0.9 && fade > 0) n[o.k] = (n[o.k] ?? 0) + 1;
        if (key && c.dataset.s === key) return;
        c.dataset.s = key;
        if (key === "off") { c.style.opacity = "0"; return; }
        const e = easeOut(p), arc = Math.sin(p * Math.PI);
        const x = L.scout.x + (o.x + o.w / 2 - L.scout.x) * e - o.w / 2;
        const y = L.scout.y + (o.y + o.h / 2 - L.scout.y) * e - o.h / 2 - arc * (50 + 60 * o.sp);
        c.style.opacity = String(Math.min(1, p * 5) * fade);
        c.style.zIndex = p < 1 ? "4" : "2";
        c.style.transform = `translate(${x}px,${y}px) rotate(${o.rot + (1 - e) * (o.sp - 0.5) * 60}deg) scale(${p < 1 ? 0.4 + 0.6 * e : 1})`;
      });
      L.panels.forEach(({ k }) => {
        const c = counts.current[k], v = String(fade < 1 ? 0 : n[k] ?? 0);
        if (c && c.textContent !== v) c.textContent = v;
      });
      if (scout.current) scout.current.style.transform = `rotate(${Math.sin(time * 4) * 3}deg) scale(${1 + 0.025 * Math.sin(time * 8)})`;
    };

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { draw(10); return; }

    let raf = 0, last = 0, clock = 0;
    const tick = (now: number) => {
      clock += last ? Math.min(0.1, (now - last) / 1000) : 0;
      last = now;
      draw(clock);
      raf = requestAnimationFrame(tick);
    };
    draw(0);
    const io = new IntersectionObserver(([en]) => {
      cancelAnimationFrame(raf);
      last = 0;
      if (en.isIntersecting) raf = requestAnimationFrame(tick);
    }, { threshold: 0.15 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [L, width]);

  if (lang !== "he") return null;

  return (
    <section className="py-10 md:py-16 px-4 md:px-6" dir="rtl">
      <div className="max-w-6xl mx-auto">
        <h2 className="text-2xl sm:text-3xl font-bold text-white text-center tracking-[-0.02em]">ככה נראה צוות שמחפש לכם עבודה</h2>
        <p className="text-white/55 text-sm sm:text-base text-center mt-2 mb-8">סקאוט, יועץ וכלי לקורות חיים, במקום אחד. אתם רק מספרים מה חשוב לכם.</p>
        <div
          ref={wrap}
          role="img"
          aria-label="המחשה: הסקאוט ממלא לוח במשרות, קורות חיים מותאמים, תרגול ראיון ומעקב הגשות"
          className="relative w-full overflow-hidden rounded-2xl md:rounded-3xl aspect-[720/1130] sm:aspect-[1600/900]"
          style={{ background: "#FBF9F4", border: "1px solid rgba(31,27,16,.1)", boxShadow: "0 18px 50px rgba(31,27,16,.10)" }}
        >
          <div aria-hidden style={{ position: "absolute", left: 0, top: 0, width: L.W, height: L.H, transformOrigin: "0 0", transform: `scale(${scale})`, color: INK, visibility: width ? "visible" : "hidden" }}>
            {L.panels.map((p) => (
              <div key={p.k} style={{ position: "absolute", left: p.x, top: p.y, width: p.w, height: p.h, background: p.bg, borderRadius: 24, border: "1.5px solid rgba(31,27,16,.09)" }}>
                <span style={{ position: "absolute", top: 13, right: 20, fontSize: L.title, fontWeight: 800 }}>{p.title}</span>
                {p.k !== "week" && (
                  <span ref={(e) => { counts.current[p.k] = e; }} style={{ position: "absolute", top: 14, left: 16, minWidth: 48, textAlign: "center", fontSize: L.title - 5, fontWeight: 700, background: INK, color: "#F5CF47", borderRadius: 20, padding: "1px 12px" }}>0</span>
                )}
              </div>
            ))}
            {L.days.map((d) => (
              <span key={d.t} style={{ position: "absolute", left: d.x, top: d.y, width: d.w, textAlign: "center", fontSize: narrow ? 20 : 19, fontWeight: 600, opacity: 0.6 }}>{d.t}</span>
            ))}
            {L.items.map((o, i) => (
              <div
                key={`${narrow}-${i}`}
                ref={(e) => { cards.current[i] = e; }}
                style={{ position: "absolute", left: 0, top: 0, width: o.w, height: o.h, opacity: 0, overflow: "hidden", background: "#fff", borderRadius: 12, border: "1.5px solid rgba(31,27,16,.12)", boxShadow: "0 3px 10px rgba(31,27,16,.08)", ...o.style }}
              >
                {o.node}
              </div>
            ))}
            <div ref={scout} style={{ position: "absolute", left: L.scout.x - L.scout.r, top: L.scout.y - L.scout.r, width: L.scout.r * 2, height: L.scout.r * 2, zIndex: 6 }}>
              <ScoutFace />
            </div>
          </div>
        </div>
        <p className="text-white/40 text-xs text-center mt-3">הלוח הוא המחשה. הכלים אמיתיים.</p>
      </div>
    </section>
  );
}

function ScoutFace() {
  return (
    <svg viewBox="-310 -330 620 620" width="100%" height="100%" strokeLinecap="round" strokeLinejoin="round">
      <circle cy="-20" r="300" fill="#F5CF47" />
      <g fill={INK}>
        <rect x="-236" y="-60" width="70" height="120" rx="30" />
        <rect x="166" y="-60" width="70" height="120" rx="30" />
      </g>
      <rect x="-204" y="-170" width="408" height="336" rx="112" fill="#fff" />
      <rect x="-152" y="-120" width="304" height="236" rx="82" fill="#26231D" />
      <ellipse cx="-66" cy="-14" rx="33" ry="41" fill="#fff" />
      <ellipse cx="66" cy="-14" rx="33" ry="41" fill="#fff" />
      <circle cx="-62" cy="-20" r="18" fill={INK} />
      <circle cx="70" cy="-20" r="18" fill={INK} />
      <path d="M-42,56 Q0,96 42,56" fill="none" stroke="#F5CF47" strokeWidth="18" />
    </svg>
  );
}
