import { describe, it, expect } from "vitest";
import {
  isUsableDiagnosis,
  normalizeDiagnosis,
  normalizeDirection,
  normalizeStrategy,
  slimDiagnosisForPrompt,
  slimDirectionForPrompt,
  strArray,
} from "@/lib/advisorNormalize";
import type { DiagnosisResult, DirectionResult } from "@/lib/types";

const newSchemaDiagnosis = {
  mbtiType: "enfp",
  hollandCode: "seaX",
  topMessage: "שף שיודע ללמד",
  reflection: "רפלקציה אישית",
  careerPaths: [
    { title: "מנהל/ת משמרת", domain: "אירוח", reasoning: "r", matchBridge: "m", marketReality: { salaryRange: "9,000–13,000 ₪", trainingNeeded: "-", marketDemand: "High", timeToEntry: "1–3 חודשים" } },
    { title: "מדריך/ת קורסי בישול", domain: "חינוך", reasoning: "r", matchBridge: "m" },
    { title: "מנהל/ת F&B", domain: "אירוח", reasoning: "r", matchBridge: "m" },
    { title: "עודף", domain: "x", reasoning: "", matchBridge: "" },
  ],
  weekOneSteps: ["צעד 1", "", "צעד 2", "צעד 3"],
  realismNote: "הערה",
};

describe("normalizeDiagnosis", () => {
  it("derives topRoles from careerPaths when the new schema omits them", () => {
    const d = normalizeDiagnosis(newSchemaDiagnosis, "2026-01-01T00:00:00.000Z");
    expect(d.topRoles).toEqual(["מנהל/ת משמרת", "מדריך/ת קורסי בישול"]);
  });

  it("keeps explicit topRoles when provided", () => {
    const d = normalizeDiagnosis({ ...newSchemaDiagnosis, topRoles: ["A", "B"] });
    expect(d.topRoles).toEqual(["A", "B"]);
  });

  it("caps careerPaths at 3, drops empty steps, normalizes codes", () => {
    const d = normalizeDiagnosis(newSchemaDiagnosis);
    expect(d.careerPaths).toHaveLength(3);
    expect(d.weekOneSteps).toEqual(["צעד 1", "צעד 2", "צעד 3"]);
    expect(d.mbtiType).toBe("ENFP");
    expect(d.hollandCode).toBe("SEA");
    expect(d.careerPaths?.[0].marketReality?.salaryRange).toBe("9,000–13,000 ₪");
  });

  it("does not copy reflection into summary (summary screen shows both)", () => {
    const d = normalizeDiagnosis(newSchemaDiagnosis);
    expect(d.summary).toBeUndefined();
    expect(d.reflection).toBe("רפלקציה אישית");
  });

  it("unwraps a single wrapping object", () => {
    const d = normalizeDiagnosis({ diagnosis: newSchemaDiagnosis });
    expect(d.careerPaths).toHaveLength(3);
  });

  it("tolerates broken types without throwing", () => {
    const d = normalizeDiagnosis({ careerPaths: "oops", strengths: "חוזקה אחת", weekOneSteps: null, topMessage: 42 });
    expect(d.careerPaths).toBeUndefined();
    expect(d.strengths).toEqual(["חוזקה אחת"]);
    expect(d.weekOneSteps).toBeUndefined();
    expect(d.topMessage).toBe("42");
    expect(isUsableDiagnosis(d)).toBe(false);
  });

  it("keeps legacy fields and maps tomorrowStep to weekOneSteps", () => {
    const legacy = {
      topRoles: ["ספר/ת"],
      strengths: ["דיוק"],
      summary: "סיכום ישן",
      tomorrowStep: "לפתוח לוח השראה",
      completedAt: "2025-01-01T00:00:00.000Z",
    };
    const d = normalizeDiagnosis(legacy);
    expect(d.summary).toBe("סיכום ישן");
    expect(d.weekOneSteps).toEqual(["לפתוח לוח השראה"]);
    expect(d.tomorrowStep).toBe("לפתוח לוח השראה");
    expect(d.completedAt).toBe("2025-01-01T00:00:00.000Z");
  });

  it("is idempotent", () => {
    const once = normalizeDiagnosis(newSchemaDiagnosis, "2026-01-01T00:00:00.000Z");
    expect(normalizeDiagnosis(once)).toEqual(once);
  });
});

