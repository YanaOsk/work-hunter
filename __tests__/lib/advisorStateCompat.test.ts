import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  createInitialAdvisorState,
  getAdvisorState,
  hydrateAdvisorState,
  saveAdvisorState,
} from "@/lib/advisorState";
import type { AdvisorState, UserProfile } from "@/lib/types";

const profile: UserProfile = { rawText: "", parsedData: {}, missingFields: [], clarifyingQuestions: [] };

beforeEach(() => localStorage.clear());

describe("backward compatibility of saved advisor state", () => {
  it("keeps liked/disliked roles across reloads (were dropped before)", () => {
    const state = { ...createInitialAdvisorState(profile), likedRoles: ["ספר/ת"], dislikedRoles: ["קופאי/ת"] };
    saveAdvisorState("u1", state);
    const reloaded = getAdvisorState("u1")!;
    expect(reloaded.likedRoles).toEqual(["ספר/ת"]);
    expect(reloaded.dislikedRoles).toEqual(["קופאי/ת"]);
  });

  it("derives topRoles for diagnoses saved with the new schema", () => {
    const state = createInitialAdvisorState(profile);
    const saved = {
      ...state,
      diagnosis: {
        completedAt: "2026-05-01T00:00:00.000Z",
        topMessage: "t",
        careerPaths: [{ title: "רכז/ת נוער", domain: "", reasoning: "", matchBridge: "" }],
      },
    };
    localStorage.setItem("work_hunter_advisor_u2", JSON.stringify(saved));
    expect(getAdvisorState("u2")!.diagnosis!.topRoles).toEqual(["רכז/ת נוער"]);
  });

  it("loads a minimal / very old state without crashing", () => {
    localStorage.setItem("work_hunter_advisor_old", JSON.stringify({ currentStage: "cv" }));
    const s = getAdvisorState("old")!;
    expect(s.currentStage).toBe("cv"); // normalizeStage in the page migrates it
    expect(s.userProfile.parsedData).toEqual({});
    expect(s.chatMessages).toEqual([]);
  });

  it("hydrateAdvisorState fills defaults for server-side states", () => {
    const s = hydrateAdvisorState({ isPremium: true } as Partial<AdvisorState>);
    expect(s.isPremium).toBe(true);
    expect(s.diagnosis).toBeNull();
    expect(s.introDismissed).toBe(false);
  });
});

describe("saveAdvisorState", () => {
  it("does not throw when storage is full and retries with trimmed chat", () => {
    const calls: string[] = [];
    const spy = vi.spyOn(window.localStorage, "setItem").mockImplementation((_k: string, v: string) => {
      calls.push(v);
      if (calls.length === 1) throw new DOMException("full", "QuotaExceededError");
    });
    const big = {
      ...createInitialAdvisorState(profile),
      chatMessages: Array.from({ length: 50 }, (_, i) => ({ id: String(i), role: "user" as const, content: "x", timestamp: new Date() })),
    };
    expect(saveAdvisorState("u", big)).toBe(true);
    expect(JSON.parse(calls[1]).chatMessages).toHaveLength(20);
    spy.mockRestore();
  });

  it("returns false instead of throwing when every write fails", () => {
    const spy = vi.spyOn(window.localStorage, "setItem").mockImplementation(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(saveAdvisorState("u", createInitialAdvisorState(profile))).toBe(false);
    spy.mockRestore();
    err.mockRestore();
  });
});
