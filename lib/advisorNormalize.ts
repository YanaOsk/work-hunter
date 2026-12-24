/**
 * Defensive normalization for AI JSON outputs + compact context builders.
 *
 * The model sometimes returns partial / slightly-off JSON (missing arrays,
 * numbers as strings, extra wrapping). These helpers coerce it into the shape
 * the UI expects so one sloppy field doesn't crash a screen or silently wipe
 * personalization downstream. They are also safe to run on old saved states
 * (localStorage / DB), so they double as a backward-compat layer.
 */
import type {
  AdvisorState,
  CareerPath,
  DiagnosisResult,
  DirectionResult,
  LifePath,
  PathOption,
  SearchStrategy,
} from "./types";

const LIFE_PATHS: LifePath[] = ["employee", "entrepreneur", "studies"];

type Json = Record<string, unknown>;

function isObj(v: unknown): v is Json {
  return !!v && typeof v === "object" && !Array.isArray(v);
}

/** Non-empty trimmed string, or undefined. Numbers are stringified. */
export function str(v: unknown): string | undefined {
  if (typeof v === "string") {
    const s = v.trim();
    return s ? s : undefined;
  }
  if (typeof v === "number" && Number.isFinite(v)) return String(v);
  return undefined;
}

/** Array of non-empty strings. Accepts a single string, or objects with a text-ish field. */
export function strArray(v: unknown, max = 50): string[] {
  const arr = Array.isArray(v) ? v : typeof v === "string" ? [v] : [];
  const out: string[] = [];
  for (const item of arr) {
    let s = str(item);
    if (!s && isObj(item)) s = str(item.text) ?? str(item.title) ?? str(item.name) ?? str(item.step);
    if (s) out.push(s);
    if (out.length >= max) break;
  }
  return out;
}

function clampScore(v: unknown, fallback: number): number {
  const n = typeof v === "string" ? parseFloat(v) : typeof v === "number" ? v : NaN;
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(100, Math.round(n)));
}

/** Some models wrap the payload: {"diagnosis": {...}} / {"result": {...}}. Unwrap one level. */
function unwrap(raw: unknown, expectedKeys: string[]): Json {
  if (!isObj(raw)) return {};
  if (expectedKeys.some((k) => k in raw)) return raw;
  const values = Object.values(raw);
  if (values.length === 1 && isObj(values[0])) return values[0] as Json;
  return raw;
}

// ── Diagnosis ────────────────────────────────────────────────────────────────

function normalizeCareerPath(v: unknown): CareerPath | null {
  if (!isObj(v)) {
    const title = str(v);
    return title ? { title, domain: "", reasoning: "", matchBridge: "" } : null;
  }
  const title = str(v.title) ?? str(v.role) ?? str(v.name);
  if (!title) return null;
  const mr = isObj(v.marketReality) ? v.marketReality : null;
  const path: CareerPath = {
    title,
    domain: str(v.domain) ?? "",
    reasoning: str(v.reasoning) ?? "",
    matchBridge: str(v.matchBridge) ?? "",
  };
  if (mr) {
    path.marketReality = {
      salaryRange: str(mr.salaryRange) ?? "",
      trainingNeeded: str(mr.trainingNeeded) ?? "",
      marketDemand: str(mr.marketDemand) ?? "",
      timeToEntry: str(mr.timeToEntry) ?? "",
    };
  }
  return path;
}

/**
 * Coerces a raw diagnosis into DiagnosisResult.
 * Since the schema change, the model no longer returns topRoles / strengths /
 * summary, yet ~10 downstream tools (skill gap, salary, mock interview, LinkedIn,
 * email…) depend on them. We derive them from careerPaths / reflection when absent.
 */
