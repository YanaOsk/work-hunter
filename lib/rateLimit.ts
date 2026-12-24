import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

// Per-user window counters — in-memory, per serverless instance.
// Good enough for basic abuse protection at launch. NOT shared across
// instances: for a hard limit (e.g. paid quotas) use a DB/Redis counter.
const counters = new Map<string, { count: number; resetAt: number }>();
const MAX_TRACKED_KEYS = 5000;

interface RateLimitOptions {
  windowMs?: number;  // default 60 000 (1 min)
  maxRequests?: number; // default 20
  /**
   * Separate counter namespace. Without it every route shared ONE counter per
   * user, so e.g. Scout chat traffic used up the advisor chat allowance.
   */
  bucket?: string;
}

function pruneExpired(now: number) {
  if (counters.size < MAX_TRACKED_KEYS) return;
  for (const [k, v] of counters) if (now > v.resetAt) counters.delete(k);
}

/** Pure counter logic (exported for tests). Returns seconds until reset when limited, else null. */
export function hitCounter(key: string, windowMs: number, maxRequests: number, now = Date.now()): number | null {
  pruneExpired(now);
  const entry = counters.get(key);
  if (!entry || now > entry.resetAt) {
    counters.set(key, { count: 1, resetAt: now + windowMs });
    return null;
  }
  entry.count++;
  if (entry.count > maxRequests) return Math.ceil((entry.resetAt - now) / 1000);
  return null;
}

export function resetRateLimitsForTests() {
  counters.clear();
}

export async function checkRateLimit(
  req: NextRequest,
  opts: RateLimitOptions = {},
): Promise<NextResponse | null> {
  const { windowMs = 60_000, maxRequests = 20, bucket = "default" } = opts;

  const session = await getServerSession(authOptions);
  const who = session?.user?.email ?? req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "anon";
  const retryAfter = hitCounter(`${bucket}:${who}`, windowMs, maxRequests);

  if (retryAfter !== null) {
    return NextResponse.json(
      { error: "יותר מדי בקשות — נסה שוב בעוד דקה" },
      { status: 429, headers: { "Retry-After": String(retryAfter) } },
    );
  }
  return null; // ok
}
