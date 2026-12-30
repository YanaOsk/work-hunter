import type { JobResult } from "./types";

/**
 * מה אפשר לספר על משרות נעולות בלי לחשוף אף אחת: רק מספרים, בלי שם, חברה או קישור.
 * מוצג רק מה שנכון ומועיל. אפס לא מוצג.
 */
export interface GateFacts { best: number; remote: number; near: number; area: string | null }

export function gateFacts(jobs: Pick<JobResult, "matchScore" | "isRemote" | "location">[], area?: string | null): GateFacts {
  const place = (area ?? "").split(/[,/]/)[0].trim();
  return {
    best: jobs.reduce((m, j) => Math.max(m, j.matchScore || 0), 0),
    remote: jobs.filter((j) => j.isRemote).length,
    near: place.length >= 2 ? jobs.filter((j) => (j.location ?? "").includes(place)).length : 0,
    area: place || null,
  };
}

export function gateLines(f: GateFacts, he: boolean): string[] {
  const out: string[] = [];
  if (f.best >= 60) out.push(he ? `ההתאמה הכי גבוהה: ${f.best}%` : `Best match: ${f.best}%`);
  if (f.near > 0) out.push(he ? `${f.near === 1 ? "משרה אחת" : `${f.near} משרות`} ב${f.area}` : `${f.near} in ${f.area}`);
  if (f.remote > 0) out.push(he ? `${f.remote === 1 ? "משרה אחת" : `${f.remote} משרות`} מהבית` : `${f.remote} remote`);
  return out;
}
