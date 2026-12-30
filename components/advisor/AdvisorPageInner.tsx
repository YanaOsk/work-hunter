"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  AdvisorStage,
  AdvisorState,
  CVReview,
  DiagnosisResult,
  DirectionResult,
  LifePath,
  LinkedInProfile,
  MockInterview,
  SearchStrategy,
  STAGE_ORDER,
  UserProfile,
} from "@/lib/types";
import {
  advanceStage,
  clearAdvisorState,
  CompletionSnapshot,
  createInitialAdvisorState,
  getAdvisorState,
  getPreviousSnapshot,
  hydrateAdvisorState,
  migrateGuestToUser,
  saveAdvisorState,
  saveCompletionSnapshot,
  touchLastVisited,
} from "@/lib/advisorState";
import { useLanguage } from "../LanguageProvider";
import { t } from "@/lib/i18n";
import JourneyMap from "./JourneyMap";
import DiagnosisTool from "./DiagnosisTool";
import DirectionTool from "./DirectionTool";
import CVReviewTool from "./CVReviewTool";
import LinkedInTool from "./LinkedInTool";
import StrategyTool from "./StrategyTool";
import MockInterviewTool from "./MockInterviewTool";
import SummaryView from "./SummaryView";
import SummaryGate, { UnlockPlan } from "./SummaryGate";
import AdvisorChat from "./AdvisorChat";
import PreJourneyIntro from "./PreJourneyIntro";
import SelfIntro from "./SelfIntro";
import AdvisorHomeButton from "./AdvisorHomeButton";

type StageView = Exclude<AdvisorStage, "done">;
type View = "map" | "chat" | "summary" | "interview" | StageView;

function mergeIntoProfile(
  profile: UserProfile,
  patch: {
    targetRoles?: string[];
    skills?: string[];
    additionalNotes?: string;
    workPreference?: UserProfile["parsedData"]["workPreference"];
    careerChangeInterest?: boolean;
  }
): UserProfile {
  const existing = profile.parsedData;
  const merged = { ...existing };
  if (patch.targetRoles?.length) {
    merged.targetRoles = [...new Set([...(existing.targetRoles ?? []), ...patch.targetRoles])];
  }
  if (patch.skills?.length) {
    merged.skills = [...new Set([...(existing.skills ?? []), ...patch.skills])];
  }
  if (patch.additionalNotes) {
    merged.additionalNotes = [existing.additionalNotes, patch.additionalNotes]
      .filter(Boolean).join("\n\n");
  }
  if (patch.workPreference && !existing.workPreference) {
    merged.workPreference = patch.workPreference;
  }
  if (patch.careerChangeInterest !== undefined && existing.careerChangeInterest === undefined) {
    merged.careerChangeInterest = patch.careerChangeInterest;
  }
  return { ...profile, parsedData: merged };
}

function normalizeStage(stage: AdvisorStage): AdvisorStage {
  // cv/linkedin removed from flow — migrate existing sessions forward
  if (stage === "cv" || stage === "linkedin") return "strategy";
  return stage;
}

