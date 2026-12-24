export const maxDuration = 60;
import { NextRequest, NextResponse } from "next/server";
import { geminiAnalyze as geminiGenerate, safeParseJson, truncate } from "@/lib/gemini";
import { SEARCH_STRATEGY_PROMPT } from "@/lib/advisorPrompts";
import { DiagnosisResult, DirectionResult, UserProfile } from "@/lib/types";
import { langInstruction } from "@/lib/langInstruction";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rateLimit";
import {
  normalizeStrategy,
  slimDiagnosisForPrompt,
  slimDirectionForPrompt,
  slimProfileForPrompt,
} from "@/lib/advisorNormalize";

export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const limited = await checkRateLimit(request, { windowMs: 60_000, maxRequests: 6, bucket: "advisor-stage" });
  if (limited) return limited;
  try {
    const { userProfile, diagnosis, direction, chosenPath, userNotes, lang } = (await request.json()) as {
      userProfile: UserProfile;
      diagnosis: DiagnosisResult | null;
      direction: DirectionResult | null;
      chosenPath: string | null;
      userNotes?: string;
      lang?: string;
    };

    const profileStr = slimProfileForPrompt({ userProfile }, 1500);
    const diagnosisStr = slimDiagnosisForPrompt(diagnosis, 300);
    const directionStr = slimDirectionForPrompt(direction, chosenPath);

    const prompt = `${langInstruction(lang)}\n\n${SEARCH_STRATEGY_PROMPT(profileStr, diagnosisStr, directionStr, truncate(userNotes ?? "", 1000))}`;
    const raw = await geminiGenerate("Build strategy now.", prompt, 3000, true);

    const strategy = normalizeStrategy(safeParseJson<unknown>(raw, "strategy"), new Date().toISOString());
    return NextResponse.json(strategy);
  } catch (error) {
    console.error("[strategy] failed:", String(error));
    return NextResponse.json({ error: "Strategy generation failed." }, { status: 500 });
  }
}
