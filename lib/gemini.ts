/**
 * AI Model Routing — Work Hunter
 * ─────────────────────────────────────────────────────────────────────────────
 * Despite the filename, this module does NOT call Google Gemini.
 * Order: Claude Haiku 5.5 (Anthropic, when ANTHROPIC_API_KEY is set) → OpenAI
 * gpt-4o-mini → Groq llama. Without ANTHROPIC_API_KEY the app behaves as before.
 *
 * Model selection guide:
 *   gpt-4o-mini  — default for everything: Scout chat, CV parsing, job match
 *                  scoring, search query generation, CV translation/upgrade.
 *                  Fast, cheap, Hebrew-capable. Use unless you need deep reasoning.
 *
 *   gpt-4o       — reserved for high-stakes one-off tasks: prompt audits,
 *                  counseling case analysis, complex multi-document synthesis.
 *                  Use via a standalone script (see scripts/roast_review.py).
 *                  NOT used in the live app to keep costs predictable.
 *
 *   llama-3.3-70b-versatile (Groq) — fallback when OpenAI is down or rate-limited.
 *                  Capped at 600 output tokens (Groq free tier: 6K TPM).
 *                  Suitable for short responses; avoid for CV parsing / long outputs.
 *
 *   Google Gemini API (AIzaSy...) — free-tier key, limited daily quota.
 *                  Use only for offline audits / agent reviews, never in prod.
 *                  Key lives in scripts/; not wired to the app.
 * ─────────────────────────────────────────────────────────────────────────────
 */
import Anthropic from "@anthropic-ai/sdk";
import OpenAI from "openai";
import Groq from "groq-sdk";

let anthropicClient: Anthropic | null = null;
let openaiClient: OpenAI | null = null;
let groqClient: Groq | null = null;

// Route handlers run with maxDuration = 60s. The SDK defaults (600s timeout +
// 2 hidden retries) plus our own retry loop could exceed that, so Vercel would
// kill the function before the Groq fallback ever ran. We own retries here and
// keep every attempt inside an explicit time budget.
const OPENAI_TIMEOUT_MS = 35_000;
const CLAUDE_TIMEOUT_MS = 35_000;
/** המודל הראשי — זול ומהיר (יאנה, 25.12.2026). */
export const CLAUDE_MODEL = "claude-haiku-5-5";
const GROQ_TIMEOUT_MS = 18_000;
/** Don't start a retry if this much time has already been spent on the call. */
const RETRY_BUDGET_MS = 15_000;

function getOpenAI(): OpenAI {
  if (!openaiClient) {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) throw new Error("OPENAI_API_KEY is not set.");
    openaiClient = new OpenAI({ apiKey, timeout: OPENAI_TIMEOUT_MS, maxRetries: 0 });
  }
  return openaiClient;
}

/** Errors worth one more attempt: rate limit, server errors, timeouts, network drops. */
export function isRetryableAiError(err: unknown): boolean {
  const status = (err as { status?: number })?.status;
  if (status === 429 || status === 408 || status === 409) return true;
  if (typeof status === "number" && status >= 500) return true;
  if (typeof status === "number") return false; // other 4xx (bad request, auth) won't heal
  const name = (err as { name?: string })?.name ?? "";
  const msg = String((err as { message?: string })?.message ?? err);
  return /timeout|timed out|ECONNRESET|ETIMEDOUT|ENOTFOUND|socket|network|fetch failed|Connection error/i.test(
    name + " " + msg
  );
}

/** Thrown when the model answered but the JSON could not be parsed even after repair. */
export class InvalidJsonError extends Error {
  constructor() {
    super("AI returned invalid JSON");
    this.name = "InvalidJsonError";
  }
}

