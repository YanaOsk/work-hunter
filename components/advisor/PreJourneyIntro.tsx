"use client";

import { useLanguage } from "../LanguageProvider";
import { t } from "@/lib/i18n";

interface Props {
  onStart: () => void;
  onExit: () => void;
}

/** פתיחת היועץ בסגנון העיצוב החדש: פס צהוב עם דמות, ושלבי המסע ככרטיסים. */
export default function PreJourneyIntro({ onStart, onExit }: Props) {
  const { lang } = useLanguage();
  const tx = t[lang];
  const he = lang === "he";

  const stages = [
    { title: tx.preIntroStage1, desc: tx.preIntroStage1Desc },
    { title: tx.preIntroStage2, desc: tx.preIntroStage2Desc },
    { title: tx.preIntroStage3, desc: tx.preIntroStage3Desc },
    { title: tx.preIntroStage4, desc: tx.preIntroStage4Desc },
    { title: tx.preIntroStage5, desc: tx.preIntroStage5Desc },
  ];

  return (
    <div className="whp min-h-screen" style={{ background: "#F7F5FD" }}>
      <section className="whp-band sun">
        <div className="inner">
          <div>
            <button onClick={onExit} className="whp-back">→ {tx.newSearch}</button>
            <p className="whp-k"><span className="num">2</span>{he ? "ייעוץ תעסוקתי AI" : "AI career advisor"}</p>
            <h1>{he ? "תמצאו את עצמכם. אף פעם לא מאוחר מדי" : tx.preIntroTitle}</h1>
            <p className="lead">
              {he
                ? "יועץ ה-AI שלנו (לא בן אדם, זמין בכל שעה) שואל, מקשיב, ומוביל אתכם צעד אחרי צעד לכיוון שמתאים לכם באמת. חמישה שלבים, וכל אחד בנוי על הקודם."
                : tx.preIntroLead}
            </p>
          </div>
          <div className="art"><img src="/c/noa.webp" alt="" width={400} height={640} /></div>
        </div>
      </section>

      <div className="whp-wrap whp-lift pb-14">
        <div className="whp-card max-w-3xl mx-auto space-y-6" style={{ background: "#FBFAFF" }}>
          <h2 style={{ fontSize: "clamp(1.5rem,2.6vw,2.1rem)" }}>{he ? "המסע שלכם" : tx.preIntroTitle}</h2>
          <ol className="whp-steps">
            {stages.map((s, i) => (
              <li key={i}>
                <span className="n">{i + 1}</span>
                <div><b>{s.title}</b><p>{s.desc}</p></div>
              </li>
            ))}
          </ol>
          <p className="whp-tip">✨ {tx.preIntroAfter}</p>
          <button onClick={onStart} className="whp-btn dark block">{he ? "בואו נתחיל ←" : tx.preIntroStart}</button>
        </div>
      </div>
    </div>
  );
}
