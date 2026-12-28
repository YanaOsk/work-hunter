import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { resetAnalytics } from "@/lib/analytics";

const ADMIN_EMAIL = "yanaoskin35@gmail.com";

function keyOk(given: string | null): boolean {
  const want = (process.env.LIBRARY_TEST_KEY ?? "").trim();
  if (!given || want.length < 20 || given.length !== want.length) return false;
  return timingSafeEqual(Buffer.from(given), Buffer.from(want));
}

/** POST /api/admin/analytics/reset — איפוס הסטטיסטיקה. למנהלת המחוברת, או עם מפתח הניהול. */
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const isAdmin = session?.user?.email?.toLowerCase() === ADMIN_EMAIL;
  if (!isAdmin && !keyOk(req.nextUrl.searchParams.get("key"))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  try {
    const deleted = await resetAnalytics();
    return NextResponse.json({ ok: true, deleted });
  } catch (err) {
    console.error("[analytics reset]", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
