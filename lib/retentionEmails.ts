/** נוסחי המיילים למנויים: משרות חדשות כל שבוע, ותזכורת לפני סוף המנוי. נוסח בלבד, בלי שליחה. */
export interface DigestJob { title: string; company: string; location: string; matchScore: number; url: string; reason?: string }

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const first = (name: string) => esc((name || "").trim().split(/\s+/)[0] ?? "");
const safeUrl = (u: string) => (/^https?:\/\//i.test(u) ? esc(u) : "#");

const shell = (title: string, body: string, foot: string) => `<!DOCTYPE html>
<html dir="rtl" lang="he"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;background:#F6F3FF;font-family:Arial,sans-serif;color:#1D1438;direction:rtl">
<div style="max-width:560px;margin:0 auto;padding:24px 14px">
  <div style="background:#7B52E8;color:#ffffff;border-radius:18px 18px 0 0;padding:22px 24px;font-size:22px;font-weight:bold;line-height:1.3">${title}</div>
  <div style="background:#ffffff;border-radius:0 0 18px 18px;padding:24px;font-size:16px;line-height:1.6">${body}</div>
  <p style="color:#6B6385;font-size:13px;line-height:1.6;text-align:center;margin:16px 0 0">${foot}</p>
</div></body></html>`;
const button = (href: string, text: string) =>
  `<a href="${href}" style="display:inline-block;background:#F5CF47;color:#1D1438;font-weight:bold;text-decoration:none;border-radius:12px;padding:12px 22px;font-size:16px">${text}</a>`;

export function digestEmail(o: { name: string; jobs: DigestJob[]; appUrl: string; offUrl: string }) {
  const n = o.jobs.length;
  const count = n === 1 ? "משרה חדשה אחת" : `${n} משרות חדשות`;
  const unknown = (s: string) => !s || s === "ראה מודעה";
  const items = o.jobs.map((j) => `
    <div style="border:1px solid #E4DCFB;border-radius:14px;padding:16px;margin:0 0 12px">
      <div style="font-weight:bold;font-size:17px">${esc(j.title)}</div>
      <div style="color:#6B6385;font-size:14px">${[j.company, j.location].filter((x) => !unknown(x)).map(esc).join(" · ")}</div>
      <div style="margin:8px 0;font-size:15px"><b style="color:#1E8E4B">${j.matchScore}% התאמה</b>${j.reason ? `. ${esc(j.reason)}` : ""}</div>
      <a href="${safeUrl(j.url)}" style="color:#5B3BC9;font-weight:bold">למשרה</a>
    </div>`).join("");
  return {
    subject: `${count} בשבילכם השבוע`,
    html: shell(
      `${count} בשבילכם`,
      `<p style="margin:0 0 16px">היי${first(o.name) ? ` ${first(o.name)}` : ""}, הסקאוט חיפש שוב לפי מה שסיפרתם לו, ומצא ${n === 1 ? "משרה אחת שעוד לא ראיתם" : "משרות שעוד לא ראיתם"}:</p>${items}
       <div style="text-align:center;margin-top:20px">${button(`${o.appUrl}/?start=jobs`, "לחיפוש חדש")}</div>`,
      `קיבלתם את המייל כי ביקשתם משרות חדשות כל שבוע.<br><a href="${o.offUrl}" style="color:#6B6385">להפסיק לקבל</a>`,
    ),
  };
}

export function expiryEmail(o: { name: string; date: string; saved: number; applied: number; cvs: number; appUrl: string }) {
  const did = [
    o.saved > 0 && (o.saved === 1 ? "שמרתם משרה אחת" : `שמרתם ${o.saved} משרות`),
    o.applied > 0 && (o.applied === 1 ? "סימנתם הגשה אחת" : `סימנתם ${o.applied} הגשות`),
    o.cvs > 0 && (o.cvs === 1 ? "בניתם קורות חיים" : `בניתם ${o.cvs} גרסאות של קורות חיים`),
  ].filter(Boolean) as string[];
  return {
    subject: `המנוי שלכם נגמר ב-${o.date}`,
    html: shell(
      `המנוי נגמר ב-${esc(o.date)}`,
      `<p style="margin:0 0 14px">היי${first(o.name) ? ` ${first(o.name)}` : ""}, המנוי לא מתחדש לבד, אז לא יהיה שום חיוב נוסף.</p>
       ${did.length ? `<p style="margin:0 0 6px;font-weight:bold">מה הספקתם עד עכשיו:</p><ul style="margin:0 0 14px;padding-inline-start:20px">${did.map((d) => `<li>${d}</li>`).join("")}</ul>` : ""}
       <p style="margin:0 0 18px">מה ששמרתם נשאר בחשבון. אם אתם עדיין מחפשים, אפשר להמשיך עם מנוי חדש. ואם כבר מצאתם עבודה, איזה כיף!</p>
       <div style="text-align:center">${button(`${o.appUrl}/pricing`, "לבחירת מנוי")}</div>`,
      "שאלות? אפשר להשיב למייל הזה.",
    ),
  };
}
