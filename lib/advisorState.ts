import { AdvisorStage, AdvisorState, STAGE_ORDER, UserProfile } from "./types";
import { normalizeDiagnosis } from "./advisorNormalize";

const STORAGE_KEY = "work_hunter_advisor";
export const DEFAULT_ADVISOR_ID = "default-advisor";

const EMPTY_PROFILE: UserProfile = { rawText: "", parsedData: {}, missingFields: [], clarifyingQuestions: [] };

/**
 * Fills defaults for any saved state (localStorage, user-meta, DB) so older
 * shapes keep working. Purely additive — never drops fields the UI uses.
 */
export function hydrateAdvisorState(parsed: Partial<AdvisorState>): AdvisorState {
  const profile = parsed.userProfile && typeof parsed.userProfile === "object" ? parsed.userProfile : EMPTY_PROFILE;
  return {
    userProfile: { ...EMPTY_PROFILE, ...profile, parsedData: profile.parsedData ?? {} },
    introDismissed: parsed.introDismissed ?? false,
    selfIntroCompleted: parsed.selfIntroCompleted ?? false,
    chatMessageCount: parsed.chatMessageCount ?? 0,
    isPremium: parsed.isPremium ?? false,
    currentStage: parsed.currentStage ?? "diagnosis",
    // Diagnoses saved after the schema change lack topRoles; derive them so the
    // summary tools (skill gap, salary, interview…) get a real target role.
    diagnosis:
      parsed.diagnosis && typeof parsed.diagnosis === "object"
        ? normalizeDiagnosis(parsed.diagnosis, parsed.diagnosis.completedAt)
        : null,
    direction: parsed.direction ?? null,
    chosenPath: parsed.chosenPath ?? null,
    cvSkipped: parsed.cvSkipped ?? false,
    cvReview: parsed.cvReview ?? null,
    linkedIn: parsed.linkedIn ?? null,
    linkedInSkipped: parsed.linkedInSkipped ?? false,
    strategy: parsed.strategy ?? null,
    mockInterview: parsed.mockInterview ?? null,
    skillGap: parsed.skillGap ?? null,
    onboardingPlan: parsed.onboardingPlan ?? null,
    jobSearchDeadline: parsed.jobSearchDeadline ?? null,
    freelanceKit: parsed.freelanceKit ?? null,
    practicalPrep: parsed.practicalPrep ?? null,
    salaryResearch: parsed.salaryResearch ?? null,
    transitionRoadmap: parsed.transitionRoadmap ?? null,
    // Previously dropped on every reload, so role ✓/✗ marks were lost.
    likedRoles: parsed.likedRoles ?? null,
    dislikedRoles: parsed.dislikedRoles ?? null,
    chatMessages: Array.isArray(parsed.chatMessages) ? parsed.chatMessages : [],
    lastVisitedAt: parsed.lastVisitedAt,
  };
}

export function getAdvisorState(profileId: string): AdvisorState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(`${STORAGE_KEY}_${profileId}`);
    if (!raw) return null;
    return hydrateAdvisorState(JSON.parse(raw) as Partial<AdvisorState>);
  } catch {
    return null;
  }
}

/**
 * Never throws: a full localStorage (QuotaExceededError — e.g. 10 archived
 * sessions with long chats) used to crash the advisor screen mid-flow.
 * Returns false if the write failed so callers may react.
 */
export function saveAdvisorState(profileId: string, state: AdvisorState): boolean {
  const key = `${STORAGE_KEY}_${profileId}`;
  try {
    localStorage.setItem(key, JSON.stringify(state));
    return true;
  } catch {
    // Retry once with a trimmed chat history (the largest, least critical part).
    try {
      localStorage.setItem(key, JSON.stringify({ ...state, chatMessages: (state.chatMessages ?? []).slice(-20) }));
      return true;
    } catch (err) {
      console.error("[advisorState] save failed:", err);
      return false;
    }
  }
}

