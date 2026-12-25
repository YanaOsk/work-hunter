import { NextRequest, NextResponse } from "next/server";
import { LIBRARY_PRODUCT } from "@/lib/plans";
import { getOrder, verifyAndActivate } from "@/lib/payments";
import { getBuyerByOrder } from "@/lib/library";

/**
 * GET /api/library/status?order=WH-… — דף התודה בודק אם התשלום אומת.
 * מזהה ההזמנה אקראי ומגיע רק בכתובת החזרה מ-Morning, ולכן הוא משמש כהרשאה.
 */
export async function GET(req: NextRequest) {
  try {
    const orderId = req.nextUrl.searchParams.get("order") ?? "";
    const order = await getOrder(orderId);
    if (!order || order.plan !== LIBRARY_PRODUCT.id) {
      return NextResponse.json({ status: "not-found" }, { status: 404 });
    }
    const status = await verifyAndActivate(order.orderId);
    if (status !== "paid") return NextResponse.json({ status });
    const buyer = await getBuyerByOrder(order.orderId);
    return NextResponse.json({ status, token: buyer?.token ?? null, email: order.userEmail });
  } catch (err) {
    console.error("Library status error:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
