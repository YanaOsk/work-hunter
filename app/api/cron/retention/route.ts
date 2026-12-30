import { NextRequest, NextResponse } from "next/server";
import { runRetention } from "@/lib/retention";

export const maxDuration = 60;

/** רץ פעם ביום דרך Vercel (vercel.json). בלי הסוד לא רץ. */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    return NextResponse.json(await runRetention());
  } catch (err) {
    console.error("[cron/retention]", err);
    return NextResponse.json({ error: "failed" }, { status: 500 });
  }
}
