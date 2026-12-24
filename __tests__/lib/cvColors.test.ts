import { describe, it, expect } from "vitest";
import { CV_ACCENT_COLORS } from "@/lib/cvBuilder";
import { contrast, inkOn, fillFor, deep, tint, textOn } from "@/lib/cvColors";

describe("cvColors", () => {
  it("inkOn gives ≥3:1 on white for every accent", () => {
    for (const c of CV_ACCENT_COLORS) {
      expect(contrast(inkOn(c.hex), "#ffffff")).toBeGreaterThanOrEqual(3);
    }
  });

  it("fillFor keeps white text readable for every accent", () => {
    for (const c of CV_ACCENT_COLORS) {
      expect(contrast(fillFor(c.hex), "#ffffff")).toBeGreaterThanOrEqual(3.6);
    }
  });

  it("deep panels are dark for every accent", () => {
    for (const c of CV_ACCENT_COLORS) {
      expect(contrast(deep(c.hex), "#ffffff")).toBeGreaterThanOrEqual(7);
    }
  });

  it("tint stays light", () => {
    for (const c of CV_ACCENT_COLORS) {
      expect(contrast(tint(c.hex), "#111827")).toBeGreaterThanOrEqual(12);
    }
  });

  it("leaves already-dark accents untouched", () => {
    expect(inkOn("#1d4ed8")).toBe("#1d4ed8");
  });

  it("textOn picks a readable colour", () => {
    expect(textOn("#111827")).toBe("#ffffff");
    expect(textOn("#fde68a")).toBe("#111827");
  });
});
