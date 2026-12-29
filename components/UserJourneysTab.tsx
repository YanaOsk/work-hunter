"use client";

import { useEffect, useState } from "react";
import type { JourneyStatus, JourneySummary } from "@/lib/userJourney";
import type { JourneyWithStory, TimelineItem } from "@/lib/userJourneyData";
import { ltrSpan } from "@/lib/rtl";

const STATUS: Record<JourneyStatus, { label: string; cls: string }> = {
  active: { label: "פעיל", cls: "bg-emerald-500/15 text-emerald-400" },
  quiet: { label: "פרש", cls: "bg-rose-500/15 text-rose-400" },
  never: { label: "נרשם ולא התחיל", cls: "bg-amber-500/15 text-amber-400" },
  paid: { label: "שילם", cls: "bg-purple-500/20 text-purple-300" },
};
const day = (s: string) => new Date(s).toLocaleDateString("he-IL", { day: "numeric", month: "short" });
const moment = (s: string) => new Date(s).toLocaleString("he-IL", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const ago = (d: number) => (d === 0 ? "היום" : d === 1 ? "אתמול" : `לפני ${d} ימים`);

function Card({ j }: { j: JourneyWithStory }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<TimelineItem[] | null>(null);
  const [error, setError] = useState(false);

  function toggle() {
    setOpen(!open);
    if (open || items || !j.tracked) return;
    setError(false);
    fetch(`/api/admin/journeys?email=${encodeURIComponent(j.email)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => setItems(d.timeline))
      .catch(() => setError(true));
  }

  const gone = j.status === "quiet" || j.status === "never";
  return (
    <li className="bg-white/5 border border-white/10 rounded-2xl p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-white font-semibold text-base truncate">{j.name}</p>
          <p className="text-white/50 text-xs truncate">{ltrSpan(j.email)}</p>
        </div>
        <span className={`text-xs font-semibold px-2.5 py-1 rounded-full flex-shrink-0 ${STATUS[j.status].cls}`}>{STATUS[j.status].label}</span>
      </div>

      <p className="text-white/50 text-xs mt-1">נרשם {day(j.createdAt)}. פעילות אחרונה: {ago(j.daysQuiet)}</p>
      <ul className="mt-3 space-y-1.5 list-disc ps-5 marker:text-purple-400">
        {j.story.map((line, i) => <li key={i} className="text-sm text-white/80 leading-relaxed">{line}</li>)}
      </ul>
      {gone && <p className="text-white text-sm font-semibold mt-3">עצר: {j.stoppedAt}</p>}

      <button type="button" onClick={toggle} aria-expanded={open} className="mt-3 min-h-11 text-sm font-medium text-purple-300">
        {open ? "סגירה" : "כל הלחיצות והעמודים"}
      </button>

      {open && (
        <div className="border-t border-white/10 pt-3 space-y-4">
          <ul className="flex flex-wrap gap-1.5">
            {j.steps.map((s) => (
              <li key={s.key} className={`text-xs px-2.5 py-1 rounded-lg border ${s.done ? "bg-purple-600/20 border-purple-500/30 text-purple-300" : "border-white/10 text-white/50"}`}>
                {s.done ? "✓ " : ""}{s.label}
              </li>
            ))}
          </ul>
          <ul className="space-y-1.5">
            {j.steps.filter((s) => s.done).map((s) => (
              <li key={s.key} className="text-sm text-white/80">
                <b className="text-white">{s.label}</b>{s.detail ? `: ${s.detail}` : ""}{s.at ? <span className="text-white/50"> ({day(s.at)})</span> : null}
              </li>
            ))}
          </ul>
          {!j.tracked ? (
            <p className="text-white/50 text-sm">אין עדיין תיעוד של עמודים ולחיצות. הוא יתחיל כשהמשתמש ייכנס שוב.</p>
          ) : error ? (
            <p className="text-rose-400 text-sm">הטעינה נכשלה. סגרו ופתחו שוב.</p>
          ) : !items ? (
            <p className="text-white/50 text-sm">טוען…</p>
          ) : (
            <div>
              <p className="text-white font-semibold text-sm mb-2">עמודים ולחיצות, מהאחרון לראשון</p>
              <ol className="space-y-1.5 max-h-80 overflow-y-auto">
                {items.map((x, i) => (
                  <li key={i} className="text-sm flex gap-3">
                    <span className="text-white/50 text-xs pt-0.5 w-24 flex-shrink-0">{moment(x.at)}</span>
                    <span className="text-white/80 min-w-0 break-words">
                      {x.click ? <>לחיצה על &quot;{x.click}&quot; <span className="text-white/50">({x.page})</span></> : <>כניסה: {x.page}</>}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      )}
    </li>
  );
}

export default function UserJourneysTab() {
  const [data, setData] = useState<{ summary: JourneySummary; journeys: JourneyWithStory[] } | null>(null);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<"all" | JourneyStatus>("all");
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetch("/api/admin/journeys")
      .then(async (r) => { const d = await r.json(); if (!r.ok) throw new Error(d.error); setData(d); })
      .catch(() => setError("טעינת הנתונים נכשלה. רעננו את הדף."));
  }, []);

  if (error) return <p dir="rtl" className="bg-rose-500/10 border border-rose-500/30 rounded-xl px-4 py-3 text-rose-400 text-sm">{error}</p>;
  if (!data) return <p dir="rtl" className="py-20 text-center text-white/50 text-sm">טוען…</p>;

  const { summary: S, journeys } = data;
  const q = search.trim().toLowerCase();
  const list = journeys.filter((j) => (filter === "all" || j.status === filter) && (!q || j.name.toLowerCase().includes(q) || j.email.toLowerCase().includes(q)));
  const max = Math.max(S.total, 1);
  const filters = [
    ["all", "כולם", S.total], ["quiet", "פרשו", S.byStatus.quiet], ["never", "לא התחילו", S.byStatus.never],
    ["active", "פעילים", S.byStatus.active], ["paid", "שילמו", S.byStatus.paid],
  ] as const;

  return (
    <div dir="rtl" className="space-y-6">
      <div className="grid md:grid-cols-2 gap-4">
        <section className="bg-white/5 border border-white/10 rounded-2xl p-5">
          <h2 className="text-white font-semibold text-base mb-4">עד איפה הגיעו</h2>
          <ul className="space-y-3">
            {S.funnel.map((f) => (
              <li key={f.key}>
                <div className="flex justify-between text-sm mb-1"><span className="text-white/80">{f.label}</span><b className="text-white">{f.count}</b></div>
                <div className="h-2 bg-white/10 rounded-full overflow-hidden"><div className="h-full bg-purple-500 rounded-full" style={{ width: `${(f.count / max) * 100}%` }} /></div>
              </li>
            ))}
          </ul>
        </section>
        <section className="bg-white/5 border border-white/10 rounded-2xl p-5">
          <h2 className="text-white font-semibold text-base">איפה פרשו</h2>
          <p className="text-white/50 text-xs mt-1 mb-4">מי שלא היה פעיל שבוע ומעלה ולא שילם</p>
          {S.dropOff.length === 0 ? <p className="text-white/50 text-sm">אף אחד עוד לא פרש.</p> : (
            <ul className="space-y-2.5">
              {S.dropOff.map((d) => (
                <li key={d.place} className="flex justify-between gap-3 text-sm"><span className="text-white/80">{d.place}</span><b className="text-white">{d.count}</b></li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="סינון">
        {filters.map(([id, label, count]) => (
          <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)}
            className={`min-h-11 px-4 rounded-xl text-sm font-medium border ${filter === id ? "bg-purple-600/20 border-purple-500/30 text-purple-300" : "border-white/10 text-white/70"}`}>
            {label} {count}
          </button>
        ))}
      </div>
      <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="חיפוש לפי שם או מייל" aria-label="חיפוש לפי שם או מייל"
        className="w-full min-h-11 bg-white/5 border border-white/10 rounded-xl px-4 text-base text-white placeholder-white/40 focus:outline-none focus:border-purple-500" />

      {list.length === 0 ? <p className="text-white/50 text-sm text-center py-10">אין משתמשים להצגה.</p> : (
        <ul className="grid lg:grid-cols-2 gap-4 items-start">{list.map((j) => <Card key={j.email} j={j} />)}</ul>
      )}
    </div>
  );
}
