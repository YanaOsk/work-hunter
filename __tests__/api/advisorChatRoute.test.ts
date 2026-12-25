import { describe, it, expect, vi, beforeEach } from "vitest";

const { aiChatMessages, upsert, logTurn, afterCallbacks, quota } = vi.hoisted(() => ({
  quota: vi.fn(),
  aiChatMessages: vi.fn(),
  upsert: vi.fn().mockResolvedValue(undefined),
  logTurn: vi.fn().mockResolvedValue(undefined),
  afterCallbacks: [] as (() => Promise<void>)[],
}));

vi.mock("next-auth/next", () => ({ getServerSession: vi.fn().mockResolvedValue({ user: { email: "u@test.dev" } }) }));
vi.mock("next-auth", () => ({ getServerSession: vi.fn().mockResolvedValue({ user: { email: "u@test.dev" } }) }));
vi.mock("@/lib/auth", () => ({ authOptions: {} }));
vi.mock("@/lib/gemini", () => ({ aiChatMessages: (...a: unknown[]) => aiChatMessages(...a) }));
vi.mock("@/lib/chatQuota", () => ({ getChatQuota: (...a: unknown[]) => quota(...a) }));
vi.mock("@/lib/advisorSessions", () => ({ upsertAdvisorSession: upsert, logAdvisorChatTurn: logTurn }));
vi.mock("next/server", async (orig) => {
  const real = await orig<typeof import("next/server")>();
  return { ...real, after: (fn: () => Promise<void>) => { afterCallbacks.push(fn); } };
});

import { POST } from "@/app/api/advisor/chat/route";
import { NextRequest } from "next/server";
import { createInitialAdvisorState } from "@/lib/advisorState";
import { resetRateLimitsForTests } from "@/lib/rateLimit";

const profile = { rawText: "", parsedData: { currentRole: "מורה" }, missingFields: [], clarifyingQuestions: [] };

function req(body: unknown) {
  return new NextRequest("http://localhost/api/advisor/chat", { method: "POST", body: JSON.stringify(body) });
}

beforeEach(() => {
  aiChatMessages.mockReset();
  upsert.mockClear();
  logTurn.mockClear();
  afterCallbacks.length = 0;
  resetRateLimitsForTests();
  quota.mockReset();
  quota.mockResolvedValue({ unlimited: false, limit: 10, used: 3, remaining: 7 });
});

describe("POST /api/advisor/chat", () => {
  it("answers with a bounded history and persists after the response", async () => {
    aiChatMessages.mockResolvedValue("  תשובה  ");
    const history = Array.from({ length: 30 }, (_, i) => ({
      id: String(i),
      role: i % 2 === 0 ? "user" : "assistant",
      content: `m${i}`,
      timestamp: new Date().toISOString(),
    }));
    history.push({ id: "last", role: "user", content: "מה הצעד הבא?", timestamp: new Date().toISOString() });

    const res = await POST(req({ messages: history, advisorState: createInitialAdvisorState(profile), lang: "he" }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ message: "תשובה", freeRemaining: 6, unlimited: false });

    const sent = aiChatMessages.mock.calls[0][0] as { role: string; content: string }[];
    expect(sent[0].role).toBe("system");
    expect(sent[0].content).toContain("מורה");
    expect(sent.length - 1).toBeLessThanOrEqual(12);
    expect(sent[sent.length - 1]).toEqual({ role: "user", content: "מה הצעד הבא?" });

    expect(afterCallbacks).toHaveLength(1);
    await afterCallbacks[0]();
    expect(upsert).toHaveBeenCalledOnce();
    expect(logTurn).toHaveBeenCalledOnce();
  });

  it("blocks a free user who used today's 10 messages, without calling the AI", async () => {
    quota.mockResolvedValue({ unlimited: false, limit: 10, used: 10, remaining: 0 });
    const res = await POST(req({
      messages: [{ id: "1", role: "user", content: "היי", timestamp: "" }],
      advisorState: createInitialAdvisorState(profile),
      lang: "he",
    }));
    expect(res.status).toBe(429);
    const body = await res.json();
    expect(body.limitReached).toBe(true);
    expect(body.error).toContain("להיום");
    expect(aiChatMessages).not.toHaveBeenCalled();
  });

  it("lets a paying user chat past the free limit", async () => {
    quota.mockResolvedValue({ unlimited: true, limit: 10, used: 0, remaining: 10 });
    aiChatMessages.mockResolvedValue("כן");
    const res = await POST(req({
      messages: [{ id: "1", role: "user", content: "היי", timestamp: "" }],
      advisorState: createInitialAdvisorState(profile),
      lang: "he",
    }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ message: "כן", freeRemaining: null, unlimited: true });
  });

  it("rejects an invalid request without calling the AI", async () => {
    const res = await POST(req({ messages: [], advisorState: createInitialAdvisorState(profile) }));
    expect(res.status).toBe(400);
    expect(aiChatMessages).not.toHaveBeenCalled();
  });

  it("returns a localized error and does not persist when the AI fails", async () => {
    aiChatMessages.mockRejectedValue(new Error("down"));
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    const res = await POST(req({
      messages: [{ id: "1", role: "user", content: "היי", timestamp: "" }],
      advisorState: createInitialAdvisorState(profile),
      lang: "he",
    }));
    err.mockRestore();
    expect(res.status).toBe(500);
    expect((await res.json()).error).toContain("נסו שוב");
    expect(afterCallbacks).toHaveLength(0);
  });
});
