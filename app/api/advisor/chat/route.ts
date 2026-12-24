export const maxDuration = 60;
import { NextRequest, NextResponse, after } from "next/server";
import { checkRateLimit } from "@/lib/rateLimit";
import { aiChatMessages } from "@/lib/gemini";
import { ADVISOR_CHAT_SYSTEM_PROMPT } from "@/lib/advisorPrompts";
import { AdvisorState, ChatMessage } from "@/lib/types";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { upsertAdvisorSession, logAdvisorChatTurn } from "@/lib/advisorSessions";
import { buildAdvisorChatMessages, validateChatRequest } from "@/lib/advisorChat";

export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const limited = await checkRateLimit(request, { windowMs: 60_000, maxRequests: 20, bucket: "advisor-chat" });
  if (limited) return limited;

  let lang: string | undefined;
  try {
    const body = (await request.json()) as {
      messages: ChatMessage[];
      advisorState: AdvisorState;
      lang?: string;
    };
    lang = body.lang;
    const { messages, advisorState } = body;

    const valid = validateChatRequest(messages, advisorState);
    if (!valid.ok) return NextResponse.json({ error: valid.error }, { status: valid.status });

    const aiMessages = buildAdvisorChatMessages(ADVISOR_CHAT_SYSTEM_PROMPT, advisorState, messages, lang);
    const reply = (await aiChatMessages(aiMessages, 1000)).trim();
    if (!reply) throw new Error("Empty reply");

    // Persist session + log this turn after the response is sent. A bare
    // un-awaited promise can be frozen/killed on serverless once we return.
    const userEmail = session.user.email!;
    const lastUserMsg = messages[messages.length - 1];
    after(async () => {
      try {
        await Promise.all([
          upsertAdvisorSession(userEmail, advisorState),
          logAdvisorChatTurn(userEmail, lastUserMsg?.content ?? "", reply, advisorState, messages.length),
        ]);
      } catch (e) {
        console.error("advisor session save error:", e);
      }
    });

    return NextResponse.json({ message: reply });
  } catch (error) {
    console.error("advisor chat error:", error);
    const msg = lang === "he" ? "היועץ לא זמין כרגע. נסו שוב בעוד רגע." : "The advisor is unavailable right now. Please try again shortly.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
