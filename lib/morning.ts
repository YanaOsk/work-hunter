/**
 * Morning (Green Invoice) — טופס תשלום ואימות קבלה.
 * אותו חשבון Morning של GEMMA (MORNING_ID / MORNING_SECRET / MORNING_PLUGIN_ID).
 * מזהי הזמנה של Work Hunter מתחילים ב-WH- כדי שלא יתבלבלו עם הזמנות GEM- של GEMMA.
 */

const BASE = "https://api.greeninvoice.co.il/api/v1";

let cachedToken: string | null = null;
let cachedUntil = 0;

async function getToken(): Promise<string> {
  if (cachedToken && Date.now() < cachedUntil) return cachedToken;
  const res = await fetch("https://api.morning.co/idp/v1/oauth/token", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      grant_type: "client_credentials",
      client_id: process.env.MORNING_ID,
      client_secret: process.env.MORNING_SECRET,
    }),
  });
  const text = await res.text().catch(() => "");
  let data: { accessToken?: string; token?: string } | null = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = null; }
  const token = data?.accessToken || data?.token;
  if (!res.ok || !token) throw new Error(`Morning auth failed (HTTP ${res.status})`);
  cachedToken = token;
  cachedUntil = Date.now() + 50 * 60 * 1000;
  return token;
}

async function morningPost(path: string, body: unknown) {
  const token = await getToken();
  const res = await fetch(`${BASE}${path}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const data: any = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

export function morningConfigured(): boolean {
  return !!(process.env.MORNING_ID && process.env.MORNING_SECRET);
}

export async function createPaymentForm(opts: {
  orderId: string;
  description: string;
  amount: number;
  client: { name: string; email: string };
  successUrl: string;
  failureUrl: string;
  notifyUrl: string;
}): Promise<string> {
  const body = {
    description: opts.description,
    type: 400, // קבלה (עוסק פטור), מופקת אוטומטית עם התשלום
    lang: "he",
    currency: "ILS",
    vatType: 0,
    amount: opts.amount,
    maxPayments: 1,
    ...(process.env.MORNING_PLUGIN_ID ? { pluginId: process.env.MORNING_PLUGIN_ID } : {}),
    client: {
      name: opts.client.name || opts.client.email,
      emails: [opts.client.email],
      country: "IL",
      add: true,
    },
    income: [
      { description: opts.description, quantity: 1, price: opts.amount, currency: "ILS", vatType: 0 },
    ],
    remarks: `הזמנה ${opts.orderId}`,
    successUrl: opts.successUrl,
    failureUrl: opts.failureUrl,
    notifyUrl: opts.notifyUrl,
    custom: opts.orderId,
  };
  const { ok, data } = await morningPost("/payments/form", body);
  if (!ok || !data?.url) {
    throw new Error(data?.errorMessage || JSON.stringify(data).slice(0, 300));
  }
  return data.url as string;
}

function orderIdsIn(text: unknown): string[] {
  return String(text || "").match(/WH-[A-Z0-9]+/g) || [];
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function docMatchesOrder(doc: any, orderId: string): boolean {
  if (!doc || !orderId) return false;
  if (doc.custom != null && String(doc.custom) === orderId) return true;
  const descIds = orderIdsIn(doc.description);
  if (descIds.length === 1 && descIds[0] === orderId) return true;
  const rem = String(doc.remarks || "").match(/^\S+\s+(WH-[A-Z0-9]+)(\s|$)/);
  return !!(rem && rem[1] === orderId);
}

/**
 * אימות תשלום אמיתי: קבלה (400) מהימים האחרונים עם מזהה ההזמנה המדויק,
 * לא מבוטלת, ובסכום המדויק שחושב בשרת. בלי קבלה כזו המנוי לא נפתח.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function findReceiptForOrder(orderId: string, expectedTotal: number): Promise<any | null> {
  const today = new Date();
  const fmt = (d: Date) => d.toISOString().slice(0, 10);
  const { ok, data } = await morningPost("/documents/search", {
    type: [400],
    fromDate: fmt(new Date(today.getTime() - 3 * 24 * 3600 * 1000)),
    toDate: fmt(new Date(today.getTime() + 24 * 3600 * 1000)),
    pageSize: 50,
    page: 1,
    sort: "documentDate",
    desc: true,
  });
  if (!ok || !Array.isArray(data?.items)) return null;
  return (
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    data.items.find((doc: any) => {
      if (!docMatchesOrder(doc, orderId)) return false;
      if (doc.status === 3 || doc.status === 4) return false;
      if (doc.currency && doc.currency !== "ILS") return false;
      return Number(doc.amount) === Number(expectedTotal);
    }) || null
  );
}
