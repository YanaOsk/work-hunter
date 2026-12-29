"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { characterSize } from "./characters";
import Link from "next/link";
import { AppMode } from "@/lib/types";
import catalog from "@/lib/libraryCatalog.json";
import "@/app/concept-home.css";

/**
 * דף הבית בעיצוב החדש (סגול, דמויות, Rubik), לפי work-hunter-reel/concept.
 * המסר (יאנה, 28.12.2026): שלושה כלים + ספרייה — 1 קורות חיים עם AI, 2 ייעוץ תעסוקתי AI, 3 הסקאוט.
 */

const TERMS = {
  early: "מסיימים מוקדם", half: "חצי משרה", preg: "מתאים בהריון", near: "קרוב לבית",
  home: "מהבית", sat: "בלי שבת", flex: "שעות גמישות",
} as const;
type Term = keyof typeof TERMS;
const JOBS: [string, Term[]][] = [
  ["נציגת שירות", ["near", "early", "sat", "preg"]], ["מזכירה רפואית", ["half", "early", "preg", "near"]], ["רכז גיוס", ["home", "flex", "sat"]],
  ["מתאמת פגישות", ["home", "half", "preg", "flex"]], ["פקיד קבלה", ["near", "sat", "early"]], ["עורכת תוכן", ["home", "flex", "half"]],
  ["אחראי משמרת", ["near"]], ["בק אופיס", ["home", "early", "flex", "preg"]], ["מוכרת בחנות", ["near", "half"]],
];
const TEMPLATES = ["תכלת", "ארגמן", "ארז", "שביל", "גפן", "צבעוני", "כרמל", "קשת"];
const FIXES = [["לכתוב את שם התפקיד בכותרת", 14], ["להוסיף מספר להישג אחד", 12], ["להעביר את הטלפון לגוף הדף", 9]] as const;
const ANSWERS = [
  ["נולדתי בחיפה, למדתי ביסודי ליד הבית, ואחר כך…", "ארוך מדי. המראיינת מחכה לשמוע למה באתם דווקא לכאן."],
  ["אני חרוצה, אחראית, ועם יחסי אנוש מעולים.", "ככה כולם עונים. חסרה דוגמה אחת מהעבודה."],
  ["שלוש שנים אני פותרת תלונות של לקוחות. עכשיו אני מחפשת מקום לגדול בו.", "בול. מה עשיתם ומה אתם מחפשים, בשני משפטים."],
];
const STATUS = ["שמור", "הוגש", "ראיון"];
const STATUS_TEXT = ["עוד לא נשלח", "נשלח, מחכים לתשובה", "ראיון מחר בעשר"];
const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion:reduce)").matches;
const jump = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: reduced() ? "auto" : "smooth", block: "start" });

function Robot({ pupRef, boxRef }: { pupRef: React.RefObject<SVGGElement | null>; boxRef: React.RefObject<HTMLDivElement | null> }) {
  return (
    <div className="scout" ref={boxRef} aria-hidden="true">
      <svg viewBox="-330 -350 660 520" strokeLinecap="round" strokeLinejoin="round">
        <g stroke="#1D1438" strokeWidth="17">
          <path d="M0,-212V-262" fill="none" /><circle cx="0" cy="-292" r="40" fill="#F5CF47" />
          <rect x="-300" y="-70" width="84" height="152" rx="36" fill="#F5CF47" /><rect x="216" y="-70" width="84" height="152" rx="36" fill="#F5CF47" />
          <rect x="-258" y="-212" width="516" height="424" rx="142" fill="#fff" />
        </g>
        <rect x="-196" y="-150" width="392" height="300" rx="104" fill="#26305E" />
        <ellipse cx="-86" cy="-30" rx="42" ry="52" fill="#fff" /><ellipse cx="86" cy="-30" rx="42" ry="52" fill="#fff" />
        <g className="pup" ref={pupRef} fill="#1D1438"><circle cx="-86" cy="-30" r="24" /><circle cx="86" cy="-30" r="24" /></g>
        <path d="M-52,62Q0,112 52,62" fill="none" stroke="#F5CF47" strokeWidth="22" />
      </svg>
    </div>
  );
}

