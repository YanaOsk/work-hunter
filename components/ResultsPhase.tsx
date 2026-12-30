"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { JobResult, UserProfile, EntryPathResult } from "@/lib/types";
import JobCard from "./JobCard";
import { useLanguage } from "./LanguageProvider";
import { t } from "@/lib/i18n";
import {
  addApplication,
  getApplications,
  isJobSaved,
  mergeWithServer,
  removeApplication,
  updateApplicationStatus,
} from "@/lib/applicationTracker";
import { DEFAULT_ADVISOR_ID } from "@/lib/advisorState";
import SubscriptionModal from "./SubscriptionModal";
import ScoutGate from "./ScoutGate";
import { FirstSteps, WeeklyJobs } from "./SubscriberStart";
import { gateFacts, gateLines } from "@/lib/gateFacts";
import { SCOUT_CREDIT_JOBS } from "@/lib/plans";

interface Props {
  jobs: JobResult[];
  entryPath?: EntryPathResult | null;
  userProfile: UserProfile;
  demoMode: boolean;
  isSubscribed?: boolean;
  isStreaming?: boolean;
  /** חזרו עכשיו מהתשלום */
  justPaid?: boolean;
  /** החיפוש נכשל (להבדיל מחיפוש תקין שלא מצא כלום) */
  searchError?: string | null;
  onReset: () => void;
  onRefine?: () => void;
  onFindSimilar?: (job: JobResult) => void;
}

type SortKey = "score" | "date";
type JobTypeFilter = "all" | "part-time" | "freelance" | "contract";

function parseSalaryMin(range: string | undefined): number | null {
  if (!range) return null;
  const clean = range.replace(/[,\s₪$]/g, "");
  const match = clean.match(/(\d+(?:\.\d+)?)([kK])?/);
  if (!match) return null;
  let val = parseFloat(match[1]);
  if (match[2]) val *= 1000;
  // If value < 1000 it's likely in thousands already (e.g. "18" → 18000)
  if (val < 1000) val *= 1000;
  return val;
}

function detectJobType(title: string, description: string): "part-time" | "freelance" | "contract" | null {
  const text = (title + " " + (description ?? "")).toLowerCase();
  if (/משרה חלקית|part[\s-]time|חלקי\b/.test(text)) return "part-time";
  if (/פרילנס|freelance/.test(text)) return "freelance";
  if (/\bארעי|\bזמני|temporary|\bcontract\b|קבלני/.test(text)) return "contract";
  return null;
}

