import type { Metadata } from "next";
import { Suspense } from "react";
import LibraryLanding from "@/components/library/LibraryLanding";

export const metadata: Metadata = {
  title: "ספריית המדריכים | Work Hunter",
  description: "27 מדריכים מעוצבים לחיפוש עבודה, קורות חיים, ראיונות, הייטק ובינה מלאכותית. עם סרטונים, מצגות ו-265 משימות מעשיות.",
};

export default function LibraryPage() {
  return (
    <Suspense fallback={<div className="min-h-screen" style={{ background: "var(--background)" }} />}>
      <LibraryLanding />
    </Suspense>
  );
}
