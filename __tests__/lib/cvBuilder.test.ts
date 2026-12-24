import { describe, it, expect, beforeEach } from "vitest";
import {
  EMPTY_CV,
  CV_TEMPLATES,
  CV_TEMPLATE_STYLES,
  isCvTemplate,
  loadCv,
  saveCv,
  clearCv,
  newId,
  emptyExperience,
  emptyEducation,
} from "@/lib/cvBuilder";

beforeEach(() => {
  localStorage.clear();
});

// --- EMPTY_CV ---
describe("EMPTY_CV", () => {
  it("has empty string fields", () => {
    expect(EMPTY_CV.personal.fullName).toBe("");
    expect(EMPTY_CV.summary).toBe("");
    expect(EMPTY_CV.skills).toBe("");
  });

  it("has empty arrays for experiences and educations", () => {
    expect(EMPTY_CV.experiences).toEqual([]);
    expect(EMPTY_CV.educations).toEqual([]);
  });

  it("defaults to slate template", () => {
    expect(EMPTY_CV.template).toBe("slate");
  });
});

// --- CV_TEMPLATES ---
describe("CV_TEMPLATES", () => {
  it("has 20 templates with unique ids", () => {
    expect(CV_TEMPLATES).toHaveLength(20);
    expect(new Set(CV_TEMPLATES.map((t) => t.id)).size).toBe(20);
  });

  it("keeps every legacy template id (saved CVs depend on them)", () => {
    const ids = CV_TEMPLATES.map((t) => t.id);
    for (const id of ["slate", "minimal", "accent", "executive", "tech", "bold", "elegant", "gradient", "ats", "clean", "split", "creative", "exec2"]) {
      expect(ids).toContain(id);
    }
  });

  it("every template has a style that exists in CV_TEMPLATE_STYLES", () => {
    const styles = new Set(CV_TEMPLATE_STYLES.map((s) => s.id));
    CV_TEMPLATES.forEach((t) => expect(styles.has(t.style)).toBe(true));
  });

  it("every style has at least one template", () => {
    CV_TEMPLATE_STYLES.forEach((s) => expect(CV_TEMPLATES.some((t) => t.style === s.id)).toBe(true));
  });

  it("isCvTemplate validates ids", () => {
    expect(isCvTemplate("meridian")).toBe(true);
    expect(isCvTemplate("nope")).toBe(false);
    expect(isCvTemplate(undefined)).toBe(false);
  });

  it("each template has Hebrew and English labels", () => {
    CV_TEMPLATES.forEach((t) => {
      expect(t.labelHe.length).toBeGreaterThan(0);
      expect(t.labelEn.length).toBeGreaterThan(0);
    });
  });
});

// --- loadCv / saveCv / clearCv ---
describe("loadCv", () => {
  it("returns EMPTY_CV when nothing is stored", () => {
    const cv = loadCv();
    expect(cv.personal.fullName).toBe("");
    expect(cv.template).toBe("slate");
  });

  it("round-trips data correctly", () => {
    const data = {
      ...EMPTY_CV,
      personal: { ...EMPTY_CV.personal, fullName: "Yana Test" },
      summary: "Experienced developer",
      template: "minimal" as const,
    };
    saveCv(data);
    const loaded = loadCv();
    expect(loaded.personal.fullName).toBe("Yana Test");
    expect(loaded.summary).toBe("Experienced developer");
    expect(loaded.template).toBe("minimal");
  });

  it("falls back to slate for an unknown stored template id", () => {
    localStorage.setItem("work_hunter_cv_builder_he", JSON.stringify({ template: "removed-template" }));
    expect(loadCv().template).toBe("slate");
  });

  it("handles corrupted localStorage gracefully", () => {
    localStorage.setItem("work_hunter_cv_builder", "not-valid-json{{");
    const cv = loadCv();
    expect(cv).toEqual(EMPTY_CV);
  });

  it("clears cv correctly", () => {
    saveCv({ ...EMPTY_CV, summary: "some text" });
    clearCv();
    const cv = loadCv();
    expect(cv.summary).toBe("");
  });
});

// --- newId ---
describe("newId", () => {
  it("returns a non-empty string", () => {
    expect(newId().length).toBeGreaterThan(0);
  });

  it("generates unique IDs", () => {
    const ids = new Set(Array.from({ length: 100 }, () => newId()));
    expect(ids.size).toBe(100);
  });
});

// --- emptyExperience / emptyEducation ---
describe("emptyExperience", () => {
  it("has a unique id", () => {
    const a = emptyExperience();
    const b = emptyExperience();
    expect(a.id).not.toBe(b.id);
  });

  it("has empty string fields", () => {
    const exp = emptyExperience();
    expect(exp.role).toBe("");
    expect(exp.company).toBe("");
    expect(exp.current).toBe(false);
  });
});

describe("emptyEducation", () => {
  it("has a unique id", () => {
    const a = emptyEducation();
    const b = emptyEducation();
    expect(a.id).not.toBe(b.id);
  });

  it("has empty string fields", () => {
    const edu = emptyEducation();
    expect(edu.degree).toBe("");
    expect(edu.school).toBe("");
    expect(edu.current).toBe(false);
  });
});
