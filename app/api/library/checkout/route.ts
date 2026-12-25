import { NextRequest, NextResponse } from "next/server";
import { LIBRARY_PRODUCT } from "@/lib/plans";
import { createOrder } from "@/lib/payments";
import { saveLibraryBuyer, validateGuestDetails } from "@/lib/library";
import { createPaymentForm, morningConfigured } from "@/lib/morning";

/**
 * POST /api/library/checkout — רכישת ספריית המדריכים בלי חשבון.
 * פרטים אישיים + הסכמה לתנאים → הזמנה → קישור לטופס האשראי של Morning.
 * הגישה נפתחת רק אחרי שהתשלום מאומת מול Morning (verifyAndActivate).
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const v = validateGuestDetails(body ?? {});
    if (!v.ok) return NextResponse.json({ error: v.error }, { status: 400 });
    if (!process.env.DATABASE_URL || !morningConfigured()) {
      return NextResponse.json({ error: "התשלום לא זמין כרגע. נסו שוב מאוחר יותר." }, { status: 503 });
    }

    const order = await createOrder(v.email, v.name, LIBRARY_PRODUCT.id);
    await saveLibraryBuyer({ orderId: order.orderId, email: v.email, name: v.name, phone: v.phone, marketingOk: body?.marketing === true });

    const origin = req.nextUrl.origin;
    const url = await createPaymentForm({
      orderId: order.orderId,
      description: `הזמנה ${order.orderId} — ${LIBRARY_PRODUCT.nameHe}`,
      amount: order.amount,
      client: { name: v.name, email: v.email },
      successUrl: `${origin}/library/thanks?order=${order.orderId}`,
      failureUrl: `${origin}/library?failed=1#buy`,
      notifyUrl: `${origin}/api/checkout/notify?d=${order.orderId}`,
    });
    return NextResponse.json({ url, orderId: order.orderId });
  } catch (err) {
    console.error("Library checkout error:", err);
    return NextResponse.json({ error: "שגיאה ביצירת התשלום. נסו שוב." }, { status: 500 });
  }
}
