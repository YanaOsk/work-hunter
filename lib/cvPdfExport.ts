// Browser-only: renders a CV preview element to a multi-page A4 PDF without
// cutting text lines in half. See planPageBreaks for the slicing logic.

import { planPageBreaks, type Block } from "./cvPdfPaging";

const A4_W_MM = 210;
const A4_H_MM = 297;
/** Top/bottom breathing room (CSS px at preview size) on continued pages. */
const MARGIN_PX = 26;

function collectBlocks(root: HTMLElement, pageH: number): Block[] {
  const base = root.getBoundingClientRect().top;
  const blocks: Block[] = [];
  const push = (top: number, bottom: number) => blocks.push({ top: top - base, bottom: bottom - base });

  // Every rendered line of text.
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (!n.textContent?.trim()) continue;
    range.selectNodeContents(n);
    for (const r of Array.from(range.getClientRects())) {
      if (r.height > 0 && r.height < pageH * 0.5) push(r.top, r.bottom);
    }
  }
  // Images / icons and entries that should move to the next page as a unit.
  root.querySelectorAll<HTMLElement>("img, [data-cv-keep]").forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.height > 0 && r.height < pageH * 0.45) push(r.top, r.bottom);
  });
  // Keep a section heading together with the start of its content.
  root.querySelectorAll<HTMLElement>("[data-cv-head]").forEach((el) => {
    const r = el.getBoundingClientRect();
    push(r.top, r.bottom + 46);
  });
  return blocks;
}

/** Only the @font-face rules for families actually used inside `root`. */
function filterFontCss(css: string, root: HTMLElement): string {
  const used = new Set<string>();
  const add = (el: Element) => {
    for (const fam of getComputedStyle(el).fontFamily.split(",")) {
      const name = fam.trim().replace(/^["']|["']$/g, "");
      if (name) used.add(name.toLowerCase());
    }
  };
  add(root);
  root.querySelectorAll("*").forEach(add);
  return (css.match(/@font-face\s*{[^}]*}/g) ?? [])
    .filter((rule) => {
      const fam = /font-family:\s*["']?([^;"']+)["']?/i.exec(rule)?.[1]?.trim().toLowerCase();
      return !!fam && used.has(fam);
    })
    .join("\n");
}

/**
 * html-to-image copies computed styles. When `cssText` is empty (Chrome) it
 * falls back to a per-property copy that also shrinks every font-size to
 * floor(px) - 0.1 — text then sits higher than in the live layout and the
 * planned page breaks no longer line up. While capturing, hand it a computed
 * style whose cssText is filled in, so styles are copied exactly.
 */
async function withExactComputedStyles<T>(fn: () => Promise<T>): Promise<T> {
  const original = window.getComputedStyle;
  window.getComputedStyle = function (el: Element, pseudo?: string | null) {
    const cs = original.call(window, el, pseudo);
    if (cs.cssText) return cs;
    return new Proxy(cs, {
      get(target, prop) {
        if (prop === "cssText") {
          let text = "";
          for (let i = 0; i < target.length; i++) {
            const name = target[i];
            text += `${name}:${target.getPropertyValue(name)};`;
          }
          return text;
        }
        const v = Reflect.get(target, prop, target);
        return typeof v === "function" ? v.bind(target) : v;
      },
    });
  } as typeof window.getComputedStyle;
  try {
    return await fn();
  } finally {
    window.getComputedStyle = original;
  }
}

export async function renderCvPdf(target: HTMLElement, opts: { onPage?: (jpegDataUrl: string) => void } = {}) {
  const [{ toCanvas, getFontEmbedCSS }, { jsPDF }] = await Promise.all([import("html-to-image"), import("jspdf")]);
  if (document.fonts?.ready) await document.fonts.ready;

  const rect = target.getBoundingClientRect();
  const cssW = rect.width;
  const pageH = cssW * (A4_H_MM / A4_W_MM);
  const blocks = collectBlocks(target, pageH);

  const fontEmbedCSS = filterFontCss(await getFontEmbedCSS(target), target);
  const renderOpts = {
    backgroundColor: "#ffffff",
    fontEmbedCSS,
    style: { borderRadius: "0", boxShadow: "none" },
  };
  const canvas = await withExactComputedStyles(() => toCanvas(target, { ...renderOpts, pixelRatio: 2 }));
  if (canvas.width === 0 || canvas.height === 0) throw new Error("Canvas is empty");

  const k = canvas.width / cssW; // canvas px per CSS px
  const totalH = canvas.height / k;
  const breaks = planPageBreaks(blocks, totalH, pageH, {
    nextPageHeight: pageH - MARGIN_PX,
    bottomMargin: MARGIN_PX,
  });

  const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageCanvas = document.createElement("canvas");
  pageCanvas.width = canvas.width;
  pageCanvas.height = Math.round(pageH * k);
  const ctx = pageCanvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D unavailable");

  let start = 0;
  breaks.forEach((end, i) => {
    const topPad = i === 0 ? 0 : MARGIN_PX;
    const sy = Math.round(start * k);
    const sh = Math.max(1, Math.round(end * k) - sy);
    const dy = Math.round(topPad * k);
    const W = pageCanvas.width;
    const H = pageCanvas.height;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, W, H);
    // Continue column backgrounds (sidebars etc.) into the margins by
    // stretching the pixel row just above each cut (a gap between blocks, so
    // it carries only background colours, never text).
    if (dy > 0) ctx.drawImage(canvas, 0, Math.max(0, sy - 3), W, 1, 0, 0, W, dy);
    ctx.drawImage(canvas, 0, sy, W, sh, 0, dy, W, sh);
    const filled = dy + sh;
    if (filled < H) ctx.drawImage(canvas, 0, Math.max(sy, sy + sh - 3), W, 1, 0, filled, W, H - filled);

    if (i > 0) pdf.addPage();
    const jpeg = pageCanvas.toDataURL("image/jpeg", 0.95);
    pdf.addImage(jpeg, "JPEG", 0, 0, A4_W_MM, A4_H_MM);
    opts.onPage?.(jpeg);
    start = end;
  });

  return pdf;
}
