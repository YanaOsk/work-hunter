export const maxDuration = 60;
import { NextRequest, NextResponse } from "next/server";
import { geminiAnalyze as geminiGenerate, safeParseJson, truncate } from "@/lib/gemini";
import { DIRECTION_ANALYSIS_PROMPT } from "@/lib/advisorPrompts";
import { DiagnosisResult, UserProfile } from "@/lib/types";
import { langInstruction } from "@/lib/langInstruction";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rateLimit";
import { normalizeDirection, slimDiagnosisForPrompt, slimProfileForPrompt } from "@/lib/advisorNormalize";

export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const limited = await checkRateLimit(request, { windowMs: 60_000, maxRequests: 6, bucket: "advisor-stage" });
  if (limited) return limited;
  try {
    const { userProfile, diagnosis, userGoal, lang } = (await request.json()) as {
      userProfile: UserProfile;
      diagnosis: DiagnosisResult | null;
      userGoal: string;
      lang?: string;
    };

    const profileStr = slimProfileForPrompt({ userProfile }, 1500);
    const diagnosisStr = slimDiagnosisForPrompt(diagnosis);
    const goalStr = truncate(
      userGoal || "The user did not provide additional context. Analyze based on profile and diagnosis alone.",
      600
    );

    const prompt = `${langInstruction(lang)}\n\n${DIRECTION_ANALYSIS_PROMPT(profileStr, diagnosisStr, goalStr)}`;
    // JSON mode: the prompt already demands JSON; without it the model sometimes
    // wrapped the object in prose and the stage failed.
    const raw = await geminiGenerate("Analyze now.", prompt, 2800, true);

    const direction = normalizeDirection(safeParseJson<unknown>(raw, "direction"), new Date().toISOString());
    return NextResponse.json(direction);
  } catch (error) {
    console.error("[direction] failed:", String(error));
    return NextResponse.json({ error: "Direction analysis failed." }, { status: 500 });
  }
}
