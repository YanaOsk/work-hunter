"use client";

import { useState, useRef, useEffect, DragEvent } from "react";
import { useSession } from "next-auth/react";
import { UserProfile } from "@/lib/types";
import { useLanguage } from "./LanguageProvider";
import { t } from "@/lib/i18n";
import { DEFAULT_ADVISOR_ID, getAdvisorState } from "@/lib/advisorState";
import ConceptRobot from "./home/ConceptRobot";
import FaqSection from "./FaqSection";
import SiteFooter from "./SiteFooter";

interface Props {
  onComplete: (profile: UserProfile, hadFile: boolean) => void;
}

export default function UploadPhase({ onComplete }: Props) {
  const { lang } = useLanguage();
  const tx = t[lang];
  const he = lang === "he";
  const { data: session } = useSession();
  const [freeText, setFreeText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [advisorProfile, setAdvisorProfile] = useState<UserProfile | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const profileId = session?.user?.id ?? DEFAULT_ADVISOR_ID;
    const state = getAdvisorState(profileId);
    if (state?.diagnosis && state.userProfile.parsedData?.name) {
      setAdvisorProfile(state.userProfile);
    }
  }, [session?.user?.id]);

  const isAccepted = (f: File) =>
    f.type === "application/pdf" ||
    f.type.includes("word") ||
    f.type === "application/rtf" ||
    f.type === "text/rtf" ||
    /\.(docx?|rtf|pdf)$/i.test(f.name);

  const handleDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const dropped = e.dataTransfer.files[0];
    if (dropped && isAccepted(dropped)) setFile(dropped);
  };

  const handleSubmit = async () => {
    if (!freeText.trim() && !file) {
      setError(tx.pleaseAdd);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const formData = new FormData();
      if (file) formData.append("file", file);
      if (freeText) formData.append("freeText", freeText);
      formData.append("lang", lang);
      const res = await fetch("/api/parse-cv", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `Server error ${res.status}`);
      onComplete(data as UserProfile, !!file);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="whp min-h-screen flex flex-col" style={{ background: "#F7F5FD" }}>
      <section className="whp-band violet">
        <div className="inner">
          <div>
            <p className="whp-k"><span className="num">3</span>{he ? "הסקאוט, הרובוט שלנו" : "Scout, our robot"}</p>
            <h1>{he ? "היי! אני הסקאוט" : "Hey! I'm Scout"}</h1>
            <p className="lead">
              {he
                ? "ספרו לי על עצמכם, ואני אסרוק בשבילכם את כל אתרי הדרושים ואביא את המשרות שמתאימות בדיוק לתנאים שלכם."
                : "Tell me about yourself and I'll scan every job board for the jobs that fit your terms."}
            </p>
          </div>
          <div className="art"><ConceptRobot className="bot" /></div>
        </div>
      </section>

      <div className="whp-wrap whp-lift w-full flex-1 pb-12">
        <div className="whp-card max-w-3xl mx-auto space-y-6">
          {advisorProfile && (
            <div className="whp-tip flex items-center gap-3">
              <span className="text-2xl flex-shrink-0" aria-hidden>🎯</span>
              <div className="flex-1 min-w-0">
                <p className="font-bold">{tx.scoutAdvisorBanner}</p>
                <p className="text-sm opacity-70 truncate">{advisorProfile.parsedData?.name}</p>
              </div>
              <button onClick={() => onComplete(advisorProfile, false)} className="whp-btn dark" style={{ minHeight: 44, padding: "0 16px", fontSize: ".95rem" }}>
                {tx.scoutAdvisorImport}
              </button>
            </div>
          )}

          <div>
            <label className="whp-label" htmlFor="scout-free">{tx.tellMe}</label>
            <textarea id="scout-free" value={freeText} onChange={(e) => setFreeText(e.target.value)} placeholder={tx.uploadPlaceholder} rows={4} className="whp-input" />
          </div>

          <p className="whp-or">{tx.orUpload}</p>

          <div
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`whp-drop ${dragging ? "on" : ""}`}
          >
            <input ref={fileInputRef} type="file" accept=".pdf,.doc,.docx,.rtf" className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f && isAccepted(f)) setFile(f); }} />
            {file ? (
              <div className="flex items-center justify-center gap-2 font-bold" style={{ color: "#4327A8" }}>
                <span aria-hidden>✓</span>
                <span>{file.name}</span>
                <button onClick={(e) => { e.stopPropagation(); setFile(null); }} className="opacity-60 hover:opacity-100 ms-2" aria-label="הסרה">✕</button>
              </div>
            ) : (
              <>
                <div className="text-4xl mb-2" aria-hidden>📄</div>
                <p className="font-semibold">{tx.dropPdf}</p>
              </>
            )}
          </div>

          <p className="whp-note">{tx.privacy}</p>

          {error && <div className="whp-err">{error}</div>}

          <button onClick={handleSubmit} disabled={loading} className="whp-btn block">
            {loading ? (
              <>
                <svg className="animate-spin w-5 h-5" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                {tx.analyzing}
              </>
            ) : <>🔎 {tx.startSearch}</>}
          </button>
        </div>
      </div>
      <FaqSection />
      <SiteFooter />
    </div>
  );
}
