"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { AppState, AppMode, UserProfile, JobResult, EntryPathResult } from "@/lib/types";
import { saveProfile } from "@/lib/profiles";
import { DEFAULT_ADVISOR_ID, getOrCreateAdvisorState } from "@/lib/advisorState";
import { consumeAutoStart, consumeAdvisorScoutContext } from "@/lib/autoStart";
import HomeLanding from "@/components/HomeLanding";
import WelcomeModal from "@/components/WelcomeModal";
import UploadPhase from "@/components/UploadPhase";
import InterviewPhase from "@/components/InterviewPhase";
import SearchingPhase from "@/components/SearchingPhase";
import ResultsPhase from "@/components/ResultsPhase";
import { useLanguage } from "@/components/LanguageProvider";

const initialState: AppState = {
  phase: "upload",
  userProfile: null,
  chatMessages: [],
  jobResults: [],
  entryPath: null,
  isLoading: false,
  error: null,
};

const emptyProfile: UserProfile = {
  rawText: "",
  parsedData: {},
  missingFields: [],
  clarifyingQuestions: [],
};

/** חיפוש תקין שלא מצא כלום הוא לא שגיאה. כל דבר אחר (תקלה, ניתוק, זמן שנגמר) כן. */
function searchFailed(e: unknown, lang: string): string | null {
  if (e instanceof Error && e.message === "empty") return null;
  return lang === "he" ? "החיפוש לא הושלם. נסו שוב בעוד רגע." : "The search didn't finish. Please try again in a moment.";
}

async function readSearchStream(
  res: Response,
  onJob: (job: JobResult) => void,
  onDone: (demoMode: boolean) => void,
  onEntryPath?: (path: EntryPathResult) => void,
) {
  if (!res.body) throw new Error("cut");
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  // כמה תוצאות הגיעו, והאם השרת סיים בצורה מסודרת.
  // בלי זה, חיפוש שהסתיים בלי משרות (או נקטע אחרי 60 שניות) השאיר את המסך על אנימציית החיפוש לנצח.
  let delivered = 0;
  let finished = false;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const parts = buffer.split("\n\n");
      buffer = parts.pop() ?? "";
      for (const part of parts) {
        const line = part.trim();
        if (!line.startsWith("data: ")) continue;
        try {
          const data = JSON.parse(line.slice(6));
          if (data.type === "job") { delivered++; onJob(data.job); }
          else if (data.type === "entryPath") { delivered++; onEntryPath?.(data.data); }
          else if (data.type === "done") { finished = true; onDone(data.demoMode ?? false); }
        } catch {}
      }
    }
  } finally {
    try { reader.releaseLock(); } catch {}
  }
  // אין אף תוצאה → זורקים, וכל קורא עובר במסלול ה-catch שלו למסך התוצאות (ריק)
  if (delivered === 0) throw new Error(finished ? "empty" : "cut");
}