export function normalizeDiagnosis(raw: unknown, completedAt?: string): DiagnosisResult {
  const d = unwrap(raw, ["careerPaths", "topMessage", "reflection", "topRoles"]);
  const careerPaths = (Array.isArray(d.careerPaths) ? d.careerPaths : [])
    .map(normalizeCareerPath)
    .filter((p): p is CareerPath => !!p)
    .slice(0, 3);

  let topRoles = strArray(d.topRoles, 5);
  if (topRoles.length === 0 && careerPaths.length > 0) {
    topRoles = careerPaths.slice(0, 2).map((p) => p.title);
  }

  const reflection = str(d.reflection);
  const topMessage = str(d.topMessage);
  const legacyTomorrow = str(d.tomorrowStep);
  let weekOneSteps = strArray(d.weekOneSteps, 5);
  if (weekOneSteps.length === 0 && legacyTomorrow) weekOneSteps = [legacyTomorrow];

  const result: DiagnosisResult = {
    completedAt: str(d.completedAt) ?? completedAt ?? new Date().toISOString(),
  };
  const mbti = str(d.mbtiType);
  if (mbti) result.mbtiType = mbti.toUpperCase().slice(0, 4);
  const holland = str(d.hollandCode);
  if (holland) result.hollandCode = holland.toUpperCase().slice(0, 3);
  if (topMessage) result.topMessage = topMessage;
  if (topRoles.length) result.topRoles = topRoles;

  const strengths = strArray(d.strengths, 6);
  if (strengths.length) result.strengths = strengths;
  const env = strArray(d.workEnvironmentFit, 5);
  if (env.length) result.workEnvironmentFit = env;
  const dirs = strArray(d.careerDirections, 6);
  if (dirs.length) result.careerDirections = dirs;

  // Not derived from reflection: the summary screen renders both fields, so
  // copying would show the same paragraph twice.
  const summary = str(d.summary);
  if (summary) result.summary = summary;
  if (reflection) result.reflection = reflection;
  if (careerPaths.length) result.careerPaths = careerPaths;
  if (legacyTomorrow) result.tomorrowStep = legacyTomorrow;
  if (weekOneSteps.length) result.weekOneSteps = weekOneSteps;
  const realism = str(d.realismNote);
  if (realism) result.realismNote = realism;
  return result;
}

/** True when the diagnosis carries enough to be useful (used to decide whether to retry). */
export function isUsableDiagnosis(d: DiagnosisResult): boolean {
  return !!(d.careerPaths?.length || d.topRoles?.length) && !!(d.topMessage || d.reflection || d.summary);
}

// ── Direction ────────────────────────────────────────────────────────────────

function normalizePathOption(v: unknown): PathOption | null {
  if (!isObj(v)) return null;
  const path = str(v.path)?.toLowerCase() as LifePath | undefined;
  if (!path || !LIFE_PATHS.includes(path)) return null;
  const opt: PathOption = {
    path,
    title: str(v.title) ?? path,
    summary: str(v.summary) ?? "",
    pros: strArray(v.pros, 6),
    cons: strArray(v.cons, 6),
    firstSteps: strArray(v.firstSteps, 6),
    fitScore: clampScore(v.fitScore, 50),
  };
  if (v.earningPotential !== undefined) opt.earningPotential = clampScore(v.earningPotential, 50);
  if (v.qualityOfLife !== undefined) opt.qualityOfLife = clampScore(v.qualityOfLife, 50);
  return opt;
}

/** Throws if no usable option came back (so the route returns an error and the client can retry). */
export function normalizeDirection(raw: unknown, completedAt?: string): DirectionResult {
  const d = unwrap(raw, ["options", "recommendedPath"]);
  const seen = new Set<LifePath>();
  const options = (Array.isArray(d.options) ? d.options : [])
    .map(normalizePathOption)
    .filter((o): o is PathOption => {
      if (!o || seen.has(o.path)) return false;
      seen.add(o.path);
      return true;
    });
  if (options.length === 0) throw new Error("Direction result has no valid options");

  let recommended = str(d.recommendedPath)?.toLowerCase() as LifePath | undefined;
  if (!recommended || !options.some((o) => o.path === recommended)) {
    recommended = [...options].sort((a, b) => b.fitScore - a.fitScore)[0].path;
  }
  return {
    recommendedPath: recommended,
    rationale: str(d.rationale) ?? "",
    options,
    completedAt: str(d.completedAt) ?? completedAt ?? new Date().toISOString(),
  };
}

// ── Strategy ─────────────────────────────────────────────────────────────────