/** העיניים של הרובוט עוקבות אחרי העכבר (במחשב בלבד) */
function useEyes(bounce?: unknown) {
  const pup = useRef<SVGGElement>(null);
  const box = useRef<HTMLDivElement>(null);
  // קפיצה קטנה של העיניים כשהמשרות מסתדרות מחדש
  useEffect(() => {
    if (bounce === undefined || !pup.current) return;
    pup.current.style.transform = "translate(0,12px)";
    const t = setTimeout(() => { if (pup.current) pup.current.style.transform = ""; }, 900);
    return () => clearTimeout(t);
  }, [bounce]);
  useEffect(() => {
    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch" || !box.current || !pup.current) return;
      const r = box.current.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return;
      const x = e.clientX - r.x - r.width / 2, y = e.clientY - r.y - r.height / 2, d = Math.hypot(x, y) || 1, k = Math.min(1, d / 200);
      pup.current.style.transform = `translate(${(x / d) * 15 * k}px,${(y / d) * 20 * k}px)`;
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, []);
  return { pup, box };
}

const TOOLS = [
  { n: "1", id: "tool-cv", t: "קורות חיים עם AI", d: "עשרות תבניות, וקורות חיים לפי משרה מקישור" },
  { n: "2", id: "tool-advisor", t: "ייעוץ תעסוקתי AI", d: "למי שאיבד כיוון או רוצה להתחיל מחדש" },
  { n: "3", id: "tool-scout", t: "הסקאוט", d: "משרות לפי כל התנאים שלכם" },
  { n: "+", id: "tool-library", t: "ספריית המדריכים", d: "למי שמעדיף לעשות הכול לבד" },
];

function Hero({ onChoose }: { onChoose: (m: AppMode) => void }) {
  const { pup, box } = useEyes();
  return (
    <section className="hero" id="top">
      <div className="say">
        <h1>מוצאים כיוון.<br />מוצאים עבודה.</h1>
        <p>עם הכלים החכמים של Work Hunter: יועץ AI שעוזר לכם למצוא את עצמכם, וסקאוט וקורות חיים שמביאים אתכם לעבודה הבאה.</p>
        <div className="hero-cta">
          <button type="button" className="btn" onClick={() => onChoose("jobs")}>💼 למצוא עבודה</button>
          <button type="button" className="btn white" onClick={() => onChoose("advisor")}>🧭 למצוא כיוון</button>
          <button type="button" className="ghost" onClick={() => jump("how")}>איך זה עובד?</button>
        </div>
      </div>
      <div className="field">
        <Robot pupRef={pup} boxRef={box} />
        <p className="count">כל הדרך לעבודה הבאה</p>
        <ol className="jobs tools">
          {TOOLS.map((x, k) => (
            <li key={x.id} style={{ ["--i" as string]: k }}>
              <button type="button" onClick={() => jump(x.id)}>
                <span className="num" aria-hidden>{x.n}</span>
                <span><b>{x.t}</b><span>{x.d}</span></span>
                <em aria-hidden>←</em>
              </button>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}


function TwoPaths({ onChoose }: { onChoose: (m: AppMode) => void }) {
  return (
    <section className="paths" aria-label="שתי הדרכים">
      <article className="path p-dir">
        <div>
          <p className="path-k">🧭 מוצאים כיוון</p>
          <h2>לא יודעים מה הלאה?</h2>
          <p>איבדתם כיוון, רוצים להחליף מקצוע או להתחיל מחדש? יועץ ה-AI שלנו עוזר לכם לגלות מה באמת מתאים לכם, ובונה איתכם תוכנית צעד אחרי צעד. אף פעם לא מאוחר מדי.</p>
          <button type="button" className="btn dark" onClick={() => onChoose("advisor")}>למצוא כיוון עם יועץ ה-AI</button>
        </div>
        <img src="/c/noa.webp" alt="" {...characterSize("noa")} loading="lazy" />
      </article>
      <article className="path p-job">
        <div>
          <p className="path-k">💼 מוצאים עבודה</p>
          <h2>יודעים מה אתם רוצים?</h2>
          <p>הסקאוט מוצא בשבילכם את המשרות שמתאימות בדיוק לחיים שלכם, ובונה לכל משרה קורות חיים שעוברים את הסינון. מהחיפוש ועד הראיון, הכול כאן.</p>
          <div className="row">
            <button type="button" className="btn dark" onClick={() => onChoose("jobs")}>למצוא עבודה עם הסקאוט</button>
            <Link href="/cv-builder" className="btn white">קורות חיים עם AI</Link>
          </div>
        </div>
        <img src="/c/omer.webp" alt="" {...characterSize("omer")} loading="lazy" />
      </article>
    </section>
  );
}

const STEPS = [
  ["מבינים מה מתאים לכם", "יועץ ה-AI"],
  ["קורות חיים שעוברים סינון", "בונה קורות החיים"],
  ["משרות שמתאימות בדיוק", "הסקאוט"],
  ["מגיעים מוכנים לראיון", "תרגול ראיון"],
  ["מתחילים לעבוד", "🎉"],
];

function Journey() {
  return (
    <section className="journey" aria-labelledby="journey-h">
      <h2 id="journey-h">מהכיוון ועד היום הראשון בעבודה</h2>
      <ol>
        {STEPS.map(([t, by], k) => (
          <li key={t} className={k === STEPS.length - 1 ? "last" : ""}>
            <span className="step-n" aria-hidden>{k === STEPS.length - 1 ? "✓" : k + 1}</span>
            <b>{t}</b><span className="by">{by}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

function ToolHead({ id, n, kicker, title, lead, children, img, tone }: { id: string; n: string; kicker: string; title: string; lead: string; children: React.ReactNode; img: string; tone: "sun" | "leaf" | "coral" | "violet" }) {
  return (
    <section className={`tool ${tone}`} id={id}>
      <div className="tool-txt">
        <p className="tool-k"><span className="num">{n}</span>{kicker}</p>
        <h2>{title}</h2>
        <p className="tool-lead">{lead}</p>
        {children}
      </div>
      <img src={`/c/${img}.webp`} alt="" {...characterSize(img)} loading="lazy" />
    </section>
  );
}

function CvHead() {
  return (
    <ToolHead id="tool-cv" n="1" kicker="קורות חיים עם AI" tone="coral" img="tamar"
      title="קורות חיים שפותחים דלתות"
      lead="מספרים לבינה המלאכותית על עצמכם, במילים שלכם, והיא כותבת קורות חיים שעוברים את הסינון ומראים למעסיק בדיוק את מה שהוא מחפש. עשרות תבניות מעוצבות, וציון שאומר מה לתקן לפני ששולחים.">
      <div className="paste">
        <p><b>יש לכם כבר משרה בעין?</b> מדביקים את הקישור שלה, ומקבלים קורות חיים שכתובים בדיוק בשבילה.</p>
        <div className="paste-box"><span dir="ltr">alljobs.co.il/job/…</span><em>מותאם למשרה ✨</em></div>
      </div>
      <div className="row">
        <Link href="/cv-builder" className="btn dark">לבניית קורות חיים</Link>
      </div>
    </ToolHead>
  );
}

function AdvisorHead({ onChoose }: { onChoose: (m: AppMode) => void }) {
  return (
    <ToolHead id="tool-advisor" n="2" kicker="ייעוץ תעסוקתי AI" tone="sun" img="noa"
      title="תמצאו את עצמכם. אף פעם לא מאוחר מדי"
      lead="איבדתם כיוון, רוצים להחליף מקצוע או להתחיל מחדש? יועץ ה-AI שלנו (לא בן אדם, זמין בכל שעה) שואל, מקשיב, ומוביל אתכם לכיוון שמתאים לכם באמת, ולתוכנית שמביאה אתכם לשם.">
      <ul className="ticks">
        <li>בודקים במה אתם טובים ומה מתאים לאופי שלכם</li>
        <li>מקבלים כיוון: איזו עבודה, לימודים או עסק משלכם</li>
        <li>מקבלים תוכנית ברורה, צעד אחרי צעד</li>
      </ul>
      <blockquote>״מתי לא שמתם לב שהזמן עובר?״</blockquote>
      <div className="row"><button type="button" className="btn dark" onClick={() => onChoose("advisor")}>לשיחה עם יועץ ה-AI</button></div>
    </ToolHead>
  );
}

function ScoutSection({ onChoose }: { onChoose: (m: AppMode) => void }) {
  const [on, setOn] = useState<Set<Term>>(() => new Set<Term>(["near", "early"]));
  const { pup, box } = useEyes(on);
  const N = on.size;
  const sorted = useMemo(() => JOBS.map(([n, t], i) => ({ n, t, i, m: t.filter((x) => on.has(x)).length })).sort((a, b) => b.m - a.m || a.i - b.i), [on]);
  const full = N ? sorted.filter((r) => r.m === N).length : JOBS.length;
  const count = !N ? "מה חשוב לכם? סמנו." : full === 0 ? "אין התאמה מלאה. אלה הכי קרובות." : full === 1 ? "משרה אחת עונה על הכול" : `${full} משרות עונות על הכול`;

  const toggle = (k: Term) => setOn((s) => { const n = new Set(s); if (n.has(k)) n.delete(k); else n.add(k); return n; });

  return (
    <section className="hero scout-sec" id="tool-scout">
      <div className="say">
        <p className="tool-k light"><span className="num">3</span>הסקאוט, הרובוט שלנו</p>
        <h2>המשרה שמתאימה לכם קיימת. הסקאוט מוצא אותה</h2>
        <p>מסמנים מה חשוב לכם, והסקאוט סורק בשבילכם את כל אתרי הדרושים ומביא את המשרות שעונות על התנאים שלכם, מהמתאימה ביותר. נסו:</p>
        <div className="terms" role="group" aria-label="מה חשוב לכם">
          {(Object.keys(TERMS) as Term[]).map((k) => (
            <button key={k} type="button" aria-pressed={on.has(k)} onClick={() => toggle(k)}>{TERMS[k]}</button>
          ))}
        </div>
        <button type="button" className="btn" onClick={() => onChoose("jobs")}>לחיפוש עם הסקאוט</button>
      </div>
      <div className="field">
        <Robot pupRef={pup} boxRef={box} />
        <p className="count" aria-live="polite">{count}</p>
        <ol className="jobs">
          {sorted.map((r, k) => (
            <li key={r.n} style={{ ["--i" as string]: k }} data-out={k > 4 ? "" : undefined} data-m={k > 3 ? "" : undefined} data-low={N > 0 && r.m < N ? "" : undefined}>
              <div>
                <b>{r.n}</b>
                <span>{r.t.map((x, q) => (
                  <span key={x}>{q ? ", " : ""}{on.has(x) ? <mark>{TERMS[x]}</mark> : <s>{TERMS[x]}</s>}</span>
                ))}</span>
              </div>
              <em>{N ? (r.m === N ? "מתאים" : r.m ? `${r.m} מתוך ${N}` : "פחות") : ""}</em>
            </li>
          ))}
        </ol>
        <p className="note">משרות לדוגמה</p>
      </div>
    </section>
  );
}

function LibraryBand() {
  const T = catalog.totals;
  return (
    <section className="lib" id="tool-library" aria-labelledby="lib-h">
      <div>
        <p className="tool-k"><span className="num">+</span>ספריית המדריכים</p>
        <h2 id="lib-h">לאלה שיכולים לעשות הכול לבד, יצרנו ספריית מדריכים</h2>
        <p>מדריכים מעשיים: כיוון, קורות חיים, לינקדאין, ראיונות, שכר, ורובריקה שלמה להייטק ובינה מלאכותית. לכל מדריך יש סרטון, מצגת ודפי משימות.</p>
        <Link href="/library" className="btn dark">לכל הפרטים ותוכן העניינים</Link>
      </div>
      <ul>
        <li><b>{T.guides}</b>מדריכים</li><li><b>{T.videos}</b>סרטונים</li><li><b>{T.guides}</b>מצגות</li><li><b>{T.tasks}</b>משימות</li>
      </ul>
    </section>
  );
}

function Turn() {
  const sec = useRef<HTMLElement>(null);
  const [n, setN] = useState(0);
  useEffect(() => {
    const go = () => {
      const s = sec.current; if (!s) return;
      const r = s.getBoundingClientRect(), p = reduced() ? 1 : Math.min(1, Math.max(0, -r.top / (r.height - window.innerHeight)));
      setN(Math.floor(p * 6.4));
    };
    window.addEventListener("scroll", go, { passive: true }); window.addEventListener("resize", go); go();
    return () => { window.removeEventListener("scroll", go); window.removeEventListener("resize", go); };
  }, []);
  const span = (i: number, t: string) => <span data-i={i} className={i < n ? "on" : ""}>{t}</span>;
  const line = (i: number, t: string) => <p data-i={i} className={`${i < n ? "on" : ""} ${i < n && n < 6 ? "now" : ""}`}>{t}</p>;
  return (
    <section className="turn" id="cv" ref={sec}>
      <div className="stick">
        <h2>אתם מספרים מבולגן.<br />יוצא כתוב.</h2>
        <div className="pair">
          <p className="mess">{span(0, "עבדתי שלוש שנים בבית קפה")} במשמרות, {span(1, "הייתי על הקופה")} וגם {span(2, "כל היום לקוחות כועסים")}. לפני זה {span(3, "שנה בחנות בגדים")}, ואני יודעת {span(4, "קצת אקסל")}</p>
          <div className="page" aria-label="קורות החיים שיוצאים">
            <b>מאיה כהן</b><i>נציגת שירות לקוחות</i>
            <h4>ניסיון</h4>
            {line(0, "עובדת שירות, בית קפה. 3 שנים במשמרות")}
            {line(1, "אחריות על הקופה")}
            {line(2, "טיפול בתלונות של לקוחות")}
            {line(3, "נציגת שירות ומכירה, חנות בגדים. שנה")}
            <h4>כישורים</h4>
            {line(4, "אקסל ברמה בסיסית")}
          </div>
        </div>
      </div>
    </section>
  );
}

function Looks() {
  const [i, setI] = useState(0);
  const big = useRef<HTMLImageElement>(null);
  const pick = (k: number) => {
    setI(k);
    big.current?.animate?.([{ transform: "translateY(5%)" }, { transform: "none" }], { duration: reduced() ? 0 : 380, easing: "cubic-bezier(.2,.9,.25,1)" });
  };
  return (
    <section className="looks">
      <div className="big"><img ref={big} src={`/c/t${i}.webp`} alt={`קורות חיים של מאיה כהן בתבנית ${TEMPLATES[i]}`} width={760} height={988} /></div>
      <div className="pick">
        <h2>אותה מאיה, עשרים מראות</h2>
        <p>בוחרים תבנית וצבע. התוכן נשאר, והכול מסודר מחדש לבד.</p>
        <div className="thumbs" role="group" aria-label="תבניות">
          {TEMPLATES.map((nm, k) => (
            <button key={nm} type="button" aria-label={`תבנית ${nm}`} aria-pressed={k === i} onClick={() => pick(k)}>
              <img src={`/c/t${k}.webp`} alt="" loading="lazy" width={760} height={988} />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

function Score() {
  const [picked, setPicked] = useState<boolean[]>([false, false, false]);
  const target = 58 + FIXES.reduce((a, f, k) => a + (picked[k] ? f[1] : 0), 0);
  const [shown, setShown] = useState(58);
  const cur = useRef(58);
  useEffect(() => {
    const from = cur.current, t0 = performance.now(), D = reduced() ? 1 : 600;
    let raf = 0;
    const f = (t: number) => { const p = Math.min(1, (t - t0) / D); cur.current = Math.round(from + (target - from) * (1 - (1 - p) ** 3)); setShown(cur.current); if (p < 1) raf = requestAnimationFrame(f); };
    raf = requestAnimationFrame(f);
    return () => cancelAnimationFrame(raf);
  }, [target]);
  return (
    <section className="score">
      <div className="dial"><output>{shown}</output><span className="verdict">{target >= 80 ? "קורות חיים חזקים" : "בסיס טוב, יש מה לחזק"}</span><div className="bar"><i style={{ width: `${target}%` }} /></div></div>
      <div className="fix">
        <h2>שלושה תיקונים, ותראו מה קורה</h2>
        <p>לפני ששולחים, האתר בודק את קורות החיים ואומר בדיוק מה לתקן.</p>
        <div className="fixes" role="group" aria-label="תיקונים">
          {FIXES.map(([t], k) => (
            <button key={t} type="button" aria-pressed={picked[k]} onClick={() => setPicked((p) => p.map((v, q) => (q === k ? !v : v)))}>{t}</button>
          ))}
        </div>
        <p className="note">ציון לדוגמה</p>
      </div>
    </section>
  );
}

function Talk({ onChoose }: { onChoose: (m: AppMode) => void }) {
  const [a, setA] = useState(0);
  return (
    <section className="talk" id="interview">
      <img src="/c/shira.webp" alt="" {...characterSize("shira")} loading="lazy" />
      <div>
        <h2>״אז ספרי לי על עצמך״</h2>
        <p>מה הייתם עונים?</p>
        <div className="answers" role="group" aria-label="תשובות אפשריות">
          {ANSWERS.map(([t], k) => <button key={k} type="button" aria-pressed={a === k} onClick={() => setA(k)}>{t}</button>)}
        </div>
        <p className="reply" aria-live="polite">{ANSWERS[a][1]}</p>
        <p>אצל יועץ ה-AI מתרגלים גם ראיון מדומה, ומקבלים תגובה לתשובות שלכם. לפני שזה אמיתי.</p>
        <button type="button" className="btn dark" style={{ marginTop: 24 }} onClick={() => onChoose("advisor")}>לתרגול ראיון</button>
      </div>
    </section>
  );
}

function Track() {
  const [st, setSt] = useState([2, 1, 1, 0]);
  const names = ["נציגת שירות", "מזכירה רפואית", "מתאמת פגישות", "רכז גיוס"];
  const sent = st.filter((x) => x >= 1).length, iv = st.filter((x) => x === 2).length;
  return (
    <section className="track">
      <h2>לאן שלחתי? מה ענו? מתי הראיון?</h2>
      <p>כל ההגשות במקום אחד. שנו סטטוס ותראו.</p>
      <p className="sum" aria-live="polite">{`${sent} הוגשו, ${iv === 1 ? "ראיון אחד" : `${iv} ראיונות`}`}</p>
      <ul className="apps">
        {names.map((n, i) => (
          <li key={n}>
            <div><b>{n}</b><span>{STATUS_TEXT[st[i]]}</span></div>
            <div className="seg" role="group" aria-label={n}>
              {STATUS.map((s, k) => <button key={s} type="button" aria-pressed={st[i] === k} onClick={() => setSt((x) => x.map((v, q) => (q === i ? k : v)))}>{s}</button>)}
            </div>
          </li>
        ))}
      </ul>
      <p style={{ marginTop: 24 }}><Link href="/tracker" className="btn dark">למעקב ההגשות</Link></p>
    </section>
  );
}

function Price() {
  return (
    <section className="price" id="price">
      <div>
        <h2>מתחילים בלי לשלם</h2>
        <p>בחינם: אבחון מלא, בחירת כיוון, ועשר הודעות ביום ליועץ ה-AI. רוצים הכול בלי הגבלה? בוחרים לכמה זמן.</p>
        <Link href="/pricing" className="btn dark">מה כלול בכל מסלול</Link>
      </div>
      <table>
        <caption className="vh">מחירי המנויים</caption>
        <tbody>
          <tr><th scope="row">שבוע</th><td>25 ₪</td></tr>
          <tr><th scope="row">חודש</th><td>49 ₪</td></tr>
          <tr><th scope="row">שלושה חודשים</th><td>99 ₪</td></tr>
          <tr><th scope="row">שנה</th><td>249 ₪</td></tr>
        </tbody>
      </table>
    </section>
  );
}

function End({ onChoose }: { onChoose: (m: AppMode) => void }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.classList.add("go"); o.disconnect(); } }, { threshold: 0.35 });
    o.observe(el); return () => o.disconnect();
  }, []);
  return (
    <section className="end" ref={ref}>
      <h2>העבודה הבאה שלכם במרחק צעד אחד</h2>
      <button type="button" className="btn" onClick={() => onChoose("advisor")}>להתחיל בחינם</button>
      <div className="crowd" aria-hidden="true">
        {["dani", "roni", "lior", "maya", "savta", "idan", "michal", "yon"].map((n) => <img key={n} src={`/c/${n}.webp`} alt="" {...characterSize(n)} loading="lazy" />)}
      </div>
    </section>
  );
}

export default function ConceptHome({ onChoose, howItWorks }: { onChoose: (mode: AppMode) => void; howItWorks?: React.ReactNode }) {
  return (
    <div className="whc">
      <Hero onChoose={onChoose} />
      <TwoPaths onChoose={onChoose} />
      <Journey />
      <div id="how">{howItWorks}</div>
      <CvHead />
      <Turn />
      <Looks />
      <Score />
      <AdvisorHead onChoose={onChoose} />
      <Talk onChoose={onChoose} />
      <ScoutSection onChoose={onChoose} />
      <Track />
      <LibraryBand />
      <Price />
      <End onChoose={onChoose} />
    </div>
  );
}
