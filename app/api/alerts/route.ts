import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { getAlert, retentionOn, setAlert } from "@/lib/retention";

const me = async () => (await getServerSession(authOptions))?.user?.email ?? null;

export async function GET() {
  const email = await me();
  if (!email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json(await getAlert(email).catch(() => ({ available: false, enabled: false })));
}

export async function PUT(req: NextRequest) {
  const email = await me();
  if (!email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => null);
  if (!retentionOn() || typeof body?.enabled !== "boolean") return NextResponse.json({ error: "Invalid" }, { status: 400 });
  try {
    await setAlert(email, body.enabled);
    return NextResponse.json({ ok: true, enabled: body.enabled });
  } catch (err) {
    console.error("[alerts]", err);
    return NextResponse.json({ error: "DB error" }, { status: 500 });
  }
}
