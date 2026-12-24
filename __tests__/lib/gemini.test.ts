import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

// Both SDKs are fully mocked — no network, no API keys, no cost.
const openaiCreate = vi.fn();
const groqCreate = vi.fn();
const openaiCtorArgs: unknown[] = [];
const groqCtorArgs: unknown[] = [];

vi.mock("openai", () => ({
  default: class {
    chat = { completions: { create: openaiCreate } };
    constructor(opts: unknown) { openaiCtorArgs.push(opts); }
  },
}));
vi.mock("groq-sdk", () => ({
  default: class {
    chat = { completions: { create: groqCreate } };
    constructor(opts: unknown) { groqCtorArgs.push(opts); }
  },
}));

const reply = (content: string) => ({ choices: [{ message: { content } }] });
const httpErr = (status: number) => Object.assign(new Error(`HTTP ${status}`), { status });

async function load() {
  vi.resetModules();
  return import("@/lib/gemini");
}

beforeEach(() => {
  openaiCreate.mockReset();
  groqCreate.mockReset();
  openaiCtorArgs.length = 0;
  groqCtorArgs.length = 0;
  vi.stubEnv("OPENAI_API_KEY", "test-openai");
  vi.stubEnv("GROQ_API_KEY", "test-groq");
  vi.useFakeTimers({ shouldAdvanceTime: true });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe("AI client configuration", () => {
  it("sets explicit timeouts and disables hidden SDK retries", async () => {
    openaiCreate.mockResolvedValue(reply("ok"));
    const { geminiGenerate } = await load();
    await geminiGenerate("hi");
    expect(openaiCtorArgs[0]).toMatchObject({ maxRetries: 0 });
    expect((openaiCtorArgs[0] as { timeout: number }).timeout).toBeLessThan(60_000);
  });
});

describe("retry + fallback", () => {
  it("retries once on 429 and succeeds without touching Groq", async () => {
    openaiCreate.mockRejectedValueOnce(httpErr(429)).mockResolvedValueOnce(reply("second"));
    const { geminiGenerate } = await load();
    await expect(geminiGenerate("hi")).resolves.toBe("second");
    expect(openaiCreate).toHaveBeenCalledTimes(2);
    expect(groqCreate).not.toHaveBeenCalled();
  });

  it("does not retry a 400 and goes straight to Groq", async () => {
    openaiCreate.mockRejectedValue(httpErr(400));
    groqCreate.mockResolvedValue(reply("from groq"));
    const { geminiGenerate } = await load();
    await expect(geminiGenerate("hi")).resolves.toBe("from groq");
    expect(openaiCreate).toHaveBeenCalledTimes(1);
  });

  it("treats unparseable JSON as a failure: retries, then falls back", async () => {
    openaiCreate.mockResolvedValue(reply("sorry, I cannot do JSON"));
    groqCreate.mockResolvedValue(reply('{"ok":true}'));
    const { geminiAnalyze } = await load();
    const out = await geminiAnalyze("x", "sys JSON", 4000, true);
    expect(JSON.parse(out)).toEqual({ ok: true });
    expect(openaiCreate).toHaveBeenCalledTimes(2);
    // JSON fallback gets more than the 600-token text cap (truncated JSON is useless)
    expect(groqCreate.mock.calls[0][0].max_tokens).toBe(2048);
    expect(groqCreate.mock.calls[0][0].response_format).toEqual({ type: "json_object" });
  });

  it("repairs slightly broken JSON instead of failing", async () => {
    openaiCreate.mockResolvedValue(reply('```json\n{"a":[1,2,],}\n```'));
    const { geminiAnalyze } = await load();
    expect(JSON.parse(await geminiAnalyze("x", "s", 100, true))).toEqual({ a: [1, 2] });
  });

  it("throws a clean error when both providers fail", async () => {
    openaiCreate.mockRejectedValue(httpErr(500));
    groqCreate.mockRejectedValue(httpErr(500));
    const { geminiGenerate } = await load();
    await expect(geminiGenerate("hi")).rejects.toBeTruthy();
  });

  it("without a Groq key, reports service unavailable", async () => {
    vi.stubEnv("GROQ_API_KEY", "");
    openaiCreate.mockRejectedValue(httpErr(400));
    const { geminiGenerate } = await load();
    await expect(geminiGenerate("hi")).rejects.toThrow("AI service unavailable.");
  });
});

describe("aiChatMessages", () => {
  it("sends real roles and truncates an oversized system prompt only for Groq", async () => {
    openaiCreate.mockRejectedValue(httpErr(400));
    groqCreate.mockResolvedValue(reply("answer"));
    const { aiChatMessages } = await load();
    const big = "x".repeat(20_000);
    await aiChatMessages([
      { role: "system", content: big },
      { role: "user", content: "q" },
      { role: "assistant", content: "a" },
      { role: "user", content: "q2" },
    ]);
    expect(openaiCreate.mock.calls[0][0].messages[0].content.length).toBe(20_000);
    const groqMsgs = groqCreate.mock.calls[0][0].messages;
    expect(groqMsgs.map((m: { role: string }) => m.role)).toEqual(["system", "user", "assistant", "user"]);
    expect(groqMsgs[0].content.length).toBeLessThan(7000);
    expect(groqCreate.mock.calls[0][0].max_tokens).toBe(600);
  });
});

describe("isRetryableAiError", () => {
  it("classifies errors", async () => {
    const { isRetryableAiError } = await load();
    expect(isRetryableAiError(httpErr(429))).toBe(true);
    expect(isRetryableAiError(httpErr(503))).toBe(true);
    expect(isRetryableAiError(httpErr(401))).toBe(false);
    expect(isRetryableAiError(new Error("Request timed out."))).toBe(true);
    expect(isRetryableAiError(new Error("bad input"))).toBe(false);
  });
});
