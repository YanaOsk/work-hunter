"use client";

import { useRouter } from "next/navigation";
import type { AdvisorState } from "@/lib/types";
import { queueAdvisorScoutContext, queueAutoStart } from "@/lib/autoStart";

const PATH_HE: Record<string, string> = { employee: "שכיר", entrepreneur: "עצמאי או עסק", studies: "לימודים" };

/** מה הסקאוט מקבל מהייעוץ. בלי תפקידים שהמשתמש סימן שהוא לא אוהב. */
export function scoutContext(s: AdvisorState): string {
  const no = new Set(s.dislikedRoles ?? []);
  const roles = [...(s.likedRoles ?? []), ...(s.diagnosis?.topRoles ?? [])].filter((r, i, a) => !no.has(r) && a.indexOf(r) === i).slice(0, 5);
  return [
    roles.length && `תפקידים שמתאימים לי: ${roles.join(", ")}`,
    s.chosenPath && `מסלול: ${PATH_HE[s.chosenPath] ?? s.chosenPath}`,
    s.diagnosis?.strengths?.length && `חוזקות: ${s.diagnosis.strengths.slice(0, 3).join(", ")}`,
    s.userProfile?.parsedData?.location && `אזור: ${s.userProfile.parsedData.location}`,
    s.userProfile?.parsedData?.yearsExperience != null && `שנות ניסיון: ${s.userProfile.parsedData.yearsExperience}`,
  ].filter(Boolean).join("\n");
}

/** הצעד הבא אחרי הייעוץ: הסקאוט מחפש לפי הכיוון שנבחר. מופיע גם למי שעוד לא קנה מנוי (30.12.2026). */
export default function ScoutNext({ state, lang }: { state: AdvisorState; lang: string }) {
  const router = useRouter();
  const he = lang === "he";
  const role = (state.likedRoles ?? [])[0] ?? state.diagnosis?.topRoles?.find((r) => !(state.dislikedRoles ?? []).includes(r));
  if (!role) return null;
  const go = () => {
    queueAdvisorScoutContext(scoutContext(state));
    queueAutoStart("jobs");
    router.push("/");
  };
  return (
    <section data-no-pdf className="mb-8 bg-white/5 border border-purple-500/30 rounded-3xl px-5 py-7 sm:px-8 text-center">
      <h2 className="text-white text-2xl font-bold leading-tight">{he ? "יש כיוון. עכשיו נמצא לכם משרות" : "You have a direction. Now let's find jobs"}</h2>
      <p className="text-white/70 text-base mt-2">
        {he ? `הסקאוט יחפש לפי מה שגיליתם בייעוץ, למשל ${role}.` : `Scout will search using your results, for example ${role}.`}
      </p>
      <button type="button" onClick={go} className="mt-5 w-full max-w-sm min-h-12 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-semibold text-base transition">
        {he ? "למצוא לי משרות" : "Find me jobs"}
      </button>
    </section>
  );
}