describe("normalizeDirection", () => {
  const raw = {
    recommendedPath: "Employee",
    rationale: "כי",
    options: [
      { path: "employee", title: "שכיר", summary: "s", pros: ["a"], cons: ["b"], firstSteps: ["c"], fitScore: "85", earningPotential: 140 },
      { path: "entrepreneur", title: "עצמאי", summary: "s", pros: [], cons: [], firstSteps: [], fitScore: 60 },
      { path: "employee", title: "כפול", fitScore: 99 },
      { path: "astronaut", title: "x", fitScore: 100 },
    ],
  };

  it("coerces scores, drops invalid/duplicate paths, lowercases recommendedPath", () => {
    const d = normalizeDirection(raw);
    expect(d.options.map((o) => o.path)).toEqual(["employee", "entrepreneur"]);
    expect(d.options[0].fitScore).toBe(85);
    expect(d.options[0].earningPotential).toBe(100);
    expect(d.recommendedPath).toBe("employee");
  });

  it("falls back to the best-scoring option when recommendedPath is invalid", () => {
    const d = normalizeDirection({ ...raw, recommendedPath: "studies" });
    expect(d.recommendedPath).toBe("employee");
  });

  it("throws when no valid option exists (so the client can retry)", () => {
    expect(() => normalizeDirection({ options: [] })).toThrow();
    expect(() => normalizeDirection("garbage")).toThrow();
  });
});

describe("normalizeStrategy", () => {
  it("fills arrays and coerces company strings", () => {
    const s = normalizeStrategy({
      targetCompanies: ["חברה א", { name: "חברה ב", reason: "כי", size: "גדולה" }, { reason: "בלי שם" }],
      thirtyDayPlan: ["1", "2"],
      topLine: "שורה",
    });
    expect(s.targetCompanies.map((c) => c.name)).toEqual(["חברה א", "חברה ב"]);
    expect(s.hiddenMarketTips).toEqual([]);
    expect(s.networkingPlan).toEqual([]);
    expect(s.outreachTemplate).toBe("");
    expect(s.thirtyDayPlan).toEqual(["1", "2"]);
  });

  it("throws on an empty strategy", () => {
    expect(() => normalizeStrategy({ topLine: "only" })).toThrow();
  });
});

describe("prompt context helpers", () => {
  it("slimDiagnosisForPrompt includes careerPaths titles for new-schema diagnoses", () => {
    const slim = JSON.parse(slimDiagnosisForPrompt(newSchemaDiagnosis as unknown as DiagnosisResult));
    expect(slim.careerPaths[0].title).toBe("מנהל/ת משמרת");
    expect(slim.topRoles).toHaveLength(2);
    expect(slim.reflection).toBe("רפלקציה אישית");
  });

  it("slim helpers handle missing data", () => {
    expect(slimDiagnosisForPrompt(null)).toBe("Not completed.");
    expect(slimDirectionForPrompt(null, null)).toBe("Not completed.");
  });

  it("slimDirectionForPrompt includes the chosen option", () => {
    const dir: DirectionResult = normalizeDirection({
      recommendedPath: "employee",
      rationale: "r",
      options: [{ path: "studies", title: "לימודים", summary: "ללמוד", firstSteps: ["להירשם"], fitScore: 70 }],
    });
    const slim = JSON.parse(slimDirectionForPrompt(dir, "studies"));
    expect(slim.chosenTitle).toBe("לימודים");
    expect(slim.chosenFirstSteps).toEqual(["להירשם"]);
  });

  it("strArray accepts objects with text fields", () => {
    expect(strArray([{ text: "a" }, { title: "b" }, 3, null])).toEqual(["a", "b", "3"]);
  });
});
