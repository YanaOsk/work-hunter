/**
 * Builds the model input for the advisor chat.
 *
 * Before: every turn sent the FULL chat history + the full pretty-printed
 * profile/diagnosis/direction JSON (no strategy at all), flattened into a single
 * "User: … Advisor: …" string. Cost grew linearly with conversation length and
 * the model could be steered by a user typing "Advisor:" lines.
 *
 * Now: compact context (incl. chosen path + strategy), a bounded history window,
 * and real chat roles.
 */
import type { AiMessage } from "./gemini";
import type { AdvisorState, ChatMessage } from "./types";
import {
  slimDiagnosisForPrompt,
  slimDirectionForPrompt,
  slimProfileForPrompt,
  slimStrategyForPrompt,
} from "./advisorNormalize";

/** Max turns (user+assistant) sent to the model. Older turns are dropped. */
export const CHAT_HISTORY_MAX_MESSAGES = 12;
/** Each individual message is clipped to this many characters. */
export const CHAT_MESSAGE_MAX_CHARS = 2000;
/** Total character budget for the history window. */
export const CHAT_HISTORY_MAX_CHARS = 12_000;
/** A single new user message longer than this is rejected by the route. */
export const CHAT_USER_INPUT_MAX_CHARS = 4000;

function clip(s: string, max: number): string {
  return s.length > max ? s.slice(0, max) + "…" : s;
}

/** Keeps the most recent messages that fit the window; always starts on a user turn. */
export function windowChatHistory(messages: ChatMessage[]): { role: "user" | "assistant"; content: string }[] {
  const clean = (Array.isArray(messages) ? messages : [])
    .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim())
    .map((m) => ({ role: m.role, content: clip(m.content.trim(), CHAT_MESSAGE_MAX_CHARS) }));

  const out: { role: "user" | "assistant"; content: string }[] = [];
  let total = 0;
  for (let i = clean.length - 1; i >= 0 && out.length < CHAT_HISTORY_MAX_MESSAGES; i--) {
    const m = clean[i];
    if (total + m.content.length > CHAT_HISTORY_MAX_CHARS && out.length > 0) break;
    out.unshift(m);
    total += m.content.length;
  }
  // The model expects the conversation to open with the user.
  while (out.length > 1 && out[0].role !== "user") out.shift();
  return out;
}

export function buildAdvisorContext(state: AdvisorState): string {
  return [
    "--- מה שאתה יודע על הלקוח ---",
    `פרופיל: ${slimProfileForPrompt(state)}`,
    `אבחון: ${slimDiagnosisForPrompt(state.diagnosis)}`,
    `כיוון ומסלול שנבחר: ${slimDirectionForPrompt(state.direction, state.chosenPath)}`,
    `אסטרטגיית חיפוש: ${slimStrategyForPrompt(state.strategy)}`,
    "--- סוף מידע ---",
  ].join("\n");
}

export function buildAdvisorChatMessages(
  systemPrompt: string,
  state: AdvisorState,
  messages: ChatMessage[],
  lang?: string
): AiMessage[] {
  // Same semantics as the previous route: "he" → Hebrew, anything else → English.
  const langInstruction = lang === "he" ? "שפת הממשק: עברית. השב בעברית." : "Interface language: English. Respond in English.";
  return [
    { role: "system", content: `${systemPrompt}\n\n${langInstruction}\n\n${buildAdvisorContext(state)}` },
    ...windowChatHistory(messages),
  ];
}

export type ChatValidation =
  | { ok: true }
  | { ok: false; status: number; error: string };

export function validateChatRequest(messages: unknown, advisorState: unknown): ChatValidation {
  if (!Array.isArray(messages) || messages.length === 0) {
    return { ok: false, status: 400, error: "messages required" };
  }
  const last = messages[messages.length - 1] as Partial<ChatMessage> | undefined;
  if (!last || last.role !== "user" || typeof last.content !== "string" || !last.content.trim()) {
    return { ok: false, status: 400, error: "last message must be a non-empty user message" };
  }
  if (last.content.length > CHAT_USER_INPUT_MAX_CHARS) {
    return { ok: false, status: 413, error: "message too long" };
  }
  if (!advisorState || typeof advisorState !== "object" || !("userProfile" in advisorState)) {
    return { ok: false, status: 400, error: "advisorState required" };
  }
  return { ok: true };
}
