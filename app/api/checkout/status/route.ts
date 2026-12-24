import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getOrder, verifyAndActivate } from "@/lib/payments";

/** GET /api/checkout/status?order=WH-… — דף ההצלחה בודק אם התשלום אומת. */
export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const orderId = req.nextUrl.searchParams.get("order") ?? "";
    const order = await getOrder(orderId);
    if (!order || order.userEmail !== session.user.email.toLowerCase()) {
      return NextResponse.json({ status: "not-found" }, { status: 404 });
    }
    const status = await verifyAndActivate(order.orderId);
    return NextResponse.json({ status, plan: order.plan });
  } catch (err) {
    console.error("Checkout status error:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
