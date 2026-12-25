import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { sql } from "@/lib/db";
import { LIBRARY_PRODUCT } from "@/lib/plans";
import { createOrder } from "@/lib/payments";
import { saveLibraryBuyer, accessUrl } from "@/lib/library";
import { sendLibraryAccessEmail } from "@/lib/email";

const ADMIN_EMAILS = (process.env.ADMIN_EMAILS ?? "yanaoskin35@gmail.com")
  .split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);

/**
 * GET /api/admin/library-test-email — למנהלת בלבד.
 * יוצר הזמנת ניסיון של ספריית המדריכים (סכום 0, מסומנת admin-test), ושולח את מייל הגישה
 * האמיתי לכתובת של המנהלת המחוברת בלבד. בודק את כל המסלול שאחרי Morning: מייל + קישור + דף גישה.
 */
function keyOk(given: string | null): boolean {
  const want = (process.env.LIBRARY_TEST_KEY ?? "").trim();
  if (!given || want.length < 20 || given.length !== want.length) return false;
  return timingSafeEqual(Buffer.from(given), Buffer.from(want));
}

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const sessionEmail = session?.user?.email?.toLowerCase();
  const isAdmin = !!sessionEmail && ADMIN_EMAILS.includes(sessionEmail);
  // עם מפתח הניסיון: נשלח תמיד רק לכתובת המנהלת הראשית, גם בלי התחברות
  if (!isAdmin && !keyOk(req.nextUrl.searchParams.get("key"))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const email = isAdmin ? sessionEmail! : "yanaoskin35@gmail.com";
  try {
    const name = isAdmin ? session?.user?.name ?? "" : "יאנה";
    const order = await createOrder(email, name, LIBRARY_PRODUCT.id);
    await sql()`
      UPDATE payment_orders SET status = 'paid', paid_at = now(), amount = 0, receipt_id = 'admin-test'
      WHERE order_id = ${order.orderId}
    `;
    const buyer = await saveLibraryBuyer({ orderId: order.orderId, email, name, phone: "", marketingOk: false });
    await sendLibraryAccessEmail(email, name, accessUrl(buyer.token));
    return new NextResponse(
      `<!doctype html><meta charset="utf-8"><body dir="rtl" style="font-family:system-ui;padding:24px">
       <h2>מייל ניסיון נשלח ל-${email}</h2><p>הזמנת ניסיון ${order.orderId} (סכום 0).</p>
       <p><a href="${accessUrl(buyer.token)}">לפתיחת הספרייה מכאן</a></p></body>`,
      { headers: { "Content-Type": "text/html; charset=utf-8" } },
    );
  } catch (err) {
    console.error("[admin/library-test-email]", err);
    return NextResponse.json({ error: "השליחה נכשלה: " + String(err) }, { status: 500 });
  }
}
