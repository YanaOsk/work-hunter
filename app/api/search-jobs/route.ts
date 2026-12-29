export const maxDuration = 60;
import { NextRequest } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { runJobSearch, SearchProviderError } from "@/lib/jobSearch";
import { sendMonitorAlertEmail } from "@/lib/email";
import { JobResult, EntryPathResult } from "@/lib/types";

// התראה למנהלת כשספק החיפוש נופל, לכל היותר פעם בשש שעות
let lastAlert = 0;
async function alertSearchDown(reason: string) {
  if (Date.now() - lastAlert < 6 * 3600_000) return;
  lastAlert = Date.now();
  const credits = /credit/i.test(reason);
  await sendMonitorAlertEmail([
    credits
      ? "חיפוש המשרות לא עובד: נגמרו הקרדיטים ב-serper.dev. צריך להוסיף קרדיטים כדי שהסקאוט ימצא משרות."
      : `חיפוש המשרות לא עובד: השירות serper.dev לא עונה (${reason.replace(/[<>&]/g, "")}).`,
  ]).catch((e) => console.error("search alert failed:", String(e)));
}

export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
  }

  let body: { userProfile?: { parsedData?: Record<string, unknown> }; chatContext?: string; lang?: string; cvUsage?: "cv" | "text" | "both" };
  try {
    body = await request.json();
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON" }), { status: 400 });
  }

  const { userProfile, chatContext, lang = "he", cvUsage } = body;

  let profileText: string;
  if (cvUsage === "text") {
    // User wants to ignore their CV — search only by what they said in the conversation
    profileText = JSON.stringify({ additionalContext: chatContext });
  } else if (cvUsage === "cv") {
    // User wants CV-only search — ignore conversational context
    profileText = JSON.stringify({ ...(userProfile?.parsedData ?? {}) });
  } else {
    // "both" or not set — merge CV data with conversation (default)
    profileText = JSON.stringify({
      ...(userProfile?.parsedData ?? {}),
      additionalContext: chatContext,
    });
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (data: object) => {
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
        } catch {}
      };

      try {
        const wantsRemoteOnly =
          profileText.includes('"workPreference":"remote"') ||
          /"workPreference"\s*:\s*"remote"/.test(profileText) ||
          /מרחוק מלא|עבודה מהבית בלבד|remote only|fully remote|רוצה לעבוד מהבית|"remote"|מרחוק/i.test(profileText);

        const t0 = Date.now();
        const stats = { found: 0, lowScore: 0, notRemote: 0, sent: 0, entryPath: false };
        const { demoMode } = await runJobSearch(
          profileText,
          (job: JobResult) => {
            stats.found++;
            if (job.matchScore < 38) { stats.lowScore++; return; }
            // Hard filter: never send onsite jobs to remote-only candidates
            if (wantsRemoteOnly && !job.isRemote) { stats.notRemote++; return; }
            stats.sent++;
            send({ type: "job", job });
          },
          lang,
          (entryPath: EntryPathResult) => { stats.entryPath = true; send({ type: "entryPath", data: entryPath }); },
        );
        // שורת סיכום ללוג — כדי לאבחן חיפושים שמסתיימים בלי תוצאות
        console.log("search-jobs summary", JSON.stringify({ ...stats, demoMode, seconds: Math.round((Date.now() - t0) / 1000) }));
        send({ type: "done", demoMode });
      } catch (err) {
        console.error("search-jobs stream error:", err);
        send({ type: "error", message: "Search failed" });
        if (err instanceof SearchProviderError) await alertSearchDown(err.message);
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}
