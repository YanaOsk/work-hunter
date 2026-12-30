import { Resolver } from "dns/promises";

/**
 * האם יש לדומיין שרת מייל. חוסם רק כשה-DNS אומר בבירור שאין (zz.zz, gmial.con).
 * תקלה או איטיות ב-DNS לא חוסמות הרשמה.
 */
export async function domainTakesMail(email: string): Promise<boolean> {
  const domain = email.split("@")[1]?.toLowerCase();
  if (!domain) return false;
  const r = new Resolver({ timeout: 2000, tries: 1 });
  const missing = (e: unknown) => ["ENOTFOUND", "ENODATA"].includes((e as { code?: string })?.code ?? "");
  try {
    const mx = await r.resolveMx(domain);
    return mx.some((m) => m.exchange && m.exchange !== ".");
  } catch (e) {
    if (!missing(e)) return true;
  }
  // בלי רשומת MX, דואר נמסר לכתובת של הדומיין עצמו אם יש כזאת
  try {
    return (await r.resolve4(domain)).length > 0;
  } catch (e) {
    return !missing(e);
  }
}
