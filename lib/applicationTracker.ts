import { ApplicationStatus, JobApplication, JobResult } from "./types";

const TRACKER_KEY = "work_hunter_tracker";

export function getApplications(profileId: string): JobApplication[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(`${TRACKER_KEY}_${profileId}`);
    if (!raw) return [];
    return JSON.parse(raw) as JobApplication[];
  } catch {
    return [];
  }
}

function saveApplications(profileId: string, apps: JobApplication[]): void {
  localStorage.setItem(`${TRACKER_KEY}_${profileId}`, JSON.stringify(apps));
  syncToServerAsync(apps);
}

function syncToServerAsync(apps: JobApplication[]): void {
  if (typeof window === "undefined") return;
  fetch("/api/tracker", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ applications: apps }),
  }).catch(() => {});
}

export async function loadFromServer(): Promise<{ applications: JobApplication[]; removed: string[] } | null> {
  try {
    const res = await fetch("/api/tracker");
    if (!res.ok) return null;
    const data = await res.json();
    return Array.isArray(data.applications) ? { applications: data.applications, removed: Array.isArray(data.removed) ? data.removed : [] } : null;
  } catch {
    return null;
  }
}

/** החשבון קובע. מהמכשיר מתווסף רק מה שלא קיים בחשבון ולא נמחק ממכשיר אחר. */
export function mergeApplications(local: JobApplication[], server: JobApplication[], removed: string[]) {
  const known = new Set([...server.map((a) => a.id), ...removed]);
  const missing = local.filter((a) => !known.has(a.id));
  return { merged: [...server, ...missing], missing };
}

export async function mergeWithServer(profileId: string): Promise<void> {
  const server = await loadFromServer();
  if (!server) return;
  const { merged, missing } = mergeApplications(getApplications(profileId), server.applications, server.removed);
  localStorage.setItem(`${TRACKER_KEY}_${profileId}`, JSON.stringify(merged));
  // משרות שהיו שמורות רק במכשיר הזה עולות עכשיו לחשבון
  if (missing.length > 0) syncToServerAsync(missing);
}

export function addApplication(profileId: string, job: JobResult): JobApplication {
  const apps = getApplications(profileId);
  const existing = apps.find((a) => a.id === job.id);
  if (existing) return existing;
  const newApp: JobApplication = {
    id: job.id,
    job,
    status: "saved",
    savedAt: new Date().toISOString(),
  };
  saveApplications(profileId, [newApp, ...apps]);
  return newApp;
}

export function removeApplication(profileId: string, jobId: string): void {
  const apps = getApplications(profileId).filter((a) => a.id !== jobId);
  localStorage.setItem(`${TRACKER_KEY}_${profileId}`, JSON.stringify(apps));
  fetch(`/api/tracker?id=${encodeURIComponent(jobId)}`, { method: "DELETE" }).catch(() => {});
}

export function updateApplicationStatus(
  profileId: string,
  jobId: string,
  status: ApplicationStatus
): void {
  const apps = getApplications(profileId).map((a) => {
    if (a.id !== jobId) return a;
    return {
      ...a,
      status,
      appliedAt: status === "applied" && !a.appliedAt ? new Date().toISOString() : a.appliedAt,
    };
  });
  saveApplications(profileId, apps);
}

export function updateApplicationNotes(profileId: string, jobId: string, notes: string): void {
  const apps = getApplications(profileId).map((a) =>
    a.id === jobId ? { ...a, notes } : a
  );
  saveApplications(profileId, apps);
}

export function isJobSaved(profileId: string, jobId: string): boolean {
  return getApplications(profileId).some((a) => a.id === jobId);
}

export function saveCoverLetter(profileId: string, jobId: string, letter: string): void {
  const apps = getApplications(profileId).map((a) =>
    a.id === jobId ? { ...a, coverLetter: letter } : a
  );
  saveApplications(profileId, apps);
}

export function updateInterviewDate(profileId: string, jobId: string, date: string | null): void {
  const apps = getApplications(profileId).map((a) =>
    a.id === jobId ? { ...a, interviewDate: date ?? undefined } : a
  );
  saveApplications(profileId, apps);
}

export function addManualApplication(
  profileId: string,
  title: string,
  company: string,
  url: string
): JobApplication {
  const apps = getApplications(profileId);
  const id = `manual_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const newApp: JobApplication = {
    id,
    job: {
      id,
      title,
      company: company || "—",
      location: "",
      url: url || "#",
      description: "",
      matchScore: 0,
      matchReasons: [],
      isRemote: false,
      source: "Manual",
    },
    status: "saved",
    savedAt: new Date().toISOString(),
  };
  saveApplications(profileId, [newApp, ...apps]);
  return newApp;
}