function EmailModal({
  jobs,
  lang,
  onClose,
}: {
  jobs: JobResult[];
  lang: string;
  onClose: () => void;
}) {
  const tx = t[lang as keyof typeof t];
  const { data: session } = useSession();
  const [email, setEmail] = useState(session?.user?.email ?? "");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");

  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, []);

  const send = async () => {
    if (!email.trim()) return;
    setStatus("sending");
    try {
      const res = await fetch("/api/scout/send-results", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ toEmail: email.trim(), jobs, lang }),
      });
      setStatus(res.ok ? "sent" : "error");
    } catch {
      setStatus("error");
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-0 md:p-4"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full md:max-w-sm bg-slate-900 border border-white/15 rounded-t-3xl md:rounded-3xl p-6 shadow-2xl">
        <button onClick={onClose} className="absolute top-4 end-4 text-white/40 hover:text-white transition">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
        <h2 className="text-white font-bold text-base mb-1">{tx.scoutEmailTitle}</h2>
        <p className="text-white/50 text-xs mb-4">
          {lang === "he"
            ? `שולח ${jobs.length} משרות לתיבת הדואר שלכם`
            : `Sending ${jobs.length} jobs to your inbox`}
        </p>
        {status === "sent" ? (
          <p className="text-emerald-400 text-sm text-center py-4">{tx.scoutEmailSent}</p>
        ) : (
          <>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={tx.scoutEmailInput}
              className="w-full bg-white/5 border border-white/20 rounded-xl px-4 py-3 text-white placeholder-white/30 focus:outline-none focus:border-purple-500 text-sm mb-3"
            />
            {status === "error" && (
              <p className="text-rose-400 text-xs mb-2">{tx.scoutEmailFailed}</p>
            )}
            <button
              onClick={send}
              disabled={!email.trim() || status === "sending"}
              className="w-full bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white font-semibold py-3 rounded-xl transition flex items-center justify-center gap-2 text-sm"
            >
              {status === "sending" ? (
                <>
                  <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  {tx.scoutEmailSending}
                </>
              ) : tx.scoutEmailSend}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export default function ResultsPhase({
  jobs,
  entryPath,
  userProfile,
  demoMode,
  isSubscribed = false,
  isStreaming = false,
  searchError = null,
  justPaid = false,
  onReset,
  onRefine,
  onFindSimilar,
}: Props) {
  const { lang } = useLanguage();
  const tx = t[lang];
  const { data: session } = useSession();
  const profileId = session?.user?.id ?? DEFAULT_ADVISOR_ID;
  const [filterRemote, setFilterRemote] = useState(false);
  const [filterMinScore, setFilterMinScore] = useState(0);
  const [filterSaved, setFilterSaved] = useState(false);
  const [filterLocation, setFilterLocation] = useState("all");
  const [filterJobType, setFilterJobType] = useState<JobTypeFilter>("all");
  const [filterMinSalary, setFilterMinSalary] = useState(0);
  const [sortKey, setSortKey] = useState<SortKey>("score");
  const [savedIds, setSavedIds] = useState<Set<string>>(() => new Set());
  const [showEmail, setShowEmail] = useState(false);
  const [showSubModal, setShowSubModal] = useState(false);
  // One-time Scout credits: open up to SCOUT_CREDIT_JOBS jobs for this search
  const [scoutCredits, setScoutCredits] = useState(0);
  const [unlockedNow, setUnlockedNow] = useState(false);
  const [unlocking, setUnlocking] = useState(false);
  const unlockKey = jobs.length ? "wh_credit_unlock:" + jobs.slice(0, 3).map((j) => j.id).join("|") : "";

  useEffect(() => {
    if (isSubscribed || !session?.user?.email) return;
    fetch("/api/credits").then((r) => r.json()).then((d) => setScoutCredits(Number(d?.scout) || 0)).catch(() => {});
  }, [isSubscribed, session?.user?.email]);

  // A search opened earlier with a credit stays open on reload (no second charge)
  const unlockedBefore = useMemo(() => {
    if (!unlockKey || typeof window === "undefined") return false;
    try { return !!sessionStorage.getItem(unlockKey); } catch { return false; }
  }, [unlockKey]);
  const creditUnlocked = unlockedNow || unlockedBefore;

  const unlockWithCredit = async () => {
    setUnlocking(true);
    try {
      const res = await fetch("/api/credits", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ use: "scout" }) });
      const d = await res.json().catch(() => ({}));
      if (res.ok) {
        setUnlockedNow(true);
        setScoutCredits(Number(d?.scout) || 0);
        try { if (unlockKey) sessionStorage.setItem(unlockKey, "1"); } catch {}
      }
    } finally {
      setUnlocking(false);
    }
  };

  useEffect(() => {
    const show = () => setSavedIds(new Set(getApplications(profileId).map((a) => a.id)));
    show();
    mergeWithServer(profileId).then(show);
  }, [profileId]);

  const toggleSave = (job: JobResult) => {
    setSavedIds((prev) => {
      const next = new Set(prev);
      if (next.has(job.id)) {
        removeApplication(profileId, job.id);
        next.delete(job.id);
      } else {
        addApplication(profileId, job);
        next.add(job.id);
      }
      return next;
    });
  };

  const handleMarkApplied = (job: JobResult) => {
    if (!isJobSaved(profileId, job.id)) {
      addApplication(profileId, job);
    }
    updateApplicationStatus(profileId, job.id, "applied");
    setSavedIds((prev) => new Set([...prev, job.id]));
  };

  const uniqueLocations = useMemo(() => {
    const locs = [...new Set(jobs.map((j) => j.location).filter((l) => l && l !== "ראה מודעה"))].sort();
    return locs;
  }, [jobs]);

  // Deduplicate by title+company, keeping the highest-scoring result
  const deduped = useMemo(() => {
    const seen = new Map<string, JobResult>();
    for (const j of jobs) {
      const key = `${j.title.toLowerCase().trim()}|${j.company.toLowerCase().trim()}`;
      const existing = seen.get(key);
      if (!existing || j.matchScore > existing.matchScore) seen.set(key, j);
    }
    return [...seen.values()];
  }, [jobs]);

  const filtered = useMemo(() => {
    let list = deduped.filter((j) => {
      if (filterRemote && !j.isRemote) return false;
      if (j.matchScore < filterMinScore) return false;
      if (filterSaved && !savedIds.has(j.id)) return false;
      if (filterLocation !== "all" && j.location !== filterLocation) return false;
      if (filterJobType !== "all" && detectJobType(j.title, j.description) !== filterJobType) return false;
      if (filterMinSalary > 0) {
        const salMin = parseSalaryMin(j.salaryRange);
        if (salMin !== null && salMin < filterMinSalary) return false;
      }
      return true;
    });
    if (sortKey === "date") {
      list = [...list].sort((a, b) => {
        if (!a.postedDate && !b.postedDate) return 0;
        if (!a.postedDate) return 1;
        if (!b.postedDate) return -1;
        return new Date(b.postedDate).getTime() - new Date(a.postedDate).getTime();
      });
    }
    return list;
  }, [deduped, filterRemote, filterMinScore, filterSaved, filterLocation, filterJobType, filterMinSalary, sortKey, savedIds]);

  // בלי מנוי (או שיחת סקאוט שנקנתה) לא מוצגת אף משרה, גם לא תוך כדי החיפוש (יאנה, 29.12.2026)
  const locked = !isSubscribed && !demoMode && !creditUnlocked;
  const shownLimit = SCOUT_CREDIT_JOBS;
  const showPaywall = !isSubscribed && !demoMode && !isStreaming && filtered.length > shownLimit;
  const visibleJobs = showPaywall ? filtered.slice(0, shownLimit) : filtered;
  const hiddenCount = showPaywall ? filtered.length - shownLimit : 0;
  const savedCount = savedIds.size;
  const userSkills = userProfile?.parsedData?.skills ?? [];
  const profile = userProfile.parsedData;

  const jobsWithSalary = useMemo(() => deduped.filter((j) => parseSalaryMin(j.salaryRange) !== null).length, [deduped]);
  const activeFilterCount = [filterRemote, filterMinScore > 0, filterSaved, filterLocation !== "all", filterJobType !== "all", filterMinSalary > 0].filter(Boolean).length;

  if (entryPath && jobs.length === 0 && !isStreaming) {
    return (
      <div style={{ background: "var(--background)" }} className="min-h-screen ">
        <div className="whp-toolbar border-b border-white/10 bg-white/5 backdrop-blur-sm sticky top-0 z-10">
          <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
            <h1 className="text-white font-bold text-sm sm:text-base">מסלול כניסה לתחום</h1>
            <div className="flex items-center gap-2">
              {onRefine && (
                <button onClick={onRefine} className="text-purple-300 hover:text-purple-200 text-xs border border-purple-500/30 hover:border-purple-500/60 bg-purple-500/10 px-2.5 py-1.5 rounded-xl transition">
                  שנה חיפוש
                </button>
              )}
              <button onClick={onReset} className="text-white/50 hover:text-white text-xs border border-white/15 hover:border-white/30 px-2.5 py-1.5 rounded-xl transition">
                התחל מחדש
              </button>
            </div>
          </div>
        </div>

        <div className="max-w-2xl mx-auto px-4 py-10">
          <div className="mb-8 p-5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-sm leading-relaxed">
            {entryPath.message}
          </div>

          <div className="flex flex-wrap gap-3 mb-8">
            <span className="inline-flex items-center gap-1.5 text-xs bg-white/5 border border-white/15 text-white/70 px-3 py-1.5 rounded-full">
              <svg className="w-3.5 h-3.5 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              נדרש: {entryPath.trainingBarrier}
            </span>
            <span className="inline-flex items-center gap-1.5 text-xs bg-purple-500/10 border border-purple-500/30 text-purple-300 px-3 py-1.5 rounded-full">
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              זמן כניסה משוער: {entryPath.entryTimeMonths} חודשים
            </span>
          </div>

          <h2 className="text-white font-semibold text-base mb-4">3 המקומות הטובים ביותר ללמוד:</h2>

          <div className="grid gap-4">
            {entryPath.institutions.map((inst, i) => (
              <a
                key={i}
                href={inst.url}
                target="_blank"
                rel="noopener noreferrer"
                className="block p-5 rounded-2xl bg-white/5 border border-white/10 hover:border-purple-500/40 hover:bg-white/8 transition-all group"
              >
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div>
                    <p className="text-white font-medium text-sm group-hover:text-purple-300 transition">{inst.name}</p>
                    <p className="text-purple-300 text-xs mt-0.5">{inst.courseName}</p>
                  </div>
                  <svg className="w-4 h-4 text-white/30 group-hover:text-purple-400 flex-shrink-0 mt-0.5 transition" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                  </svg>
                </div>
                <p className="text-white/50 text-xs mb-3 leading-relaxed">{inst.description}</p>
                <div className="flex flex-wrap gap-2">
                  {inst.duration !== "ליצירת קשר לפרטים" && (
                    <span className="text-xs bg-white/5 border border-white/10 text-white/60 px-2.5 py-1 rounded-full">
                      משך: {inst.duration}
                    </span>
                  )}
                  {inst.estimatedCost !== "ליצירת קשר לפרטים" && (
                    <span className="text-xs bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 px-2.5 py-1 rounded-full">
                      עלות: {inst.estimatedCost}
                    </span>
                  )}
                  {(inst.duration === "ליצירת קשר לפרטים" || inst.estimatedCost === "ליצירת קשר לפרטים") && (
                    <span className="text-xs bg-white/5 border border-white/10 text-white/40 px-2.5 py-1 rounded-full">
                      לפרטים ומחירים — לחץ לאתר
                    </span>
                  )}
                </div>
              </a>
            ))}

            {entryPath.institutions.length === 0 && (
              <p className="text-white/40 text-sm text-center py-8">לא נמצאו פרטי מוסדות — נסה לחפש בגוגל "{entryPath.trainingBarrier} ישראל"</p>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ background: "var(--background)" }} className="min-h-screen ">
      <div className="whp-toolbar border-b border-white/10 bg-white/5 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-white font-bold text-sm sm:text-lg truncate flex items-center gap-2">
              {isStreaming && (
                <span className="w-2 h-2 rounded-full bg-purple-400 animate-pulse inline-block flex-shrink-0" />
              )}
              {deduped.length} {tx.jobsFound}
              {!isStreaming && deduped.length < jobs.length && (
                <span className="text-white/30 text-xs font-normal">({jobs.length - deduped.length} {lang === "he" ? "כפילויות הוסרו" : "dupes removed"})</span>
              )}
              {isStreaming ? "..." : (
                profile?.name && <span className="text-purple-400 hidden sm:inline"> — {profile.name}</span>
              )}
            </h1>
            <p className="text-white/40 text-xs">
              {isStreaming ? tx.streamingResults : tx.rankedBy}
            </p>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            {savedCount > 0 && (
              <Link
                href="/tracker"
                className="flex items-center gap-1.5 text-amber-300 hover:text-amber-200 text-xs border border-amber-500/30 hover:border-amber-500/60 bg-amber-500/10 px-2.5 py-1.5 rounded-xl transition"
              >
                <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                </svg>
                {savedCount}
              </Link>
            )}
            {!isStreaming && !locked && deduped.length > 0 && (
              <button
                onClick={() => setShowEmail(true)}
                className="text-white/50 hover:text-white/80 text-xs border border-white/15 hover:border-white/30 px-2.5 py-1.5 rounded-xl transition flex items-center gap-1"
                title={tx.scoutEmailResults}
              >
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
                <span className="hidden sm:inline">{tx.scoutEmailResults}</span>
              </button>
            )}
            {onRefine && !isStreaming && (
              <button
                onClick={onRefine}
                className="text-purple-300 hover:text-purple-200 text-xs border border-purple-500/30 hover:border-purple-500/60 bg-purple-500/10 px-2.5 py-1.5 rounded-xl transition flex items-center gap-1"
              >
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                </svg>
                <span className="hidden sm:inline">{tx.refineSearch}</span>
              </button>
            )}
            <button
              onClick={onReset}
              className="text-white/60 hover:text-white text-xs sm:text-sm flex items-center gap-1 transition"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              {tx.newSearch}
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-8">
        {demoMode && (
          <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-2xl px-4 py-3 mb-6 flex items-center gap-3">
            <span className="text-yellow-400 text-xl">⚡</span>
            <div>
              <p className="text-yellow-300 text-sm font-medium">{tx.demoMode}</p>
              <p className="text-yellow-300/70 text-xs">{tx.demoDesc}</p>
            </div>
          </div>
        )}

        {locked && jobs.length > 0 ? (
          <ScoutGate
            count={deduped.length}
            facts={gateLines(gateFacts(deduped, userProfile?.parsedData?.location), lang === "he")}
            searching={isStreaming}
            lang={lang}
            onChoose={() => {
              try { sessionStorage.setItem("wh_pending_jobs", JSON.stringify(jobs)); } catch {}
              setShowSubModal(true);
            }}
            credit={scoutCredits > 0 ? {
              label: lang === "he" ? "פתיחה עם שיחת הסקאוט שקניתם" : "Open with your Scout credit",
              busy: unlocking,
              onUse: unlockWithCredit,
            } : null}
          />
        ) : jobs.length === 0 && !isStreaming ? (
          <div className="text-center py-16 max-w-md mx-auto">
            <h2 className="text-white text-2xl font-bold">
              {searchError ? (lang === "he" ? "החיפוש לא הצליח הפעם" : "The search didn't go through") : (lang === "he" ? "לא מצאנו הפעם משרות שמתאימות" : "No matching jobs this time")}
            </h2>
            <p className="text-white/70 text-base mt-3">
              {searchError
                ? (lang === "he" ? "זו תקלה אצלנו, לא משהו שעשיתם. נסו שוב בעוד כמה דקות." : "This one is on us. Please try again in a few minutes.")
                : (lang === "he" ? "כדאי לספר לסקאוט על עוד תפקידים או אזורים, ולחפש שוב." : "Tell Scout about more roles or areas and search again.")}
            </p>
            <button type="button" onClick={onRefine ?? onReset} className="mt-6 min-h-12 px-8 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-semibold transition">
              {lang === "he" ? "חזרה לסקאוט" : "Back to Scout"}
            </button>
          </div>
        ) : (<>
        {isSubscribed && justPaid && <FirstSteps job={deduped.find((j) => savedIds.has(j.id)) ?? filtered[0]} saved={savedIds.size > 0} lang={lang} />}
        {isSubscribed && !isStreaming && <WeeklyJobs lang={lang} />}
        {/* Filters + sort row */}
        <div className="flex flex-wrap items-center gap-2 mb-6">
          <button
            onClick={() => setFilterRemote(!filterRemote)}
            className={`px-3 py-1.5 rounded-full text-sm transition-all ${
              filterRemote
                ? "bg-blue-500/30 border border-blue-500/50 text-blue-300"
                : "bg-white/5 border border-white/20 text-white/60 hover:border-white/40"
            }`}
          >
            {tx.filterRemote}
          </button>
          <button
            onClick={() => setFilterMinScore(filterMinScore === 80 ? 0 : 80)}
            className={`px-3 py-1.5 rounded-full text-sm transition-all ${
              filterMinScore === 80
                ? "bg-green-500/30 border border-green-500/50 text-green-300"
                : "bg-white/5 border border-white/20 text-white/60 hover:border-white/40"
            }`}
          >
            {tx.filter80}
          </button>
          {savedCount > 0 && (
            <button
              onClick={() => setFilterSaved(!filterSaved)}
              className={`px-3 py-1.5 rounded-full text-sm transition-all flex items-center gap-1.5 ${
                filterSaved
                  ? "bg-amber-500/30 border border-amber-500/50 text-amber-300"
                  : "bg-white/5 border border-white/20 text-white/60 hover:border-white/40"
              }`}
            >
              <svg
                className="w-3.5 h-3.5"
                fill={filterSaved ? "currentColor" : "none"}
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
              </svg>
              {tx.filterSaved} ({savedCount})
            </button>
          )}

          {/* Location filter */}
          {uniqueLocations.length > 1 && (
            <select
              value={filterLocation}
              onChange={(e) => setFilterLocation(e.target.value)}
              className={`px-3 py-1.5 rounded-full text-sm bg-white/5 border transition-all appearance-none cursor-pointer ${
                filterLocation !== "all"
                  ? "border-violet-500/50 text-violet-300"
                  : "border-white/20 text-white/60 hover:border-white/40"
              }`}
            >
              <option value="all" className="bg-slate-900">{tx.allLocations}</option>
              {uniqueLocations.map((loc) => (
                <option key={loc} value={loc} className="bg-slate-900">{loc}</option>
              ))}
            </select>
          )}

          {/* Job type filter */}
          <select
            value={filterJobType}
            onChange={(e) => setFilterJobType(e.target.value as JobTypeFilter)}
            className={`px-3 py-1.5 rounded-full text-sm bg-white/5 border transition-all appearance-none cursor-pointer ${
              filterJobType !== "all"
                ? "border-teal-500/50 text-teal-300"
                : "border-white/20 text-white/60 hover:border-white/40"
            }`}
          >
            <option value="all" className="bg-slate-900">{tx.filterJobType}: {tx.allJobTypes}</option>
            <option value="part-time" className="bg-slate-900">{tx.jobTypePart}</option>
            <option value="freelance" className="bg-slate-900">{tx.jobTypeFreelance}</option>
            <option value="contract" className="bg-slate-900">{tx.jobTypeContract}</option>
          </select>

          {/* Salary filter — only shown when enough jobs have salary data */}
          {jobsWithSalary >= 3 && (
            <select
              value={filterMinSalary}
              onChange={(e) => setFilterMinSalary(Number(e.target.value))}
              className={`px-3 py-1.5 rounded-full text-sm bg-white/5 border transition-all appearance-none cursor-pointer ${
                filterMinSalary > 0
                  ? "border-emerald-500/50 text-emerald-300"
                  : "border-white/20 text-white/60 hover:border-white/40"
              }`}
            >
              <option value={0} className="bg-slate-900">{tx.filterSalary}: {tx.anySalary}</option>
              <option value={8000} className="bg-slate-900">8K+ ₪</option>
              <option value={12000} className="bg-slate-900">12K+ ₪</option>
              <option value={18000} className="bg-slate-900">18K+ ₪</option>
              <option value={25000} className="bg-slate-900">25K+ ₪</option>
              <option value={35000} className="bg-slate-900">35K+ ₪</option>
            </select>
          )}

          {/* Sort */}
          <div className="flex items-center gap-1 ms-auto">
            <span className="text-white/40 text-xs hidden sm:inline">{tx.sortBy}:</span>
            <button
              onClick={() => setSortKey("score")}
              className={`px-2.5 py-1 rounded-full text-xs transition-all ${
                sortKey === "score"
                  ? "bg-purple-500/30 border border-purple-500/50 text-purple-300"
                  : "bg-white/5 border border-white/15 text-white/40 hover:text-white/60"
              }`}
            >
              {tx.sortScore}
            </button>
            <button
              onClick={() => setSortKey("date")}
              className={`px-2.5 py-1 rounded-full text-xs transition-all ${
                sortKey === "date"
                  ? "bg-purple-500/30 border border-purple-500/50 text-purple-300"
                  : "bg-white/5 border border-white/15 text-white/40 hover:text-white/60"
              }`}
            >
              {tx.sortDate}
            </button>
          </div>

          {activeFilterCount > 0 && (
            <button
              onClick={() => { setFilterRemote(false); setFilterMinScore(0); setFilterSaved(false); setFilterLocation("all"); setFilterJobType("all"); setFilterMinSalary(0); }}
              className="text-white/40 hover:text-white text-xs transition"
            >
              {tx.clearFilters}
            </button>
          )}

          <div className="w-full flex gap-2">
            {profile?.workPreference && (
              <span className="text-xs bg-purple-500/20 border border-purple-500/30 text-purple-300 px-2 py-1 rounded-full">
                {profile.workPreference}
              </span>
            )}
          </div>
        </div>

        {filtered.length === 0 && !isStreaming ? (
          <div className="text-center py-16">
            <p className="text-white/40 text-lg">{tx.noResults}</p>
            <button
              onClick={() => { setFilterRemote(false); setFilterMinScore(0); setFilterSaved(false); setFilterLocation("all"); setFilterJobType("all"); setFilterMinSalary(0); }}
              className="text-purple-400 text-sm mt-2 hover:underline"
            >
              {tx.clearFilters}
            </button>
          </div>
        ) : (
          <div className="grid gap-4">
            {visibleJobs.map((job, i) => (
              <div key={job.id} className="animate-card-in" style={{ animationDelay: `${i * 55}ms` }}>
                <JobCard
                  job={job}
                  rank={i + 1}
                  saved={savedIds.has(job.id)}
                  onToggleSave={() => toggleSave(job)}
                  onApplied={() => handleMarkApplied(job)}
                  onFindSimilar={onFindSimilar}
                  userSkills={userSkills}
                />
              </div>
            ))}

            {isStreaming && jobs.length === 0 && (
              <div className="flex items-center justify-center py-12 gap-3">
                <div className="w-5 h-5 rounded-full border-2 border-purple-500 border-t-transparent animate-spin" />
                <span className="text-white/50 text-sm">{tx.streamingResults}</span>
              </div>
            )}

            {showPaywall && (
              <div className="mt-2 rounded-3xl overflow-hidden border border-white/10">
                <div className="bg-gradient-to-br from-purple-900/80 via-slate-900/90 to-purple-950/80 backdrop-blur-sm px-8 py-10 text-center">
                  <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-purple-600/30 border border-purple-500/40 mb-5">
                    <svg className="w-7 h-7 text-purple-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                    </svg>
                  </div>

                  <p className="text-2xl font-bold text-white mb-1">
                    {tx.paywallUnlock.replace("{hidden}", String(hiddenCount))}
                  </p>
                  <p className="text-white/50 text-sm mb-6">
                    {tx.paywallTeaser.replace("{shown}", String(shownLimit)).replace("{total}", String(filtered.length))}
                  </p>

                  <div className="flex flex-col items-center gap-2 mb-7 text-sm text-white/60">
                    <span>✓ {tx.paywallPerk1.replace("{total}", String(filtered.length))}</span>
                    <span>✓ {tx.paywallPerk2}</span>
                    <span>✓ {tx.paywallPerk3}</span>
                  </div>

                  <div className="inline-block bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs font-medium px-4 py-1.5 rounded-full mb-5">
                    {tx.paywallDiscount}
                  </div>

                  {!creditUnlocked && scoutCredits > 0 && (
                    <div className="flex flex-col items-center gap-1.5 mb-4">
                      <button
                        onClick={unlockWithCredit}
                        disabled={unlocking}
                        className="font-bold px-8 py-3.5 rounded-xl transition text-sm disabled:opacity-60"
                        style={{ background: "var(--accent)", color: "#1F1B10" }}
                      >
                        {unlocking ? "..." : (lang === "he" ? `פתיחת ${Math.min(SCOUT_CREDIT_JOBS, filtered.length)} משרות עם קרדיט` : `Open ${Math.min(SCOUT_CREDIT_JOBS, filtered.length)} jobs with a credit`)}
                      </button>
                      <span className="text-white/50 text-xs">{lang === "he" ? `נשארו לך ${scoutCredits} שיחות Scout` : `${scoutCredits} Scout credits left`}</span>
                    </div>
                  )}

                  <div className="flex justify-center">
                    <button
                      onClick={() => {
                        try { sessionStorage.setItem("wh_pending_jobs", JSON.stringify(jobs)); } catch {}
                        setShowSubModal(true);
                      }}
                      className="bg-purple-600 hover:bg-purple-500 text-white font-semibold px-8 py-3.5 rounded-xl transition-all duration-200 text-sm"
                    >
                      {tx.paywallCta}
                    </button>
                  </div>
                </div>

                <div className="relative">
                  <div className="blur-sm pointer-events-none select-none opacity-40 divide-y divide-white/5">
                    {filtered.slice(shownLimit, shownLimit + 2).map((job, i) => (
                      <JobCard key={job.id} job={job} rank={shownLimit + i + 1} />
                    ))}
                  </div>
                  <div className="absolute inset-0 bg-gradient-to-b from-transparent to-slate-900/95" />
                </div>
              </div>
            )}
          </div>
        )}

        </>)}

        <div className="mt-10 pt-6 border-t border-white/10 text-center">
          <p className="text-white/30 text-xs">{tx.footerNote}</p>
        </div>
      </div>

      {showEmail && (
        <EmailModal
          jobs={filtered.length > 0 ? filtered : jobs}
          lang={lang}
          onClose={() => setShowEmail(false)}
        />
      )}

      {showSubModal && (
        <SubscriptionModal
          hiddenCount={locked ? deduped.length : hiddenCount}
          trigger="jobs"
          returnTo="/?fromCheckout=1"
          onClose={() => setShowSubModal(false)}
        />
      )}
    </div>
  );
}
