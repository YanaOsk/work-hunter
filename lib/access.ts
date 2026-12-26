/**
 * משתמשים שמקבלים את כל האתר בחינם, בלי מנוי ובלי הגבלות (יאנה, 27.12.2026).
 * אפשר להוסיף כתובות דרך משתנה הסביבה FREE_ACCESS_EMAILS (מופרד בפסיקים).
 */
const BUILT_IN = ["yanaoskin35@gmail.com"];

export function freeAccessEmails(): string[] {
  const extra = (process.env.FREE_ACCESS_EMAILS ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
  return [...new Set([...BUILT_IN, ...extra])];
}

export function hasFreeAccess(email?: string | null): boolean {
  return !!email && freeAccessEmails().includes(email.trim().toLowerCase());
}
