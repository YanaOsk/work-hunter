import { describe, it, expect } from "vitest";
import { planPageBreaks } from "@/lib/cvPdfPaging";

describe("planPageBreaks", () => {
  it("returns a single page when content fits", () => {
    expect(planPageBreaks([{ top: 10, bottom: 20 }], 500, 1000)).toEqual([500]);
  });

  it("cuts at the page height when no block straddles it", () => {
    const blocks = [{ top: 900, bottom: 990 }, { top: 1010, bottom: 1100 }];
    expect(planPageBreaks(blocks, 1500, 1000)).toEqual([1000, 1500]);
  });

  it("moves the cut above a text line that would be split", () => {
    const blocks = [{ top: 980, bottom: 1020 }];
    expect(planPageBreaks(blocks, 1500, 1000)).toEqual([980, 1500]);
  });

  it("handles nested blocks (card containing a line)", () => {
    const blocks = [
      { top: 940, bottom: 1060 }, // card
      { top: 990, bottom: 1010 }, // line inside the card
    ];
    expect(planPageBreaks(blocks, 1500, 1000)).toEqual([940, 1500]);
  });

  it("does not shorten a page below minFill for a giant block", () => {
    const blocks = [{ top: 100, bottom: 1400 }];
    const breaks = planPageBreaks(blocks, 2500, 1000);
    expect(breaks[0]).toBe(1000);
    expect(breaks[breaks.length - 1]).toBe(2500);
  });

  it("keeps an exactly one-page CV on one page even with margins", () => {
    expect(planPageBreaks([], 1000, 1000, { bottomMargin: 30, nextPageHeight: 970 })).toEqual([1000]);
  });

  it("applies bottom margin and shorter continuation pages", () => {
    const breaks = planPageBreaks([], 2500, 1000, { bottomMargin: 50, nextPageHeight: 950 });
    // page 1 usable 950, page 2 usable 900, remainder fits in 950
    expect(breaks).toEqual([950, 1850, 2500]);
  });

  it("produces multiple pages for long content", () => {
    const lines = Array.from({ length: 150 }, (_, i) => ({ top: i * 20 + 5, bottom: i * 20 + 19 }));
    const breaks = planPageBreaks(lines, 3000, 1000);
    expect(breaks.length).toBe(3);
    for (const b of breaks.slice(0, -1)) {
      // never inside a line
      expect(lines.some((l) => l.top < b && l.bottom > b)).toBe(false);
    }
  });
});
