import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getCredits, spendScoutCredit, SCOUT_CREDIT_JOBS } from "@/lib/credits";
import { hasFreeAccess } from "@/lib/access";

/** GET /api/credits — what the signed-in user's one-time purchases currently unlock. */
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) return NextResponse.json({ scout: 0, cvUntil: null, advisorUntil: null });
  if (hasFreeAccess(session.user.email)) {
    const far = new Date(Date.now() + 3650 * 86400_000).toISOString();
    return NextResponse.json({ scout: 999, cvUntil: far, advisorUntil: far, scoutJobs: SCOUT_CREDIT_JOBS, freeAccess: true });
  }
  if (!process.env.DATABASE_URL) return NextResponse.json({ scout: 0, cvUntil: null, advisorUntil: null });
  try {
    const c = await getCredits(session.user.email);
    return NextResponse.json({ ...c, scoutJobs: SCOUT_CREDIT_JOBS });
  } catch (err) {
    console.error("Credits fetch error:", err);
    return NextResponse.json({ scout: 0, cvUntil: null, advisorUntil: null });
  }
}

/** POST /api/credits — { use: "scout" } spends one Scout credit to open a search's results. */
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  if (body?.use !== "scout") return NextResponse.json({ error: "Unknown credit" }, { status: 400 });
  if (hasFreeAccess(session.user.email)) return NextResponse.json({ ok: true, scout: 999, scoutJobs: SCOUT_CREDIT_JOBS, freeAccess: true });
  try {
    const ok = await spendScoutCredit(session.user.email);
    if (!ok) return NextResponse.json({ error: "אין קרדיטים זמינים" }, { status: 402 });
    const c = await getCredits(session.user.email);
    return NextResponse.json({ ok: true, ...c, scoutJobs: SCOUT_CREDIT_JOBS });
  } catch (err) {
    console.error("Credits use error:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
