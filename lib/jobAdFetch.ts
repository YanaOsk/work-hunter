/**
 * קורא מודעת דרושים מלינק (דרושים, AllJobs, ג'ובמאסטר, לינקדאין ועוד) ומחזיר טקסט נקי.
 * מוגן: רק http/https, בלי כתובות פנימיות, עם מגבלת זמן וגודל.
 */

export function isUrlOnly(s: string): boolean {
  return /^https?:\/\/\S+$/i.test(s.trim());
}

function blockedHost(host: string): boolean {
  const h = host.toLowerCase();
  if (h === "localhost" || h.endsWith(".local") || h.endsWith(".internal")) return true;
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(h)) return true; // כתובת IP ישירה
  if (h.includes(":") || h.startsWith("[")) return true; // IPv6
  return false;
}

function decode(s: string): string {
  return s
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
}

const REQ_HEAD = /(דרישות(?: ה?תפקיד| ה?משרה)?|מה אנחנו מחפשים|דרישות חובה|requirements|qualifications)\s*[:\n]/i;

/** טקסט הדף + JobPosting מובנה. ב-JSON-LD לפעמים חסרות הדרישות (למשל ב"דרושים"), אז משלימים אותן מהטקסט. */
export function htmlToText(html: string): string {
  const structured = structuredJob(html);
  const plain = plainText(html);
  if (!structured) return plain;
  const i = plain.search(REQ_HEAD);
  if (i >= 0 && !REQ_HEAD.test(structured)) {
    let req = plain.slice(i, i + 2000);
    const end = req.search(/\n(קטגוריה|משרות דומות|רוצה לקבל עדכונים|similar jobs)/i);
    if (end > 0) req = req.slice(0, end);
    return `${structured}\n${req}`.trim();
  }
  return structured;
}

function plainText(html: string): string {
  const text = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<(nav|footer|header)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<br\s*\/?>|<\/(p|li|div|h\d|section)>/gi, "\n")
    .replace(/<[^>]+>/g, " ");
  return decode(text).replace(/[ \t‌]+/g, " ").replace(/ *\n */g, "\n").replace(/\n+/g, "\n").trim();
}

function structuredJob(html: string): string {
  for (const m of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const data = JSON.parse(m[1]);
      const items = Array.isArray(data) ? data : [data, ...(data["@graph"] ?? [])];
      const job = items.find((x: { "@type"?: string }) => x && x["@type"] === "JobPosting");
      if (job?.description) {
        const body = decode(String(job.description).replace(/<br\s*\/?>|<\/(p|li|div)>/gi, "\n").replace(/<[^>]+>/g, " "));
        return `${job.title ?? ""}\n${body}`.replace(/[ \t]+/g, " ").replace(/\n\s*\n+/g, "\n").trim();
      }
    } catch { /* ממשיכים לטקסט הרגיל */ }
  }
  return "";
}

export async function fetchJobAdText(url: string): Promise<string> {
  const u = new URL(url.trim());
  if (!/^https?:$/.test(u.protocol) || blockedHost(u.hostname)) throw new Error("bad-url");
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 9000);
  try {
    const res = await fetch(u, {
      signal: ctrl.signal,
      redirect: "follow",
      headers: { "User-Agent": "Mozilla/5.0 (compatible; WorkHunterBot/1.0)", "Accept-Language": "he-IL,he;q=0.9" },
    });
    if (!res.ok) throw new Error("status-" + res.status);
    const html = (await res.text()).slice(0, 1_500_000);
    return htmlToText(html).slice(0, 6000);
  } finally {
    clearTimeout(t);
  }
}
