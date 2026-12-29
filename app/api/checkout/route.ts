import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { findPurchasable } from "@/lib/plans";
import { createOrder } from "@/lib/payments";
import { createPaymentForm, morningConfigured } from "@/lib/morning";

/**
 * POST /api/checkout — יוצר הזמנה ומחזיר קישור לטופס התשלום המאובטח של Morning.
 * המנוי לא נפתח כאן. הוא נפתח רק אחרי שהתשלום מאומת מול Morning (lib/payments.ts).
 */
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { planId, returnTo, terms } = await req.json();
    const plan = typeof planId === "string" ? findPurchasable(planId) : null;
    if (!plan || plan.price <= 0) {
      return NextResponse.json({ error: "Invalid plan" }, { status: 400 });
    }
    if (terms !== true) {
      return NextResponse.json({ error: "צריך לאשר את תנאי השימוש" }, { status: 400 });
    }
    if (!process.env.DATABASE_URL || !morningConfigured()) {
      return NextResponse.json({ error: "התשלום לא זמין כרגע. נסו שוב מאוחר יותר." }, { status: 503 });
    }

    const order = await createOrder(session.user.email, session.user.name ?? "", plan.id);

    const origin = req.nextUrl.origin;
    const back = new URLSearchParams({ plan: plan.id, order: order.orderId });
    if (typeof returnTo === "string" && returnTo.startsWith("/")) back.set("returnTo", returnTo);
    const failed = new URLSearchParams({ plan: plan.id, failed: "1" });

    const url = await createPaymentForm({
      orderId: order.orderId,
      description: `הזמנה ${order.orderId} — Work Hunter מסלול ${plan.nameHe}`,
      amount: order.amount,
      client: { name: session.user.name ?? "", email: session.user.email },
      successUrl: `${origin}/checkout?${back}`,
      failureUrl: `${origin}/checkout?${failed}`,
      notifyUrl: `${origin}/api/checkout/notify?d=${order.orderId}`,
    });

    return NextResponse.json({ url, orderId: order.orderId });
  } catch (err) {
    console.error("Checkout error:", err);
    return NextResponse.json({ error: "שגיאה ביצירת התשלום. נסו שוב." }, { status: 500 });
  }
}