export function createInitialAdvisorState(profile: UserProfile): AdvisorState {
  return {
    userProfile: profile,
    introDismissed: false,
    selfIntroCompleted: false,
    chatMessageCount: 0,
    isPremium: false,
    currentStage: "diagnosis",
    diagnosis: null,
    direction: null,
    chosenPath: null,
    cvSkipped: false,
    cvReview: null,
    linkedIn: null,
    linkedInSkipped: false,
    strategy: null,
    mockInterview: null,
    skillGap: null,
    onboardingPlan: null,
    jobSearchDeadline: null,
    freelanceKit: null,
    practicalPrep: null,
    salaryResearch: null,
    transitionRoadmap: null,
    chatMessages: [],
  };
}

export function touchLastVisited(profileId: string): void {
  if (typeof window === "undefined") return;
  const state = getAdvisorState(profileId);
  if (!state) return;
  saveAdvisorState(profileId, { ...state, lastVisitedAt: new Date().toISOString() });
}

export function advanceStage(current: AdvisorStage): AdvisorStage {
  const idx = STAGE_ORDER.indexOf(current);
  if (idx === -1 || idx === STAGE_ORDER.length - 1) return "done";
  return STAGE_ORDER[idx + 1];
}

export function getOrCreateAdvisorState(
  profileId: string,
  fallbackProfile: UserProfile
): AdvisorState {
  const existing = getAdvisorState(profileId);
  if (existing) return existing;
  const fresh = createInitialAdvisorState(fallbackProfile);
  saveAdvisorState(profileId, fresh);
  return fresh;
}

export function clearAdvisorState(profileId: string): void {
  localStorage.removeItem(`${STORAGE_KEY}_${profileId}`);
}

// ── Completion snapshot (for session comparison) ─────────────────────────────

const SNAPSHOT_KEY = "work_hunter_advisor_snapshot";

export interface CompletionSnapshot {
  completedAt: string;
  cvScore?: number;
  topRoles?: string[];
  chosenPath?: string;
  mbtiType?: string;
}

export function saveCompletionSnapshot(profileId: string, state: AdvisorState): void {
  if (typeof window === "undefined") return;
  const snapshot: CompletionSnapshot = {
    completedAt: new Date().toISOString(),
    cvScore: state.cvReview?.overallScore,
    topRoles: state.diagnosis?.topRoles,
    chosenPath: state.chosenPath ?? undefined,
    mbtiType: state.diagnosis?.mbtiType,
  };
  localStorage.setItem(`${SNAPSHOT_KEY}_${profileId}`, JSON.stringify(snapshot));
}

export function getPreviousSnapshot(profileId: string): CompletionSnapshot | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(`${SNAPSHOT_KEY}_${profileId}`);
    if (!raw) return null;
    return JSON.parse(raw) as CompletionSnapshot;
  } catch {
    return null;
  }
}

// ── Archive ──────────────────────────────────────────────────────────────────

export interface ArchivedAdvisorSession {
  id: string;
  archivedAt: string;
  snapshot: AdvisorState;
}

const ARCHIVE_KEY = "work_hunter_advisor_archive";

export function getAdvisorArchive(profileId: string): ArchivedAdvisorSession[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(`${ARCHIVE_KEY}_${profileId}`);
    if (!raw) return [];
    return JSON.parse(raw) as ArchivedAdvisorSession[];
  } catch {
    return [];
  }
}

export function archiveAdvisorState(profileId: string): void {
  if (typeof window === "undefined") return;
  const current = getAdvisorState(profileId);
  if (!current) return;
  const archive = getAdvisorArchive(profileId);
  archive.unshift({
    id: `${Date.now()}`,
    archivedAt: new Date().toISOString(),
    snapshot: current,
  });
  // Keep at most 10 past sessions; on quota errors keep fewer rather than crash.
  for (const keep of [10, 5, 2]) {
    try {
      localStorage.setItem(`${ARCHIVE_KEY}_${profileId}`, JSON.stringify(archive.slice(0, keep)));
      break;
    } catch {
      /* try a smaller archive */
    }
  }
  clearAdvisorState(profileId);
}

export function migrateGuestToUser(guestId: string, userId: string): void {
  if (typeof window === "undefined") return;
  const userKey = `${STORAGE_KEY}_${userId}`;
  const guestKey = `${STORAGE_KEY}_${guestId}`;
  if (localStorage.getItem(userKey)) return; // user already has their own state
  const guestRaw = localStorage.getItem(guestKey);
  if (!guestRaw) return;
  localStorage.setItem(userKey, guestRaw);
  localStorage.removeItem(guestKey);
}
