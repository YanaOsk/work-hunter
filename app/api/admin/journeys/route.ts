import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { getUserJourneys, getUserTimeline } from "@/lib/userJourneyData";

export const maxDuration = 30;

const ADMIN_EMAILS = (process.env.ADMIN_EMAILS ?? "yanaoskin35@gmail.com")
  .split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);

/** GET, למנהלת בלבד. בלי פרמטר: כל המשתמשים. עם ?email=: הצעדים של משתמש אחד. */
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const me = session?.user?.email?.toLowerCase();
  if (!me || !ADMIN_EMAILS.includes(me)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  try {
    const email = req.nextUrl.searchParams.get("email");
    return NextResponse.json(email ? { timeline: await getUserTimeline(email) } : await getUserJourneys());
  } catch (err) {
    console.error("[admin/journeys]", err);
    return NextResponse.json({ error: "טעינת הנתונים נכשלה" }, { status: 500 });
  }
}
