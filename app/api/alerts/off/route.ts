import { NextRequest, NextResponse } from "next/server";
import { stopAlertByToken } from "@/lib/retention";

const page = (title: string, body: string) => new NextResponse(
  `<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title}</title></head>
<body style="margin:0;background:#F6F3FF;color:#1D1438;font-family:Arial,sans-serif"><div style="max-width:420px;margin:15vh auto;padding:0 20px;text-align:center"><h1 style="font-size:26px">${title}</h1>${body}</div></body></html>`,
  { headers: { "Content-Type": "text/html; charset=utf-8" } },
);
const valid = (t: string | null): t is string => !!t && /^[A-Za-z0-9_-]{24}$/.test(t);

/** הקישור מהמייל. ההפסקה עצמה בלחיצה, כי תוכנות מייל פותחות קישורים לבד. */
export async function GET(req: NextRequest) {
  const t = req.nextUrl.searchParams.get("t");
  if (!valid(t)) return page("הקישור לא תקין", "<p>אפשר לכתוב לנו ונפסיק את המיילים.</p>");
  return page("להפסיק לקבל משרות במייל?", `<form method="post" action="/api/alerts/off?t=${t}"><button style="background:#7B52E8;color:#fff;border:0;border-radius:12px;padding:14px 28px;font-size:17px;font-weight:bold;cursor:pointer">כן, להפסיק</button></form>`);
}

export async function POST(req: NextRequest) {
  const t = req.nextUrl.searchParams.get("t");
  const ok = valid(t) && (await stopAlertByToken(t).catch(() => false));
  return ok ? page("הפסקנו", "<p>לא יישלחו עוד משרות במייל. אפשר להפעיל שוב ממסך המשרות.</p>") : page("לא הצלחנו להפסיק", "<p>נסו שוב בעוד רגע.</p>");
}
