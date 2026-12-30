import { describe, it, expect, vi, beforeEach } from "vitest";
import { mergeApplications, removeApplication } from "@/lib/applicationTracker";
import { gateFacts, gateLines } from "@/lib/gateFacts";
import { scoutContext } from "@/components/advisor/ScoutNext";
import type { AdvisorState, JobApplication } from "@/lib/types";

const app = (id: string) => ({ id, status: "saved", savedAt: "2026-12-30", job: { id } }) as unknown as JobApplication;

describe("משרות שמורות בין מכשירים", () => {
  it("מוסיף מהמכשיר רק מה שחסר בחשבון, ולא מחזיר מה שנמחק במכשיר אחר", () => {
    const { merged, missing } = mergeApplications([app("a"), app("b"), app("c")], [app("a"), app("z")], ["b"]);
    expect(merged.map((x) => x.id)).toEqual(["a", "z", "c"]);
    expect(missing.map((x) => x.id)).toEqual(["c"]);
  });

  describe("מחיקה", () => {
    beforeEach(() => { localStorage.clear(); });
    it("מוחקת רק את המשרה הזאת מהחשבון", () => {
      const f = vi.fn(async (_u: string, _o?: RequestInit) => new Response("{}"));
      vi.stubGlobal("fetch", f);
      localStorage.setItem("work_hunter_tracker_p", JSON.stringify([app("a"), app("b")]));
      removeApplication("p", "a");
      expect(f.mock.calls.map((c) => [c[0], c[1]?.method])).toEqual([["/api/tracker?id=a", "DELETE"]]);
      expect(JSON.parse(localStorage.getItem("work_hunter_tracker_p")!)).toHaveLength(1);
      vi.unstubAllGlobals();
    });
  });
});

describe("מה מספרים על משרות נעולות", () => {
  const jobs = [
    { matchScore: 94, isRemote: true, location: "רמת גן", title: "סודי" },
    { matchScore: 70, isRemote: false, location: "תל אביב, רמת גן" },
    { matchScore: 60, isRemote: false, location: "חיפה" },
  ];
  it("רק מספרים, בלי שם משרה", () => {
    const l = gateLines(gateFacts(jobs, "רמת גן, ישראל"), true);
    expect(l).toEqual(["ההתאמה הכי גבוהה: 94%", "2 משרות ברמת גן", "משרה אחת מהבית"]);
    expect(l.join()).not.toContain("סודי");
  });
  it("לא מציג אפסים או התאמה נמוכה", () => {
    expect(gateLines(gateFacts([{ matchScore: 45, isRemote: false, location: "אילת" }], undefined), true)).toEqual([]);
  });
});

it("מהייעוץ לסקאוט: תפקידים שאהבו קודם, בלי מה שלא אהבו", () => {
  const c = scoutContext({ likedRoles: ["רכזת"], dislikedRoles: ["מנהלת"], chosenPath: "employee", diagnosis: { topRoles: ["מנהלת", "רכזת", "מפיקה"], strengths: ["סדר"] }, userProfile: { parsedData: { location: "חולון" } } } as unknown as AdvisorState);
  expect(c).toBe("תפקידים שמתאימים לי: רכזת, מפיקה\nמסלול: שכיר\nחוזקות: סדר\nאזור: חולון");
});
