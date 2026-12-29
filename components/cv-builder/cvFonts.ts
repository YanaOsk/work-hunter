// Fonts used only by the CV templates. All support Hebrew + Latin.
// preload:false keeps them off every page's critical path; they load when a
// template that uses them is rendered (the PDF export waits for document.fonts).
// קבצים מקומיים: הורדה מגוגל בזמן הבנייה הפילה פריסה (29.12.2026).
import localFont from "next/font/local";

const rubik = localFont({ src: "../../app/fonts/cv-rubik.woff2", weight: "300 900", variable: "--cv-rubik", preload: false, display: "swap", adjustFontFallback: false });
const assistant = localFont({ src: "../../app/fonts/cv-assistant.woff2", weight: "200 800", variable: "--cv-assistant", preload: false, display: "swap", adjustFontFallback: false });
const frank = localFont({ src: "../../app/fonts/cv-frank.woff2", weight: "300 900", variable: "--cv-frank", preload: false, display: "swap", adjustFontFallback: false });
const plex = localFont({
  src: [
    { path: "../../app/fonts/cv-plex-light.woff2", weight: "300" },
    { path: "../../app/fonts/cv-plex-regular.woff2", weight: "400" },
    { path: "../../app/fonts/cv-plex-medium.woff2", weight: "500" },
    { path: "../../app/fonts/cv-plex-semibold.woff2", weight: "600" },
    { path: "../../app/fonts/cv-plex-bold.woff2", weight: "700" },
  ],
  variable: "--cv-plex", preload: false, display: "swap", adjustFontFallback: false,
});
const secular = localFont({ src: "../../app/fonts/cv-secular.woff2", weight: "400", variable: "--cv-secular", preload: false, display: "swap", adjustFontFallback: false });
const bellefair = localFont({ src: "../../app/fonts/cv-bellefair.woff2", weight: "400", variable: "--cv-bellefair", preload: false, display: "swap", adjustFontFallback: false });

export const cvFontVars = [rubik, assistant, frank, plex, secular, bellefair].map((f) => f.variable).join(" ");

export const FONT = {
  rubik: "var(--cv-rubik), 'Segoe UI', Arial, sans-serif",
  assistant: "var(--cv-assistant), 'Segoe UI', Arial, sans-serif",
  frank: "var(--cv-frank), 'David', Georgia, serif",
  plex: "var(--cv-plex), 'Segoe UI', Arial, sans-serif",
  secular: "var(--cv-secular), var(--cv-rubik), Arial, sans-serif",
  bellefair: "var(--cv-bellefair), var(--cv-frank), Georgia, serif",
  // Mono fonts have no Hebrew glyphs — Hebrew falls through to Plex, not Courier.
  mono: "var(--font-geist-mono), Consolas, var(--cv-plex), monospace",
  arial: "Arial, Helvetica, 'Segoe UI', sans-serif",
} as const;
