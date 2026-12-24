// Page-break planning for the CV PDF export.
//
// The preview is rendered to one tall canvas and then sliced into A4 pages.
// Slicing at fixed multiples of the page height cuts lines of text in half,
// so instead we collect the vertical extents of every "unbreakable" thing
// (each rendered text line, images, entries marked with data-cv-keep) and move
// each cut up to the nearest gap between them.

export interface Block {
  top: number;
  bottom: number;
}

export interface PagingOptions {
  /** fraction of the usable height a page may never shrink below (default 0.6) */
  minFill?: number;
  /** content height of pages after the first (e.g. page minus a top margin) */
  nextPageHeight?: number;
  /** space to keep free at the bottom of every page that is not the last */
  bottomMargin?: number;
}

/**
 * Returns the y positions (in the same units as `blocks`) where each page
 * should end. The last value is always `totalHeight`.
 */
export function planPageBreaks(
  blocks: Block[],
  totalHeight: number,
  pageHeight: number,
  minFillOrOpts: number | PagingOptions = 0.6,
): number[] {
  const opts: PagingOptions = typeof minFillOrOpts === "number" ? { minFill: minFillOrOpts } : minFillOrOpts;
  const minFill = opts.minFill ?? 0.6;
  const nextH = opts.nextPageHeight ?? pageHeight;
  const bottom = opts.bottomMargin ?? 0;
  if (pageHeight <= 0 || totalHeight <= 0) return [Math.max(0, totalHeight)];

  const sorted = blocks
    .filter((b) => b.bottom > b.top)
    .sort((a, b) => a.top - b.top);

  const breaks: number[] = [];
  let start = 0;
  // Hard cap to avoid any chance of an infinite loop on bad input.
  for (let page = 0; page < 200; page++) {
    const full = page === 0 ? pageHeight : nextH;
    // The last page may use its full height (no bottom margin needed).
    if (totalHeight - start <= full + 1) break;
    const usable = Math.max(1, full - bottom);
    const ideal = start + usable;
    const floor = start + usable * minFill;
    let cut = ideal;
    // Move the cut above any block that straddles it; repeat because moving
    // up can land inside another (e.g. an entry containing lines).
    for (let i = 0; i < 50; i++) {
      let moved = false;
      for (const b of sorted) {
        if (b.top >= cut) break;
        if (b.top < cut - 0.5 && b.bottom > cut + 0.5 && b.top >= floor) {
          cut = b.top;
          moved = true;
        }
      }
      if (!moved) break;
    }
    breaks.push(cut);
    start = cut;
  }
  breaks.push(totalHeight);
  return breaks;
}
