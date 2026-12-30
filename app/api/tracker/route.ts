import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import type { JobApplication } from "@/lib/types";
import { deleteApplication, listApplications, upsertApplications } from "@/lib/jobApplications";

async function userId() {
  return (await getServerSession(authOptions))?.user?.email ?? null;
}
const unauthorized = () => NextResponse.json({ error: "Unauthorized" }, { status: 401 });
const failed = (err: unknown) => {
  console.error("[tracker]", err);
  return NextResponse.json({ error: "DB error" }, { status: 500 });
};

export async function GET() {
  const id = await userId();
  if (!id) return unauthorized();
  try {
    return NextResponse.json(await listApplications(id));
  } catch (err) {
    return failed(err);
  }
}

/** שומר או מעדכן את המשרות שנשלחו. לא מוחק אחרות. */
export async function PUT(request: NextRequest) {
  const id = await userId();
  if (!id) return unauthorized();
  const body = await request.json().catch(() => null);
  const applications = body?.applications as JobApplication[] | undefined;
  if (!Array.isArray(applications) || applications.length > 500 || applications.some((a) => !a?.id || !a.job || !a.savedAt || !a.status)) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }
  try {
    await upsertApplications(id, applications);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return failed(err);
  }
}

export async function DELETE(request: NextRequest) {
  const id = await userId();
  if (!id) return unauthorized();
  const jobId = request.nextUrl.searchParams.get("id");
  if (!jobId) return NextResponse.json({ error: "Missing id" }, { status: 400 });
  try {
    await deleteApplication(id, jobId);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return failed(err);
  }
}