export default function Home() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const { lang } = useLanguage();
  const [mode, setMode] = useState<AppMode | null>(() => {
    if (typeof window === "undefined") return null;
    const params = new URLSearchParams(window.location.search);
    if (params.get("fromCheckout") && sessionStorage.getItem("wh_pending_jobs")) return "jobs";
    return null;
  });
  const [state, setState] = useState<AppState>(() => {
    if (typeof window === "undefined") return initialState;
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get("fromCheckout")) {
        const saved = sessionStorage.getItem("wh_pending_jobs");
        if (saved) {
          const jobs: JobResult[] = JSON.parse(saved);
          if (jobs.length > 0) return { ...initialState, phase: "results", jobResults: jobs, userProfile: emptyProfile };
        }
      }
    } catch {}
    return initialState;
  });
  const [showWelcome, setShowWelcome] = useState(false);
  const [demoMode, setDemoMode] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  // נקבע רק לפי תשובת השרת. בעבר הכתובת ?fromCheckout=1 לבדה פתחה את כל המשרות בלי תשלום.
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [hadFileUpload, setHadFileUpload] = useState(false);
  const [resumeConv, setResumeConv] = useState<{
    id: string;
    messages: Array<{ role: "user" | "assistant"; content: string }>;
  } | null>(null);
  const scoutContextRef = useRef<{
    context: string;
    messages: Array<{ role: "user" | "assistant"; content: string }>;
    convId?: string;
  } | null>(null);
  const [pendingSearchRerun, setPendingSearchRerun] = useState<string | null>(null);
  const [pendingAutoMode, setPendingAutoMode] = useState<AppMode | null>(() => {
    const queued = consumeAutoStart();
    if (queued) return queued;
    if (typeof window !== "undefined") {
      const p = new URLSearchParams(window.location.search).get("start") as AppMode | null;
      if (p === "jobs" || p === "advisor") return p;
    }
    return null;
  });

  // Restore jobs after returning from checkout
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (!params.get("fromCheckout")) return;
    window.history.replaceState({}, "", "/");
    try {
      const saved = sessionStorage.getItem("wh_pending_jobs");
      if (!saved) return;
      const restoredJobs: JobResult[] = JSON.parse(saved);
      sessionStorage.removeItem("wh_pending_jobs");
      if (restoredJobs.length > 0) {
        setState({ ...initialState, phase: "results", jobResults: restoredJobs, userProfile: emptyProfile });
      }
    } catch {}
  }, []);

  useEffect(() => {
    if (!window.location.search) return;
    const params = new URLSearchParams(window.location.search);
    const continueId = params.get("continueConv");
    if (!continueId) {
      window.history.replaceState({}, "", "/");
      return;
    }
    // Keep ?continueConv in the URL until the fetch completes so the redirect
    // effect (which runs when auth resolves) sees it and skips the /profile redirect.
    fetch(`/api/conversations/${continueId}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((conv) => {
        window.history.replaceState({}, "", "/");
        if (!conv || conv.error || !Array.isArray(conv.messages)) return;
        setResumeConv({ id: conv.id, messages: conv.messages });
        setState((s) => ({ ...s, phase: "interview", userProfile: emptyProfile }));
        setMode("jobs");
      })
      .catch(() => { window.history.replaceState({}, "", "/"); });
  }, []);

  // Persist phase + jobs to sessionStorage so refresh can restore correctly
  useEffect(() => {
    if (mode === "jobs") sessionStorage.setItem("wh_phase", state.phase);
  }, [state.phase, mode]);

  useEffect(() => {
    if (status === "authenticated" && mode === null && !pendingAutoMode) {
      const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
      if (nav?.type === "reload" || nav?.type === "back_forward") {
        const saved = sessionStorage.getItem("wh_mode");
        if (saved === "jobs") {
          const email = session?.user?.email;
          if (email && !localStorage.getItem(`wh_welcomed_${email}`)) return;
          setMode("jobs");

          const savedPhase = sessionStorage.getItem("wh_phase");

          // Results already found — restore them directly
          if (savedPhase === "results") {
            try {
              const raw = sessionStorage.getItem("wh_jobs");
              if (raw) {
                const jobs: JobResult[] = JSON.parse(raw);
                if (jobs.length > 0) {
                  setState({ ...initialState, phase: "results", jobResults: jobs, userProfile: emptyProfile });
                  return;
                }
              }
            } catch {}
          }

          // Was searching — re-run the search so animation shows and results load
          if (savedPhase === "searching") {
            const ctx = sessionStorage.getItem("wh_searching_ctx");
            if (ctx) {
              scoutContextRef.current = { context: ctx, messages: [] };
              setState({ ...initialState, phase: "searching" });
              setIsStreaming(true);
              setPendingSearchRerun(ctx);
              return;
            }
          }

          // Default — restore conversation (interview phase)
          const savedConvId = sessionStorage.getItem("wh_conv_id");
          if (savedConvId) {
            fetch(`/api/conversations/${savedConvId}`)
              .then((r) => (r.ok ? r.json() : null))
              .then((conv) => {
                if (!conv || conv.error || !Array.isArray(conv.messages) || conv.messages.length === 0) return;
                setResumeConv({ id: conv.id, messages: conv.messages });
                setState((s) => ({ ...s, phase: "interview", userProfile: emptyProfile }));
              })
              .catch(() => {});
          }
        }
      }
    }
  }, [status, mode, pendingAutoMode, session?.user?.email]);

  // Re-run search when recovering from a refresh during searching phase
  useEffect(() => {
    if (!pendingSearchRerun || status !== "authenticated") return;
    const ctx = pendingSearchRerun;
    setPendingSearchRerun(null);
    const collectedJobs: JobResult[] = [];
    let streamStarted = false;
    (async () => {
      try {
        const res = await fetch("/api/search-jobs", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userProfile: emptyProfile, chatContext: ctx, lang }),
        });
        if (!res.ok) throw new Error("failed");
        await readSearchStream(
          res,
          (job) => {
            collectedJobs.push(job);
            if (!streamStarted) {
              streamStarted = true;
              setState({ ...initialState, phase: "results", jobResults: [job], userProfile: emptyProfile });
            } else {
              setState((s) => ({ ...s, jobResults: [...s.jobResults, job].sort((a, b) => b.matchScore - a.matchScore) }));
            }
          },
          (demo) => {
            setDemoMode(demo);
            setState((s) => ({ ...s, jobResults: [...s.jobResults].sort((a, b) => b.matchScore - a.matchScore) }));
            sessionStorage.setItem("wh_jobs", JSON.stringify(collectedJobs));
          },
        );
      } catch (e) {
        if (!streamStarted)
          setState({ ...initialState, phase: "results", jobResults: [], userProfile: emptyProfile, error: searchFailed(e, lang) });
      } finally {
        setIsStreaming(false);
        sessionStorage.removeItem("wh_searching_ctx");
      }
    })();
  }, [pendingSearchRerun, status, lang]);

  useEffect(() => {
    if (status !== "authenticated") return;
    fetch("/api/subscription")
      .then((r) => r.json())
      .then((d) => { if (d?.plan && d.plan !== "free") setIsSubscribed(true); })
      .catch(() => {});
  }, [status]);

  useEffect(() => {
    if (status === "authenticated" && session?.user?.email && mode === null && !pendingAutoMode) {
      // Don't redirect if another effect is about to restore a conversation
      if (new URLSearchParams(window.location.search).get("continueConv")) return;
      if (sessionStorage.getItem("wh_mode") === "jobs") return;
      const key = `wh_welcomed_${session.user.email}`;
      if (!localStorage.getItem(key)) {
        setShowWelcome(true);
      } else {
        router.push("/profile");
      }
    }
  }, [status, session?.user?.email, mode, pendingAutoMode, router]);

  useEffect(() => {
    if (pendingAutoMode && status !== "loading" && mode === null) {
      handleModeChoice(pendingAutoMode);
      setPendingAutoMode(null);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingAutoMode, status]);

  const handleModeChoice = (chosen: AppMode) => {
    if (status !== "authenticated") {
      router.push("/auth/signin");
      return;
    }
    if (chosen === "advisor") {
      getOrCreateAdvisorState(DEFAULT_ADVISOR_ID, emptyProfile);
      router.push(`/advisor?profileId=${DEFAULT_ADVISOR_ID}`);
      return;
    }
    sessionStorage.setItem("wh_mode", chosen);
    const advisorCtx = consumeAdvisorScoutContext();
    if (advisorCtx) {
      setMode(chosen);
      setState({ ...initialState, phase: "searching" });
      setIsStreaming(true);
      const searchMsgs: Array<{ role: "user" | "assistant"; content: string }> = [
        { role: "user", content: advisorCtx },
      ];
      const collectedJobs: JobResult[] = [];
      let streamStarted = false;

      (async () => {
        try {
          const res = await fetch("/api/search-jobs", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ userProfile: emptyProfile, chatContext: advisorCtx, lang }),
          });
          if (!res.ok) throw new Error("failed");
          await readSearchStream(
            res,
            (job) => {
              collectedJobs.push(job);
              if (!streamStarted) {
                streamStarted = true;
                setState({ ...initialState, phase: "results", jobResults: [job], userProfile: emptyProfile });
              } else {
                setState((s) => ({ ...s, jobResults: [...s.jobResults, job].sort((a, b) => b.matchScore - a.matchScore) }));
              }
            },
            (demo) => {
              setDemoMode(demo);
              setState((s) => ({ ...s, jobResults: [...s.jobResults].sort((a, b) => b.matchScore - a.matchScore) }));
            },
            (path) => {
              streamStarted = true;
              setState({ ...initialState, phase: "results", jobResults: [], entryPath: path, userProfile: emptyProfile });
            },
          );
        } catch (e) {
          if (!streamStarted) {
            setState({ ...initialState, phase: "results", jobResults: [], userProfile: emptyProfile, error: searchFailed(e, lang) });
          }
        } finally {
          setIsStreaming(false);
          fetch("/api/conversations", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ messages: searchMsgs, searchContext: advisorCtx, jobs: collectedJobs }),
          }).catch(() => {});
        }
      })();
      return;
    }
    setMode(chosen);
  };

  const handleUploadComplete = (profile: UserProfile, hadFile: boolean) => {
    setResumeConv(null);
    sessionStorage.removeItem("wh_conv_id");
    setHadFileUpload(hadFile);
    setState((s) => ({ ...s, phase: "interview", userProfile: profile }));
  };

  const handleRefineSearch = () => {
    const ctx = scoutContextRef.current;
    if (!ctx) return;
    setResumeConv(ctx.convId ? { id: ctx.convId, messages: ctx.messages } : null);
    setState((s) => ({ ...s, phase: "interview", userProfile: s.userProfile ?? emptyProfile }));
    setIsStreaming(false);
    setDemoMode(false);
  };

  const handleInterviewComplete = async (
    context: string,
    convMessages: Array<{ role: "user" | "assistant"; content: string }>,
    existingConvId?: string,
    cvUsage?: "cv" | "text" | "both"
  ) => {
    scoutContextRef.current = { context, messages: convMessages, convId: existingConvId };
    if (state.userProfile) saveProfile(state.userProfile);
    setState((s) => ({ ...s, phase: "searching", error: null }));
    setIsStreaming(true);
    sessionStorage.setItem("wh_searching_ctx", context);

    const collectedJobs: JobResult[] = [];
    let streamStarted = false;
    const capturedProfile = state.userProfile;

    // Enrich profile from Scout conversation in parallel with job search
    (async () => {
      try {
        const fd = new FormData();
        fd.append("freeText", context);
        const res = await fetch("/api/parse-cv", { method: "POST", body: fd });
        if (!res.ok) return;
        const parsed = await res.json();
        if (parsed?.parsedData && Object.keys(parsed.parsedData).length > 0) {
          const enriched: UserProfile = {
            rawText: context,
            parsedData: { ...(capturedProfile?.parsedData ?? {}), ...parsed.parsedData },
            missingFields: parsed.missingFields ?? capturedProfile?.missingFields ?? [],
            clarifyingQuestions: parsed.clarifyingQuestions ?? capturedProfile?.clarifyingQuestions ?? [],
          };
          setState((s) => ({ ...s, userProfile: enriched }));
          saveProfile(enriched);
          // Persist key profile fields to DB so profile page is populated
          const pd = enriched.parsedData;
          const metaPatch: Record<string, unknown> = {};
          if (pd.currentRole)     metaPatch.title           = pd.currentRole;
          if (pd.location)        metaPatch.location        = pd.location;
          if (pd.yearsExperience !== undefined) metaPatch.yearsExperience = pd.yearsExperience;
          if (pd.education)       metaPatch.education       = pd.education;
          if (pd.skills?.length)  metaPatch.skills          = pd.skills;
          if (pd.languages?.length) metaPatch.languages     = pd.languages;
          if (pd.targetRoles?.length) metaPatch.targetRoles = pd.targetRoles;
          if (Object.keys(metaPatch).length > 0) {
            fetch("/api/user-meta", {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(metaPatch),
            }).catch(() => {});
          }
        }
      } catch {}
    })();

    try {
      const res = await fetch("/api/search-jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userProfile: capturedProfile, chatContext: context, lang, cvUsage }),
      });
      if (!res.ok) throw new Error("Search failed");

      await readSearchStream(
        res,
        (job) => {
          collectedJobs.push(job);
          if (!streamStarted) {
            streamStarted = true;
            setState((s) => ({ ...s, phase: "results", jobResults: [job], entryPath: null }));
          } else {
            setState((s) => ({ ...s, jobResults: [...s.jobResults, job].sort((a, b) => b.matchScore - a.matchScore) }));
          }
        },
        (demo) => {
          setDemoMode(demo);
          setState((s) => ({ ...s, jobResults: [...s.jobResults].sort((a, b) => b.matchScore - a.matchScore) }));
          sessionStorage.setItem("wh_jobs", JSON.stringify(collectedJobs));
        },
        (path) => {
          streamStarted = true;
          setState((s) => ({ ...s, phase: "results", jobResults: [], entryPath: path }));
        },
      );
    } catch (e) {
      if (!streamStarted) {
        setState((s) => ({
          ...s,
          phase: "results",
          jobResults: [],
          error: searchFailed(e, lang),
        }));
      }
    } finally {
      setIsStreaming(false);
      sessionStorage.removeItem("wh_searching_ctx");
    }

    if (existingConvId) {
      fetch(`/api/conversations/${existingConvId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: convMessages, searchContext: context, jobs: collectedJobs }),
      }).catch(() => {});
    } else {
      fetch("/api/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: convMessages, searchContext: context, jobs: collectedJobs }),
      }).catch(() => {});
    }
  };

  const handleFindSimilar = async (job: JobResult) => {
    const ctx = scoutContextRef.current;
    if (!ctx) return;
    const similarContext = ctx.context +
      `\nמועמד: ראיתי תפקיד שממש מוצא חן בעיני — "${job.title}" ב-"${job.company}". אפשר למצוא לי עוד תפקידים דומים?`;
    scoutContextRef.current = { ...ctx, context: similarContext };
    setState((s) => ({ ...s, phase: "searching" }));
    setIsStreaming(true);
    const collectedJobs: JobResult[] = [];
    let streamStarted = false;
    const capturedProfile = state.userProfile;
    try {
      const res = await fetch("/api/search-jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userProfile: capturedProfile, chatContext: similarContext, lang }),
      });
      if (!res.ok) throw new Error("Search failed");
      await readSearchStream(
        res,
        (j) => {
          collectedJobs.push(j);
          if (!streamStarted) {
            streamStarted = true;
            setState((s) => ({ ...s, phase: "results", jobResults: [j], entryPath: null }));
          } else {
            setState((s) => ({ ...s, jobResults: [...s.jobResults, j].sort((a, b) => b.matchScore - a.matchScore) }));
          }
        },
        (demo) => {
          setDemoMode(demo);
          setState((s) => ({ ...s, jobResults: [...s.jobResults].sort((a, b) => b.matchScore - a.matchScore) }));
        },
      );
    } catch (e) {
      if (!streamStarted) {
        setState((s) => ({ ...s, phase: "results", jobResults: [], error: searchFailed(e, lang) }));
      }
    } finally {
      setIsStreaming(false);
    }
  };

  const handleReset = () => {
    setState(initialState);
    setDemoMode(false);
    setIsStreaming(false);
    setResumeConv(null);
    sessionStorage.removeItem("wh_conv_id");
  };

  if (mode === null) {
    if (pendingAutoMode || status === "loading") {
      return <div style={{ background: "var(--background)" }} className="min-h-screen " />;
    }
    if (showWelcome && session?.user) {
      return (
        <WelcomeModal
          userName={session.user.name ?? ""}
          userEmail={session.user.email ?? ""}
        />
      );
    }
    if (status === "authenticated") {
      return <div style={{ background: "var(--background)" }} className="min-h-screen " />;
    }
    return <HomeLanding onChoose={handleModeChoice} />;
  }

  switch (state.phase) {
    case "upload":
      return <UploadPhase onComplete={handleUploadComplete} />;
    case "interview":
      return (
        <InterviewPhase
          userProfile={state.userProfile!}
          onComplete={(ctx, msgs, convId, cvUsage) => handleInterviewComplete(ctx, msgs, convId, cvUsage)}
          onBack={() => {
            setState((s) => ({ ...s, phase: "upload", userProfile: null }));
            setResumeConv(null);
            sessionStorage.removeItem("wh_conv_id");
          }}
          initialMessages={resumeConv?.messages}
          initialConvId={resumeConv?.id}
          initialReadyToSearch={resumeConv !== null && state.jobResults.length > 0}
          hadFileUpload={hadFileUpload}
        />
      );
    case "searching":
      return <SearchingPhase />;
    case "results":
      return (
        <ResultsPhase
          jobs={state.jobResults}
          entryPath={state.entryPath}
          userProfile={state.userProfile!}
          demoMode={demoMode}
          isSubscribed={isSubscribed}
          isStreaming={isStreaming}
          searchError={state.error}
          onReset={handleReset}
          onRefine={scoutContextRef.current ? handleRefineSearch : undefined}
          onFindSimilar={scoutContextRef.current ? handleFindSimilar : undefined}
        />
      );
  }
}
