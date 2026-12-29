"use client";

import ConceptRobot from "./ConceptRobot";
import { characterSize } from "./characters";

/** פס פתיחה לעמודים הפנימיים, בסגנון דף הבית (סגול עם קרניים / צהוב / לבנדר). */
export default function ConceptBand({ kicker, title, lead, art = "robot", tone = "violet", children }: {
  kicker?: React.ReactNode;
  title: React.ReactNode;
  lead?: React.ReactNode;
  /** "robot", או שם של דמות מ-/public/c (למשל "maya"), או "none" */
  art?: string;
  tone?: "violet" | "sun" | "mist";
  children?: React.ReactNode;
}) {
  return (
    <div className="whp">
      <section className={`whp-band ${tone}`}>
        <div className="inner" style={art === "none" ? { gridTemplateColumns: "minmax(0,1fr)" } : undefined}>
          <div>
            {kicker && <p className="whp-k">{kicker}</p>}
            <h1>{title}</h1>
            {lead && <p className="lead">{lead}</p>}
            {children && <div className="flex flex-wrap gap-3 mt-5">{children}</div>}
          </div>
          {art !== "none" && (
            <div className="art">
              {art === "robot" ? <ConceptRobot className="bot" /> : <img src={`/c/${art}.webp`} alt="" {...characterSize(art)} />}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
