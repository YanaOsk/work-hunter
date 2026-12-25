import { randomBytes } from "crypto";
import { sql } from "./db";
import { LIBRARY_PRODUCT } from "./plans";
import catalog from "./libraryCatalog.json";

/**
 * ספריית המדריכים — רכישת אורח בלי חשבון.
 * בזמן יצירת ההזמנה נשמרים פרטי הקונה (טלפון, הסכמה לתנאים) וטוקן גישה.
 * הטוקן נפתח רק כשההזמנה שולמה (payment_orders.status = 'paid').
 */

export type LibraryGuide = (typeof catalog.guides)[number];
export const LIBRARY_CATALOG = catalog;

export interface LibraryBuyer {
  orderId: string;
  token: string;
  email: string;
  name: string;
  phone: string;
}

async function ensureTable() {
  const db = sql();
  await db`
    CREATE TABLE IF NOT EXISTS library_buyers (
      order_id        TEXT PRIMARY KEY,
      token           TEXT NOT NULL UNIQUE,
      email           TEXT NOT NULL,
      name            TEXT NOT NULL DEFAULT '',
      phone           TEXT NOT NULL DEFAULT '',
      terms_accepted  TIMESTAMPTZ NOT NULL,
      marketing_ok    BOOLEAN NOT NULL DEFAULT false,
      created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `;
  return db;
}

export function newAccessToken(): string {
  return randomBytes(18).toString("base64url");
}

export function isAccessToken(t: string): boolean {
  return /^[A-Za-z0-9_-]{24}$/.test(t);
}

export async function saveLibraryBuyer(b: Omit<LibraryBuyer, "token"> & { marketingOk: boolean }): Promise<LibraryBuyer> {
  const db = await ensureTable();
  const token = newAccessToken();
  await db`
    INSERT INTO library_buyers (order_id, token, email, name, phone, terms_accepted, marketing_ok)
    VALUES (${b.orderId}, ${token}, ${b.email.toLowerCase()}, ${b.name}, ${b.phone}, now(), ${b.marketingOk})
  `;
  return { orderId: b.orderId, token, email: b.email.toLowerCase(), name: b.name, phone: b.phone };
}

export async function getBuyerByOrder(orderId: string): Promise<LibraryBuyer | null> {
  const db = await ensureTable();
  const rows = await db`SELECT order_id, token, email, name, phone FROM library_buyers WHERE order_id = ${orderId}`;
  if (rows.length === 0) return null;
  const r = rows[0];
  return { orderId: r.order_id, token: r.token, email: r.email, name: r.name, phone: r.phone };
}

/** מחזיר את הקונה רק אם ההזמנה שלו שולמה. */
export async function getPaidBuyerByToken(token: string): Promise<LibraryBuyer | null> {
  if (!isAccessToken(token)) return null;
  const db = await ensureTable();
  const rows = await db`
    SELECT b.order_id, b.token, b.email, b.name, b.phone
    FROM library_buyers b JOIN payment_orders o ON o.order_id = b.order_id
    WHERE b.token = ${token} AND o.status = 'paid' AND o.plan = ${LIBRARY_PRODUCT.id}
  `;
  if (rows.length === 0) return null;
  const r = rows[0];
  return { orderId: r.order_id, token: r.token, email: r.email, name: r.name, phone: r.phone };
}

export function appUrl(): string {
  return (process.env.NEXT_PUBLIC_APP_URL || process.env.NEXTAUTH_URL || "https://workhunter.co.il").replace(/\/$/, "");
}

export function accessUrl(token: string): string {
  return `${appUrl()}/library/access/${token}`;
}

/** כתובת הקבצים (שרת נפרד, נתיב סודי). נקראת רק בצד השרת. */
export function libraryFileUrl(kind: "pdf" | "slides" | "video", id: string): string | null {
  // trim() מסיר גם תו BOM נסתר שנכנס כשהערך נשמר מ-PowerShell (הפך את הקישורים ליחסיים → 404)
  const base = process.env.LIBRARY_FILES_BASE?.trim().replace(/\/$/, "");
  if (!base || !/^[A-Z]\d{2}$/.test(id)) return null;
  return `${base}/${kind}/${id}.${kind === "video" ? "mp4" : "pdf"}`;
}

export function validateGuestDetails(input: { name?: unknown; email?: unknown; phone?: unknown; terms?: unknown }):
  { ok: true; name: string; email: string; phone: string } | { ok: false; error: string } {
  const name = typeof input.name === "string" ? input.name.trim() : "";
  const email = typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  const phone = typeof input.phone === "string" ? input.phone.replace(/[\s-]/g, "") : "";
  if (name.length < 2 || name.length > 80) return { ok: false, error: "נא למלא שם מלא" };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 120) return { ok: false, error: "כתובת המייל לא תקינה" };
  if (!/^(\+972|0)5\d{8}$/.test(phone)) return { ok: false, error: "מספר הטלפון לא תקין (נייד ישראלי)" };
  if (input.terms !== true) return { ok: false, error: "צריך לאשר את תנאי השימוש" };
  return { ok: true, name, email, phone };
}