export function normalizeStrategy(raw: unknown, completedAt?: string): SearchStrategy {
  const d = unwrap(raw, ["targetCompanies", "thirtyDayPlan", "topLine", "hiddenMarketTips"]);
  const targetCompanies = (Array.isArray(d.targetCompanies) ? d.targetCompanies : [])
    .map((c) => {
      if (typeof c === "string") return c.trim() ? { name: c.trim(), reason: "", size: "" } : null;
      if (!isObj(c)) return null;
      const name = str(c.name) ?? str(c.company);
      return name ? { name, reason: str(c.reason) ?? "", size: str(c.size) ?? "" } : null;
    })
    .filter((c): c is { name: string; reason: string; size: string } => !!c)
    .slice(0, 10);
  const hotJobs = (Array.isArray(d.hotJobs) ? d.hotJobs : [])
    .map((j) => {
      if (!isObj(j)) return null;
      const title = str(j.title);
      return title
        ? { title, company: str(j.company) ?? "", source: str(j.source) ?? "", description: str(j.description) ?? "" }
        : null;
    })
    .filter((j): j is NonNullable<typeof j> => !!j)
    .slice(0, 6);

  const result: SearchStrategy = {
    targetCompanies,
    hiddenMarketTips: strArray(d.hiddenMarketTips, 8),
    networkingPlan: strArray(d.networkingPlan, 8),
    outreachTemplate: str(d.outreachTemplate) ?? "",
    completedAt: str(d.completedAt) ?? completedAt ?? new Date().toISOString(),
  };
  if (hotJobs.length) result.hotJobs = hotJobs;
  const plan = strArray(d.thirtyDayPlan, 10);
  if (plan.length) result.thirtyDayPlan = plan;
  const groups = strArray(d.facebookGroups, 6);
  if (groups.length) result.facebookGroups = groups;
  const topLine = str(d.topLine);
  if (topLine) result.topLine = topLine;
  if (!targetCompanies.length && !plan.length && !result.hiddenMarketTips.length) {
    throw new Error("Strategy result is empty");
  }
  return result;
}

// ── Compact context for prompts ──────────────────────────────────────────────

function clip(s: string | undefined, max: number): string | undefined {
  if (!s) return s;
  return s.length > max ? s.slice(0, max) + "…" : s;
}

/** Drops undefined / empty values so JSON.stringify stays small. */
function compact<T extends Json>(o: T): Partial<T> {
  const out: Json = {};
  for (const [k, v] of Object.entries(o)) {
    if (v === undefined || v === null || v === "") continue;
    if (Array.isArray(v) && v.length === 0) continue;
    out[k] = v;
  }
  return out as Partial<T>;
}

/**
 * Diagnosis context for downstream prompts (direction, strategy, chat…).
 * Includes careerPaths titles + reflection — the old slim version only sent
 * topRoles/strengths/summary, which new-schema diagnoses don't have, so the
 * direction & strategy stages were effectively blind to the diagnosis.
 */
export function slimDiagnosisForPrompt(d: DiagnosisResult | null | undefined, maxText = 400): string {
  if (!d) return "Not completed.";
  const n = normalizeDiagnosis(d, d.completedAt);
  return JSON.stringify(
    compact({
      mbtiType: n.mbtiType,
      hollandCode: n.hollandCode,
      topMessage: clip(n.topMessage, 250),
      topRoles: n.topRoles,
      strengths: n.strengths?.slice(0, 5),
      careerPaths: n.careerPaths?.map((p) =>
        compact({
          title: p.title,
          domain: p.domain,
          salaryRange: p.marketReality?.salaryRange,
          timeToEntry: p.marketReality?.timeToEntry,
        })
      ),
      reflection: clip(n.reflection ?? n.summary, maxText),
      realismNote: clip(n.realismNote, 250),
    })
  );
}

export function slimDirectionForPrompt(
  d: DirectionResult | null | undefined,
  chosenPath: string | null | undefined,
  maxText = 300
): string {
  if (!d) return "Not completed.";
  const chosen = d.options?.find((o) => o.path === chosenPath);
  return JSON.stringify(
    compact({
      recommendedPath: d.recommendedPath,
      chosenPath: chosenPath ?? undefined,
      rationale: clip(d.rationale, maxText),
      chosenTitle: chosen?.title,
      chosenSummary: clip(chosen?.summary, 250),
      chosenFirstSteps: chosen?.firstSteps?.slice(0, 3),
    })
  );
}

export function slimStrategyForPrompt(s: SearchStrategy | null | undefined): string {
  if (!s) return "Not completed.";
  return JSON.stringify(
    compact({
      topLine: clip(s.topLine, 250),
      targetCompanies: s.targetCompanies?.slice(0, 6).map((c) => c.name),
      thirtyDayPlan: s.thirtyDayPlan?.slice(0, 4).map((x) => clip(x, 160)),
    })
  );
}

/** Profile without empty fields, capped. */
export function slimProfileForPrompt(state: Pick<AdvisorState, "userProfile">, maxChars = 1500): string {
  const pd = state.userProfile?.parsedData ?? {};
  const s = JSON.stringify(compact(pd as Json));
  return s.length > maxChars ? s.slice(0, maxChars) + "…" : s;
}
