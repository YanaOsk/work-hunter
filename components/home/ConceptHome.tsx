"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AppMode } from "@/lib/types";
import catalog from "@/lib/libraryCatalog.json";
import "@/app/concept-home.css";

/** דף הבית בעיצוב החדש (סגול, דמויות, Rubik) — לפי work-hunter-reel/concept, מחובר לכלים האמיתיים. */

const TERMS = { near: "קרוב לבית", four: "עד 16:00", home: "מהבית", sat: "בלי שבת", flex: "שעות גמישות" } as const;
type Term = keyof typeof TERMS;
const JOBS: [string, Term[]][] = [
  ["נציגת שירות", ["near", "four", "sat"]], ["מנהלת משרד", ["near", "four", "flex"]], ["רכז גיוס", ["home", "flex", "sat"]],
  ["מתאמת פגישות", ["home", "four", "sat"]], ["פקיד קבלה", ["near", "sat"]], ["עורכת תוכן", ["home", "flex"]],
  ["אחראי משמרת", ["near"]], ["בק אופיס", ["home", "four", "flex", "sat"]], ["מוכרת בחנות", ["near", "flex"]],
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

function Hero({ onChoose }: { onChoose: (m: AppMode) => void }) {
  const [on, setOn] = useState<Set<Term>>(() => new Set<Term>(["near", "four"]));
  const pup = useRef<SVGGElement>(null);
  const scout = useRef<HTMLDivElement>(null);
  const N = on.size;
  const sorted = useMemo(() => JOBS.map(([n, t], i) => ({ n, t, i, m: t.filter((x) => on.has(x)).length })).sort((a, b) => b.m - a.m || a.i - b.i), [on]);
  const full = N ? sorted.filter((r) => r.m === N).length : JOBS.length;
  const count = !N ? "מה חשוב לכם? סמנו." : full === 0 ? "אין התאמה מלאה. אלה הכי קרובות." : full === 1 ? "משרה אחת עונה על הכול" : `${full} משרות עונות על הכול`;

  useEffect(() => {
    if (!pup.current) return;
    pup.current.style.transform = "translate(0,12px)";
    const t = setTimeout(() => { if (pup.current) pup.current.style.transform = ""; }, 900);
    return () => clearTimeout(t);
  }, [on]);

  useEffect(() => {
    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch" || window.scrollY > window.innerHeight || !scout.current || !pup.current) return;
      const r = scout.current.getBoundingClientRect(), x = e.clientX - r.x - r.width / 2, y = e.clientY - r.y - r.height / 2, d = Math.hypot(x, y) || 1, k = Math.min(1, d / 200);
      pup.current.style.transform = `translate(${(x / d) * 15 * k}px,${(y / d) * 20 * k}px)`;
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, []);

  const toggle = (k: Term) => setOn((s) => { const n = new Set(s); if (n.has(k)) n.delete(k); else n.add(k); return n; });

  return (
    <section className="hero" id="top">
      <div className="say">
        <h1>עבודה שמתאימה לחיים שלכם</h1>
        <p>מסמנים מה חשוב לכם, והסקאוט, הרובוט שלנו, מסדר את המשרות.</p>
        <div className="terms" role="group" aria-label="מה חשוב לכם">
          {(Object.keys(TERMS) as Term[]).map((k) => (
            <button key={k} type="button" aria-pressed={on.has(k)} onClick={() => toggle(k)}>{TERMS[k]}</button>
          ))}
        </div>
        <button type="button" className="btn" onClick={() => onChoose("jobs")}>להתחיל בחינם</button>
      </div>
      <div className="field">
        <div className="scout" ref={scout} aria-hidden="true">
          <svg viewBox="-330 -350 660 520" strokeLinecap="round" strokeLinejoin="round">
            <g stroke="#1D1438" strokeWidth="17">
              <path d="M0,-212V-262" fill="none" /><circle cx="0" cy="-292" r="40" fill="#F5CF47" />
              <rect x="-300" y="-70" width="84" height="152" rx="36" fill="#F5CF47" /><rect x="216" y="-70" width="84" height="152" rx="36" fill="#F5CF47" />
              <rect x="-258" y="-212" width="516" height="424" rx="142" fill="#fff" />
            </g>
            <rect x="-196" y="-150" width="392" height="300" rx="104" fill="#26305E" />
            <ellipse cx="-86" cy="-30" rx="42" ry="52" fill="#fff" /><ellipse cx="86" cy="-30" rx="42" ry="52" fill="#fff" />
            <g className="pup" ref={pup} fill="#1D1438"><circle cx="-86" cy="-30" r="24" /><circle cx="86" cy="-30" r="24" /></g>
            <path d="M-52,62Q0,112 52,62" fill="none" stroke="#F5CF47" strokeWidth="22" />
          </svg>
        </div>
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

function Doors({ onChoose }: { onChoose: (m: AppMode) => void }) {
  const [open, setOpen] = useState(0);
  const door = (i: number, cls: string, title: string, img: string, body: React.ReactNode) => (
    <article className={`door ${cls} ${open === i ? "open" : ""}`} onClick={(e) => { if (!(e.target as Element).closest("a,.go-btn")) setOpen(i); }}>
      <h3><button type="button" aria-expanded={open === i} aria-controls={`p${i}`}>{title}</button></h3>
      <div className="pane" id={`p${i}`}><div>{body}</div><img src={`/c/${img}.webp`} alt="" width={400} height={640} loading="lazy" /></div>
    </article>
  );
  const goLink = (label: string, on: () => void) => <a href="#" className="go-btn" onClick={(e) => { e.preventDefault(); on(); }}>{label}</a>;
  return (
    <section className="where" id="where">
      <h2>איפה אתם עכשיו?</h2>
      <div className="doors" data-on={open}>
        {door(0, "d1", "לא יודעים מה הלאה", "noa", (<>
          <p>יועץ הקריירה שלנו הוא יועץ AI, לא בן אדם. הוא שואל, מקשיב, ומראה לכם כיוונים שמתאימים לכם. בסוף יש תוכנית: מה עושים, צעד אחרי צעד.</p>
          <blockquote>״מתי לא שמתם לב שהזמן עובר?״</blockquote>
          {goLink("לשיחה עם יועץ ה-AI", () => onChoose("advisor"))}
        </>))}
        {door(1, "d2", "יודעים, ורק צריך למצוא", "omer", (<>
          <p>הסקאוט, הרובוט שלנו, מחפש באתרי הדרושים לפי התנאים שלכם, ומסביר על כל משרה למה כן ולמה פחות.</p>
          <dl><div><dt>למה כן</dt><dd>רבע שעה מהבית, מסיימים בארבע.</dd></div><div><dt>למה פחות</dt><dd>מבקשים אנגלית טובה.</dd></div></dl>
          {goLink("לחיפוש עם הסקאוט", () => onChoose("jobs"))}
        </>))}
        {door(2, "d3", "כבר מצאתם משרה", "tamar", (<>
          <p>שמים קישור למשרה, מספרים קצת על עצמכם, ומקבלים קורות חיים שכתובים בדיוק בשבילה.</p>
          <p className="link"><span dir="ltr">alljobs.co.il/…</span></p>
          <Link href="/cv-builder" className="go-btn">לקורות חיים לפי משרה</Link>
        </>))}
      </div>
    </section>
  );
}

function LibraryBand() {
  const T = catalog.totals;
  return (
    <section className="lib" aria-labelledby="lib-h">
      <div>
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
    <>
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
    <div className="turn-after"><Link href="/cv-builder" className="btn">לבניית קורות חיים</Link></div>
    </>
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
          {TEMPLATES.map((n, k) => (
            <button key={n} type="button" aria-label={`תבנית ${n}`} aria-pressed={k === i} onClick={() => pick(k)}>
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
      <img src="/c/shira.webp" alt="" width={400} height={640} loading="lazy" />
      <div>
        <h2>״אז ספרי לי על עצמך״</h2>
        <p>מה הייתם עונים?</p>
        <div className="answers" role="group" aria-label="תשובות אפשריות">
          {ANSWERS.map(([t], k) => <button key={k} type="button" aria-pressed={a === k} onClick={() => setA(k)}>{t}</button>)}
        </div>
        <p className="reply" aria-live="polite">{ANSWERS[a][1]}</p>
        <p>אצל יועץ ה-AI מתרגלים ראיון מדומה, ומקבלים תגובה לתשובות שלכם. לפני שזה אמיתי.</p>
        <button type="button" className="btn dark" style={{ marginTop: 24 }} onClick={() => onChoose("advisor")}>לתרגול ראיון</button>
      </div>
    </section>
  );
}

function Track() {
  const [st, setSt] = useState([2, 1, 1, 0]);
  const names = ["נציגת שירות", "מנהלת משרד", "מתאמת פגישות", "רכז גיוס"];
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
      <h2>הצעד הראשון הוא הכי קטן</h2>
      <button type="button" className="btn" onClick={() => onChoose("advisor")}>להתחיל בחינם</button>
      <div className="crowd" aria-hidden="true">
        {["dani", "roni", "lior", "maya", "savta", "idan", "michal", "yon"].map((n) => <img key={n} src={`/c/${n}.webp`} alt="" loading="lazy" />)}
      </div>
    </section>
  );
}

export default function ConceptHome({ onChoose, afterDoors }: { onChoose: (mode: AppMode) => void; afterDoors?: React.ReactNode }) {
  return (
    <div className="whc">
      <Hero onChoose={onChoose} />
      <Doors onChoose={onChoose} />
      {afterDoors}
      <LibraryBand />
      <Turn />
      <Looks />
      <Score />
      <Talk onChoose={onChoose} />
      <Track />
      <Price />
      <End onChoose={onChoose} />
    </div>
  );
}
