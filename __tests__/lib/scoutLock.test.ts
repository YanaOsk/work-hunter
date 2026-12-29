import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { lockJobs } from "@/lib/scoutAccess";
import { wholeYears } from "@/lib/userMeta";

const plan = { hebrewQueries: ["נציג שירות"], englishQueries: ["service rep"], targetTitles: ["נציג שירות"], isTech: false, requiresTraining: false };
vi.mock("@/lib/gemini", () => ({ geminiAnalyze: vi.fn(async () => JSON.stringify(plan)), geminiGenerate: vi.fn() }));

describe("נעילת משרות", () => {
  it("בלי מנוי נשארת רק הכמות, בלי שום פרט", () => {
    const out = lockJobs({ id: "1", jobs: [{ title: "סודי" }, { title: "גם" }] }, false);
    expect(out).toEqual({ id: "1", jobs: [], jobsLocked: 2 });
    expect(JSON.stringify(out)).not.toContain("סודי");
  });
  it("עם מנוי הכול נשאר, ובלי תוצאות אין נעילה", () => {
    expect(lockJobs({ jobs: [1] }, true)).toEqual({ jobs: [1] });
    expect(lockJobs({ jobs: [] }, false)).toEqual({ jobs: [] });
  });
});

describe("חיפוש שנכשל", () => {
  beforeEach(() => { vi.stubEnv("SERPER_API_KEY", "k"); vi.spyOn(console, "warn").mockImplementation(() => {}); vi.spyOn(console, "log").mockImplementation(() => {}); });
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

  it("נגמרו הקרדיטים: שגיאה ולא רשימה ריקה", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response('{"message":"Not enough credits","statusCode":400}', { status: 400 })));
    const { runJobSearch, SearchProviderError } = await import("@/lib/jobSearch");
    const p = runJobSearch("{}", () => {});
    await expect(p).rejects.toBeInstanceOf(SearchProviderError);
    await expect(p).rejects.toThrow(/Not enough credits/);
  });

  it("הספק ענה ואין משרות: רשימה ריקה, בלי שגיאה", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response('{"organic":[]}', { status: 200 })));
    const { runJobSearch } = await import("@/lib/jobSearch");
    expect((await runJobSearch("{}", () => {})).jobs).toEqual([]);
  });
});

it("שנות ניסיון מטקסט", () => {
  expect([wholeYears("5+"), wholeYears(3), wholeYears("3-4 שנים"), wholeYears(undefined), wholeYears("אין"), wholeYears(0)]).toEqual([5, 3, 3, null, null, 0]);
});
