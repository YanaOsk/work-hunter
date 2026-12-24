// Fonts used only by the CV templates. All support Hebrew + Latin.
// preload:false keeps them off every page's critical path; they load when a
// template that uses them is rendered (the PDF export waits for document.fonts).
import { Rubik, Assistant, Frank_Ruhl_Libre, IBM_Plex_Sans_Hebrew, Secular_One, Bellefair } from "next/font/google";

const rubik = Rubik({ subsets: ["hebrew", "latin"], weight: ["400", "500", "700", "800"], variable: "--cv-rubik", preload: false, display: "swap" });
const assistant = Assistant({ subsets: ["hebrew", "latin"], weight: ["300", "400", "600", "700"], variable: "--cv-assistant", preload: false, display: "swap" });
const frank = Frank_Ruhl_Libre({ subsets: ["hebrew", "latin"], weight: ["400", "500", "700"], variable: "--cv-frank", preload: false, display: "swap" });
const plex = IBM_Plex_Sans_Hebrew({ subsets: ["hebrew", "latin"], weight: ["300", "400", "500", "600", "700"], variable: "--cv-plex", preload: false, display: "swap" });
const secular = Secular_One({ subsets: ["hebrew", "latin"], weight: ["400"], variable: "--cv-secular", preload: false, display: "swap" });
const bellefair = Bellefair({ subsets: ["hebrew", "latin"], weight: ["400"], variable: "--cv-bellefair", preload: false, display: "swap" });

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
