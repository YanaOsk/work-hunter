export const maxDuration = 60;
import { NextRequest, NextResponse } from "next/server";
import { geminiAnalyze as geminiGenerate, safeParseJson, truncate } from "@/lib/gemini";
import { DIAGNOSIS_ANALYSIS_PROMPT } from "@/lib/advisorPrompts";
import { DiagnosisAnswer, UserProfile } from "@/lib/types";
import { langInstruction } from "@/lib/langInstruction";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rateLimit";
import { isUsableDiagnosis, normalizeDiagnosis, slimProfileForPrompt } from "@/lib/advisorNormalize";

export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const limited = await checkRateLimit(request, { windowMs: 60_000, maxRequests: 6, bucket: "advisor-stage" });
  if (limited) return limited;
  try {
    const { userProfile, answers, lang, freeformIntro } = (await request.json()) as {
      userProfile: UserProfile;
      answers: DiagnosisAnswer[];
      lang?: string;
      freeformIntro?: string;
    };
    if (!Array.isArray(answers) || answers.length === 0) {
      return NextResponse.json({ error: "answers required" }, { status: 400 });
    }

    const profileStr = slimProfileForPrompt({ userProfile }, 1500);
    const answersStr = truncate(
      answers.map((a) => `Q: ${a.question}\nA: ${a.answer}`).join("\n\n"),
      2500
    );
    const introStr = freeformIntro ? truncate(freeformIntro, 800) : undefined;

    const prompt = `${langInstruction(lang)}\n\n${DIAGNOSIS_ANALYSIS_PROMPT(profileStr, answersStr, introStr)}`;
    const raw = await geminiGenerate("Analyze now.", prompt, 4000, true);

    const diagnosis = normalizeDiagnosis(safeParseJson<unknown>(raw, "diagnosis"), new Date().toISOString());
    if (!isUsableDiagnosis(diagnosis)) throw new Error("Diagnosis JSON missing core fields");
    return NextResponse.json(diagnosis);
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    console.error("[diagnosis] failed:", detail);
    return NextResponse.json({ error: "Diagnosis failed." }, { status: 500 });
  }
}
