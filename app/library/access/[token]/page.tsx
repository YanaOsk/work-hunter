import type { Metadata } from "next";
import Link from "next/link";
import { getPaidBuyerByToken, libraryFileUrl, LIBRARY_CATALOG } from "@/lib/library";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "ספריית המדריכים שלי | Work Hunter", robots: { index: false, follow: false } };

const SECTION_ORDER = ["חיפוש עבודה", "לכל התחומים", "קריירה וזכויות", "הייטק ובינה מלאכותית"];

export default async function LibraryAccessPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const buyer = await getPaidBuyerByToken(token).catch(() => null);

  if (!buyer) {
    return (
      <div className="wh-acc min-h-screen flex items-center justify-center px-4" dir="rtl" style={{ background: "var(--acc-bg)" }}>
        <div className="acc-panel rounded-3xl p-8 max-w-md text-center">
          <h1 className="acc-text text-xl font-extrabold">הקישור לא תקין</h1>
          <p className="acc-muted text-sm mt-2">בדקו שהעתקתם את כל הקישור מהמייל. עוד לא רכשתם? <Link href="/library" className="underline font-semibold">לספריית המדריכים</Link></p>
        </div>
      </div>
    );
  }

  const first = buyer.name.split(" ")[0];
  const T = LIBRARY_CATALOG.totals;
  return (
    <div className="wh-acc min-h-screen px-4 py-10" dir="rtl" style={{ background: "var(--acc-bg)" }}>
      <div className="max-w-3xl mx-auto">
        <header className="text-center mb-8">
          <h1 className="acc-text text-2xl sm:text-4xl font-extrabold tracking-[-0.02em]">{first ? `${first}, ` : ""}ברוכים הבאים לספרייה<span style={{ color: "#E0B42A" }}>.</span></h1>
          <p className="acc-muted text-sm sm:text-base mt-2">{T.guides} מדריכים, {T.videos} סרטונים, {T.guides} מצגות ו-{T.tasks} משימות. הקישור הזה אישי, שמרו אותו.</p>
        </header>
        <div className="flex flex-col gap-9">
          {SECTION_ORDER.map((s) => {
            const guides = LIBRARY_CATALOG.guides.filter((g) => g.section === s);
            if (!guides.length) return null;
            return (
              <section key={s}>
                <h2 className="acc-text text-lg font-extrabold mb-3">{s}</h2>
                <div className="flex flex-col gap-2.5">
                  {guides.map((g) => {
                    const pdf = libraryFileUrl("pdf", g.id), slides = libraryFileUrl("slides", g.id), video = libraryFileUrl("video", g.id);
                    return (
                      <div key={g.id} className="acc-panel rounded-2xl p-4">
                        <div className="flex items-start gap-3">
                          <span className="text-2xl leading-none" aria-hidden>{g.emoji}</span>
                          <div className="min-w-0">
                            <p className="acc-text font-bold">{g.title}</p>
                            <p className="acc-muted text-sm mt-0.5">{g.subtitle}</p>
                          </div>
                        </div>
                        <div className="grid grid-cols-3 gap-2 mt-3">
                          <FileBtn href={pdf} label="📄 המדריך" primary />
                          <FileBtn href={video} label="🎬 סרטון" />
                          <FileBtn href={slides} label="🖼️ מצגת" />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
        <p className="acc-faint text-xs text-center mt-10">המשימות נמצאות בסוף כל מדריך. אפשר להקליד בהן ישר בקובץ, או להדפיס.</p>
      </div>
    </div>
  );
}

function FileBtn({ href, label, primary }: { href: string | null; label: string; primary?: boolean }) {
  if (!href) return <span className="text-center text-sm rounded-xl py-2.5 acc-faint" style={{ border: "1px dashed var(--acc-border)" }}>בקרוב</span>;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer"
      className="text-center text-sm font-bold rounded-xl py-2.5 transition hover:brightness-95"
      style={primary ? { background: "#F5CF47", color: "#1F1B10" } : { background: "var(--acc-panel-2)", border: "1px solid var(--acc-border)", color: "var(--acc-text)" }}>
      {label}
    </a>
  );
}