export default function AdvisorPageInner() {
  const router = useRouter();
  const params = useSearchParams();
  const { data: session, status: sessionStatus } = useSession();
  const { lang } = useLanguage();
  const guestProfileId = params.get("profileId");
  const resetSession = params.get("reset") === "true";
  const [advisorState, setAdvisorState] = useState<AdvisorState | null>(null);
  const [previousSnapshot, setPreviousSnapshot] = useState<CompletionSnapshot | null>(null);
  const [view, setView] = useState<View>(() => (params.get("view") as View) ?? "map");
  // תרגול ראיון למשרה מסוימת: ‎/advisor?view=interview&role=...
  const [forRole] = useState(() => (params.get("view") === "interview" ? params.get("role")?.slice(0, 80) || null : null));
  const [accessChecked, setAccessChecked] = useState(false);

  const setViewAndUrl = (v: View) => {
    setView(v);
    const url = new URL(window.location.href);
    if (v === "map") url.searchParams.delete("view");
    else url.searchParams.set("view", v);
    window.history.replaceState({}, "", url.toString());
  };

  const profileId = session?.user?.id ?? guestProfileId;

  useEffect(() => {
    if (!profileId) return;
    setPreviousSnapshot(getPreviousSnapshot(profileId));
  }, [profileId]);

  useEffect(() => {
    if (sessionStatus === "unauthenticated") {
      router.replace("/auth/signin?callbackUrl=%2Fadvisor");
      return;
    }
  }, [sessionStatus, router]);

  useEffect(() => {
    if (sessionStatus === "loading") return;
    if (!profileId) {
      router.replace("/");
      return;
    }
    if (session?.user?.id && guestProfileId && guestProfileId !== session.user.id) {
      migrateGuestToUser(guestProfileId, session.user.id);
    }

    const emptyProfile: UserProfile = { rawText: "", parsedData: {}, missingFields: [], clarifyingQuestions: [] };

    if (resetSession) {
      const fresh = createInitialAdvisorState(emptyProfile);
      saveAdvisorState(profileId, fresh);
      setAdvisorState(fresh);
      setView("map");
      // Remove ?reset=true from URL so it doesn't re-trigger on back navigation
      const cleanUrl = new URL(window.location.href);
      cleanUrl.searchParams.delete("reset");
      cleanUrl.searchParams.delete("view");
      window.history.replaceState({}, "", cleanUrl.toString());
      // Overwrite stale server state so future loads don't resurrect the old session
      if (session?.user?.email) {
        fetch("/api/user-meta", { method: "PUT", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ advisorCurrentStage: "diagnosis", advisorCompletedCount: 0, advisorState: JSON.stringify(fresh) }) }).catch(() => {});
      }
      return;
    }

    const localState = getAdvisorState(profileId);

    if (localState) {
      const normalized = { ...localState, currentStage: normalizeStage(localState.currentStage) };
      setAdvisorState(normalized);
      if (normalized.currentStage === "done" && !forRole) setViewAndUrl("summary");
      return;
    }

    if (session?.user?.email) {
      fetch("/api/user-meta")
        .then((r) => r.json())
        .then((meta) => {
          if (meta?.advisorState) {
            try {
              const serverState = hydrateAdvisorState(JSON.parse(meta.advisorState) as Partial<AdvisorState>);
              const normalized = { ...serverState, currentStage: normalizeStage(serverState.currentStage) };
              saveAdvisorState(profileId, normalized);
              setAdvisorState(normalized);
              if (normalized.currentStage === "done" && !forRole) setViewAndUrl("summary");
              return;
            } catch { /* fall through */ }
          }
          const fresh = createInitialAdvisorState(emptyProfile);
          saveAdvisorState(profileId, fresh);
          setAdvisorState(fresh);
        })
        .catch(() => {
          const fresh = createInitialAdvisorState(emptyProfile);
          saveAdvisorState(profileId, fresh);
          setAdvisorState(fresh);
        });
    } else {
      const fresh = createInitialAdvisorState(emptyProfile);
      saveAdvisorState(profileId, fresh);
      setAdvisorState(fresh);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileId, session?.user?.id, guestProfileId, sessionStatus, resetSession]);

  useEffect(() => {
    if (!session?.user?.email || !profileId) return;
    // Full access comes from a plan, or from a one-time advisor purchase that is still within its 14 days
    Promise.all([
      fetch("/api/subscription").then((r) => r.json()).catch(() => ({})),
      fetch("/api/credits").then((r) => r.json()).catch(() => ({})),
    ])
      .then(([d, c]) => {
        const hasPlan = !!(d?.plan && d.plan !== "free");
        const hasAdvisorCredit = !!(c?.advisorUntil && new Date(c.advisorUntil).getTime() > Date.now());
        if (hasPlan || hasAdvisorCredit) {
          setAdvisorState((prev) => {
            if (!prev || prev.isPremium) return prev;
            const updated = { ...prev, isPremium: true };
            saveAdvisorState(profileId, updated);
            return updated;
          });
          if (params.get("returnTo") === "summary") {
            setViewAndUrl("summary");
          }
        }
      })
      .catch(() => {})
      .finally(() => setAccessChecked(true));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.user?.email, profileId]);

  if (!advisorState || !profileId) {
    return <div style={{ background: "var(--background)" }} className="min-h-screen " />;
  }

  const persist = (next: AdvisorState) => {
    setAdvisorState(next);
    saveAdvisorState(profileId, { ...next, lastVisitedAt: new Date().toISOString() });
    if (session?.user?.email) {
      const completedCount =
        next.currentStage === "done"
          ? STAGE_ORDER.length
          : STAGE_ORDER.indexOf(next.currentStage as AdvisorStage);
      fetch("/api/user-meta", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          advisorCurrentStage: next.currentStage,
          advisorCompletedCount: completedCount,
          advisorState: JSON.stringify(next),
        }),
      }).catch(() => {});
    }
  };

  const backToMap = () => setViewAndUrl("map");
  const backToSummary = () => setViewAndUrl("summary");

  const handleExit = () => {
    clearAdvisorState(profileId);
    router.push("/");
  };

  const completeAndAdvance = (patch: Partial<AdvisorState>) => {
    const next = advanceStage(advisorState.currentStage);
    const updated: AdvisorState = { ...advisorState, ...patch, currentStage: next };
    persist(updated);
    if (next === "done") {
      saveCompletionSnapshot(profileId, updated);
      setViewAndUrl("summary");
    } else {
      setViewAndUrl("map");
    }
  };

  const onDiagnosis = (r: DiagnosisResult) => {
    const enriched = mergeIntoProfile(advisorState.userProfile, {
      targetRoles: r.topRoles,
      skills: r.strengths ?? [],
      additionalNotes: [
        r.topMessage ?? r.summary,
        r.mbtiType && `סוג אישיות: ${r.mbtiType}`,
        r.hollandCode && `Holland: ${r.hollandCode}`,
        r.workEnvironmentFit?.length && `סביבת עבודה מתאימה: ${r.workEnvironmentFit.join(", ")}`,
      ].filter(Boolean).join(" | "),
    });
    completeAndAdvance({ diagnosis: r, userProfile: enriched });
  };

  const onDirection = (r: DirectionResult, path: LifePath) => {
    const chosenOption = r.options.find((o) => o.path === path);
    const enriched = mergeIntoProfile(advisorState.userProfile, {
      careerChangeInterest: path !== "employee",
      additionalNotes: [
        `נתיב נבחר: ${path}`,
        r.rationale,
        chosenOption?.firstSteps?.length
          ? `צעדים ראשונים: ${chosenOption.firstSteps.slice(0, 3).join(" | ")}`
          : undefined,
      ].filter(Boolean).join("\n"),
    });
    completeAndAdvance({ direction: r, chosenPath: path, userProfile: enriched });
  };

  // cv/linkedin are now summary-only tools — always return to summary on complete/skip
  const onCV = (r: CVReview) => { persist({ ...advisorState, cvReview: r }); backToSummary(); };
  const onCVSkip = () => { persist({ ...advisorState, cvSkipped: true }); backToSummary(); };
  const onLinkedIn = (r: LinkedInProfile) => { persist({ ...advisorState, linkedIn: r }); backToSummary(); };
  const onLinkedInSkip = () => { persist({ ...advisorState, linkedInSkipped: true }); backToSummary(); };
  const onStrategy = (r: SearchStrategy) => completeAndAdvance({ strategy: r });
  const onInterview = (r: MockInterview) => persist({ ...advisorState, mockInterview: r });

  const onUnlock = (plan: UnlockPlan) => {
    const returnTo = encodeURIComponent(window.location.pathname + window.location.search);
    router.push(`/checkout?plan=${plan}&returnTo=${returnTo}`);
  };

  const handleRedoStage = (stage: AdvisorStage) => {
    if (!window.confirm(t[lang]?.stageRedoConfirm || "This will clear this stage's results. Continue?")) return;
    const redoIdx = STAGE_ORDER.indexOf(stage);
    const patch: Partial<AdvisorState> = { currentStage: stage };
    if (STAGE_ORDER.indexOf("diagnosis") >= redoIdx) patch.diagnosis = null;
    if (STAGE_ORDER.indexOf("direction") >= redoIdx) { patch.direction = null; patch.chosenPath = null; }
    if (STAGE_ORDER.indexOf("cv") >= redoIdx) { patch.cvReview = null; patch.cvSkipped = false; }
    if (STAGE_ORDER.indexOf("linkedin") >= redoIdx) { patch.linkedIn = null; patch.linkedInSkipped = false; }
    if (STAGE_ORDER.indexOf("strategy") >= redoIdx) patch.strategy = null;
    const updated = { ...advisorState, ...patch };
    persist(updated);
    setViewAndUrl(stage as StageView);
  };

  const wrap = (content: React.ReactNode) => (
    <>
      {content}
      <AdvisorHomeButton />
    </>
  );

  if (forRole && view === "interview") {
    if (!accessChecked) return <div style={{ background: "var(--background)" }} className="min-h-screen " />;
    if (!advisorState.isPremium) return wrap(<SummaryGate advisorState={advisorState} onUnlock={onUnlock} onBack={() => router.push("/tracker")} />);
    return wrap(<MockInterviewTool advisorState={advisorState} forRole={forRole} onBack={() => router.push("/tracker")} onUpdate={onInterview} />);
  }

  if (!advisorState.introDismissed) {
    return wrap(
      <PreJourneyIntro
        onStart={() => persist({ ...advisorState, introDismissed: true })}
        onExit={handleExit}
      />
    );
  }

  if (!advisorState.selfIntroCompleted) {
    return wrap(
      <SelfIntro
        advisorState={advisorState}
        onBack={handleExit}
        onComplete={(profile: UserProfile) =>
          persist({ ...advisorState, userProfile: profile, selfIntroCompleted: true })
        }
      />
    );
  }

  if (view === "chat") {
    return wrap(<AdvisorChat advisorState={advisorState} onBack={backToMap} onUpdate={persist} />);
  }

  if (view === "summary") {
    if (!advisorState.isPremium) {
      return wrap(<SummaryGate advisorState={advisorState} onUnlock={onUnlock} onBack={backToMap} />);
    }
    return wrap(
      <SummaryView
        advisorState={advisorState}
        onBack={backToMap}
        onOpenInterview={() => setViewAndUrl("interview")}
        onExit={handleExit}
        onUpdate={persist}
        onLaunchCv={() => setViewAndUrl("cv")}
        onLaunchLinkedin={() => setViewAndUrl("linkedin")}
      />
    );
  }

  if (view === "interview") {
    return wrap(
      <MockInterviewTool
        advisorState={advisorState}
        onBack={backToSummary}
        onUpdate={onInterview}
      />
    );
  }

  if (view === "diagnosis") {
    return wrap(<DiagnosisTool advisorState={advisorState} onBack={backToMap} onComplete={onDiagnosis} />);
  }

  if (view === "direction") {
    return wrap(
      <DirectionTool
        advisorState={advisorState}
        onBack={backToMap}
        onComplete={onDirection}
      />
    );
  }

  if (view === "cv") {
    return wrap(
      <CVReviewTool
        advisorState={advisorState}
        onBack={backToSummary}
        onComplete={onCV}
        onSkip={onCVSkip}
      />
    );
  }

  if (view === "linkedin") {
    return wrap(
      <LinkedInTool
        advisorState={advisorState}
        onBack={backToSummary}
        onComplete={onLinkedIn}
        onSkip={onLinkedInSkip}
      />
    );
  }

  if (view === "strategy") {
    return wrap(
      <StrategyTool
        advisorState={advisorState}
        onBack={backToMap}
        onComplete={onStrategy}
      />
    );
  }

  return wrap(
    <JourneyMap
      advisorState={advisorState}
      previousSnapshot={previousSnapshot}
      onStartStage={(s) => setViewAndUrl(s as StageView)}
      onRedoStage={handleRedoStage}
      onOpenChat={() => setViewAndUrl("chat")}
      onOpenSummary={() => setViewAndUrl("summary")}
      onOpenInterview={() => setViewAndUrl("interview")}
      onExit={handleExit}
    />
  );
}