/** Returns parseable JSON text (repaired if needed) or throws InvalidJsonError. */
export function ensureJsonText(text: string): string {
  if (!text.trim()) throw new InvalidJsonError();
  try { JSON.parse(text); return text; } catch { /* try repair */ }
  const repaired = tryRepairJson(text);
  try { JSON.parse(repaired); return repaired; } catch { throw new InvalidJsonError(); }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Runs `fn` with at most one retry, only for transient errors (or broken JSON),
 * and only while we are still inside the retry budget.
 */
async function withRetry<T>(fn: () => Promise<T>, backoffMs: number): Promise<T> {
  const started = Date.now();
  try {
    return await fn();
  } catch (err) {
    const retryable = err instanceof InvalidJsonError || isRetryableAiError(err);
    if (!retryable || Date.now() - started > RETRY_BUDGET_MS) throw err;
    const retryAfter = Number((err as { headers?: Record<string, string> })?.headers?.["retry-after"]);
    const wait = Number.isFinite(retryAfter) && retryAfter > 0 ? Math.min(retryAfter * 1000, 5000) : backoffMs;
    await sleep(wait);
    return fn();
  }
}

// Extracts text from a PDF buffer using the OpenAI Responses API (vision-capable).
// Works for both text-based and image/scanned PDFs.
export async function extractPdfTextWithVision(pdfBuffer: Buffer): Promise<string> {
  const base64 = pdfBuffer.toString("base64");
  const client = getOpenAI();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const response = await (client as any).responses.create({
    model: "gpt-4o-mini",
    input: [
      {
        role: "user",
        content: [
          {
            type: "input_file",
            filename: "cv.pdf",
            file_data: `data:application/pdf;base64,${base64}`,
          },
          {
            type: "input_text",
            text: "Extract ALL text from this CV/resume document. Preserve the structure as much as possible — include all sections, names, dates, bullet points, and contact details. Output only the extracted text with no extra commentary.",
          },
        ],
      },
    ],
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const r = response as any;
  return r.output_text ?? r.output?.[0]?.content?.[0]?.text ?? "";
}

function getGroq(): Groq {
  if (!groqClient) {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) throw new Error("GROQ_API_KEY is not set.");
    groqClient = new Groq({ apiKey, timeout: GROQ_TIMEOUT_MS, maxRetries: 0 });
  }
  return groqClient;
}

export function truncate(text: string, maxChars: number): string {
  if (!text || text.length <= maxChars) return text;
  return text.slice(0, maxChars) + "…";
}

export function safeParseJson<T = unknown>(raw: string, context?: string): T {
  const repaired = tryRepairJson(raw);
  try {
    return JSON.parse(repaired) as T;
  } catch (err) {
    console.error(`[safeParseJson] parse failed${context ? ` (${context})` : ""}`, {
      rawPreview: raw.slice(0, 300),
      repairedPreview: repaired.slice(0, 300),
      error: String(err),
    });
    throw new Error("AI returned invalid JSON");
  }
}

export function tryRepairJson(raw: string): string {
  let s = raw.trim();
  s = s.replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/```\s*$/i, "").trim();

  const firstBrace = s.indexOf("{");
  const firstBracket = s.indexOf("[");
  let start = -1;
  let closingChar = "";
  if (firstBrace !== -1 && (firstBracket === -1 || firstBrace < firstBracket)) {
    start = firstBrace; closingChar = "}";
  } else if (firstBracket !== -1) {
    start = firstBracket; closingChar = "]";
  }
  if (start !== -1) {
    const lastClose = s.lastIndexOf(closingChar);
    s = lastClose > start ? s.slice(start, lastClose + 1) : s.slice(start);
  }

  s = s.replace(/,(\s*[\]}])/g, "$1");

  const quoteCount = (s.match(/(?<!\\)"/g) || []).length;
  if (quoteCount % 2 !== 0) s += '"';

  const stack: string[] = [];
  for (const ch of s) {
    if (ch === "{" || ch === "[") stack.push(ch === "{" ? "}" : "]");
    else if ((ch === "}" || ch === "]") && stack.length) stack.pop();
  }
  s += stack.reverse().join("");

  return s;
}

/** A chat turn in provider-neutral form. */
export interface AiMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

function buildMessages(prompt: string, systemPrompt?: string): AiMessage[] {
  const messages: AiMessage[] = [];
  if (systemPrompt) messages.push({ role: "system", content: systemPrompt });
  messages.push({ role: "user", content: prompt });
  return messages;
}

function getAnthropic(): Anthropic {
  if (!anthropicClient) {
    anthropicClient = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY, timeout: CLAUDE_TIMEOUT_MS, maxRetries: 0 });
  }
  return anthropicClient;
}

/** Converts provider-neutral messages to Claude's shape (system goes to its own field; first turn must be user). */
export function toClaudeMessages(messages: AiMessage[]): { system: string; turns: Anthropic.MessageParam[] } {
  const system = messages.filter((m) => m.role === "system").map((m) => m.content).join("\n\n");
  const turns: Anthropic.MessageParam[] = messages
    .filter((m) => m.role !== "system" && m.content.trim())
    .map((m) => ({ role: m.role as "user" | "assistant", content: m.content }));
  if (turns.length === 0 || turns[0].role !== "user") turns.unshift({ role: "user", content: "(תחילת שיחה)" });
  // Claude can't end on an assistant turn without prefill support — make sure a user turn is last.
  if (turns[turns.length - 1].role === "assistant") turns.push({ role: "user", content: "המשך." });
  return { system, turns };
}

async function callClaude(messages: AiMessage[], maxTokens = 4096, jsonMode = false): Promise<string> {
  const { system, turns } = toClaudeMessages(messages);
  const jsonRule = "\n\nReturn ONLY one valid JSON object. No markdown, no code fences, no text before or after it.";
  return withRetry(async () => {
    const response = await getAnthropic().messages.create({
      model: CLAUDE_MODEL,
      max_tokens: maxTokens,
      // מהירות ומחיר: בלי שלב "חשיבה" — תשובות ישירות כמו קודם
      thinking: { type: "disabled" },
      cache_control: { type: "ephemeral" },
      ...(system || jsonMode ? { system: (system || "") + (jsonMode ? jsonRule : "") } : {}),
      messages: turns,
    } as Anthropic.MessageCreateParamsNonStreaming);
    if (response.stop_reason === "refusal") throw new Error("Claude refused");
    const text = response.content
      .map((b) => (b.type === "text" ? b.text : ""))
      .join("")
      .trim();
    return jsonMode ? ensureJsonText(text) : text;
  }, 1500);
}

async function callOpenAI(
  model: string,
  messages: AiMessage[],
  maxTokens = 4096,
  jsonMode = false
): Promise<string> {
  return withRetry(async () => {
    const response = await getOpenAI().chat.completions.create({
      model,
      messages,
      max_tokens: maxTokens,
      ...(jsonMode ? { response_format: { type: "json_object" as const } } : {}),
    });
    const text = response.choices[0]?.message?.content ?? "";
    return jsonMode ? ensureJsonText(text) : text;
  }, 1500);
}

// Groq free tier is TPM-limited. Plain chat answers are capped hard; JSON answers
// get more room because a truncated JSON object is guaranteed to fail parsing.
export const GROQ_TEXT_TOKEN_CAP = 600;
export const GROQ_JSON_TOKEN_CAP = 2048;

async function callGroqFallback(
  model: string,
  messages: AiMessage[],
  maxTokens = 4096,
  jsonMode = false
): Promise<string> {
  const cappedTokens = Math.min(maxTokens, jsonMode ? GROQ_JSON_TOKEN_CAP : GROQ_TEXT_TOKEN_CAP);
  return withRetry(async () => {
    const response = await getGroq().chat.completions.create({
      model,
      messages,
      max_tokens: cappedTokens,
      ...(jsonMode ? { response_format: { type: "json_object" as const } } : {}),
    });
    const text = response.choices[0]?.message?.content ?? "";
    return jsonMode ? ensureJsonText(text) : text;
  }, 2000);
}

/** Groq free tier: ~12k TPM. Keep the system prompt under budget for the fallback. */
function shrinkSystemForGroq(messages: AiMessage[], maxSystemChars = 6000): AiMessage[] {
  return messages.map((m) =>
    m.role === "system" && m.content.length > maxSystemChars
      ? { ...m, content: m.content.slice(0, maxSystemChars) + "\n[system prompt truncated for fallback model]" }
      : m
  );
}

async function generateWithFallback(
  messages: AiMessage[],
  maxTokens: number,
  jsonMode: boolean,
  label: string,
  shrinkForGroq = false
): Promise<string> {
  if (process.env.ANTHROPIC_API_KEY) {
    try {
      return await callClaude(messages, maxTokens, jsonMode);
    } catch (claudeErr) {
      console.error(`[${label}] Claude failed, falling back to OpenAI:`, String(claudeErr).slice(0, 200));
    }
  }
  try {
    return await callOpenAI("gpt-4o-mini", messages, maxTokens, jsonMode);
  } catch (openaiErr) {
    console.error(`[${label}] OpenAI failed, falling back to Groq:`, String(openaiErr));
    if (process.env.GROQ_API_KEY) {
      return callGroqFallback(
        "llama-3.3-70b-versatile",
        shrinkForGroq ? shrinkSystemForGroq(messages) : messages,
        maxTokens,
        jsonMode
      );
    }
    throw new Error("AI service unavailable.");
  }
}

// Scout chat + fast tasks — gpt-4o-mini, Groq 70b fallback
export async function geminiGenerate(
  prompt: string,
  systemPrompt?: string,
  maxTokens = 4096,
  jsonMode = false
): Promise<string> {
  return generateWithFallback(buildMessages(prompt, systemPrompt), maxTokens, jsonMode, "geminiGenerate");
}

// Complex analysis — gpt-4o-mini, Groq 70b fallback
export async function geminiAnalyze(
  prompt: string,
  systemPrompt?: string,
  maxTokens = 4096,
  jsonMode = false
): Promise<string> {
  return generateWithFallback(buildMessages(prompt, systemPrompt), maxTokens, jsonMode, "geminiAnalyze");
}

// Scout chat — gpt-4o-mini, Groq 70b fallback
export async function geminiChat(
  prompt: string,
  systemPrompt?: string,
  maxTokens = 4096
): Promise<string> {
  return generateWithFallback(buildMessages(prompt, systemPrompt), maxTokens, false, "geminiChat", true);
}

/**
 * Multi-turn chat with real role separation (system / user / assistant turns)
 * instead of a flattened "User: … Advisor: …" transcript.
 */
export async function aiChatMessages(messages: AiMessage[], maxTokens = 1200): Promise<string> {
  return generateWithFallback(messages, maxTokens, false, "aiChatMessages", true);
}
