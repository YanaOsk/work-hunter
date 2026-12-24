import { NextRequest, NextResponse } from "next/server";
import { verifyAndActivate } from "@/lib/payments";

/**
 * Morning קורא לכאן אחרי תשלום (notifyUrl). להתראה אין חתימה, ולכן היא רק טריגר:
 * לוקחים ממנה את מזהה ההזמנה בלבד ומאמתים את התשלום מול ה-API של Morning.
 * תמיד מחזירים 200 כדי ש-Morning לא יסמן את ההתראה ככשלון.
 */
async function handle(req: NextRequest) {
  try {
    const orderId = req.nextUrl.searchParams.get("d") ?? "";
    const result = await verifyAndActivate(orderId);
    console.log("morning-notify", orderId, result);
    return NextResponse.json({ ok: result === "paid", result });
  } catch (err) {
    console.error("morning-notify error", String(err));
    return NextResponse.json({ ok: false, error: "server-error" });
  }
}

export const POST = handle;
export const GET = handle;
