"use client";

import { useEffect, useState } from "react";

/** חיבור יומן Google — כרטיס עצמאי (עבר מההגדרות לפרופיל). */
export default function GoogleCalendarCard({ he }: { he: boolean }) {
  const [connected, setConnected] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  function flash(msg: string) {
    setNote(msg);
    setTimeout(() => setNote(null), 3500);
  }

  useEffect(() => {
    fetch("/api/calendar/status")
      .then((r) => r.json())
      .then((d) => setConnected(!!d.connected))
      .catch(() => setConnected(false));

    // תוצאת החזרה מ-Google (callback מחזיר ל-/profile?calendar=...)
    const param = new URLSearchParams(window.location.search).get("calendar");
    if (param === "connected") {
      setConnected(true);
      flash(he ? "יומן Google חובר בהצלחה!" : "Google Calendar connected!");
    } else if (param === "error") {
      flash(he ? "שגיאה בחיבור היומן. נסו שוב." : "Error connecting calendar. Try again.");
    }
  }, [he]);

  async function handleConnect() {
    setLoading(true);
    try {
      const res = await fetch("/api/calendar/connect");
      const data = await res.json();
      if (data.url) window.location.href = data.url;
    } finally {
      setLoading(false);
    }
  }

  async function handleDisconnect() {
    if (!window.confirm(he ? "לנתק את יומן Google?" : "Disconnect Google Calendar?")) return;
    setLoading(true);
    try {
      await fetch("/api/calendar/status", { method: "DELETE" });
      setConnected(false);
      flash(he ? "היומן נותק" : "Calendar disconnected");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="bg-white/5 border border-white/10 rounded-3xl p-6 mt-5">
      <div className="flex items-center gap-2 mb-5">
        <div className="w-7 h-7 rounded-lg bg-[#4285F4]/15 border border-[#4285F4]/20 flex items-center justify-center">
          <svg className="w-4 h-4 text-[#4285F4]" viewBox="0 0 24 24" fill="currentColor">
            <path d="M19 4h-1V2h-2v2H8V2H6v2H5C3.89 4 3 4.9 3 6v14c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 16H5V9h14v11zM7 11h5v5H7z"/>
          </svg>
        </div>
        <div>
          <h2 className="text-white font-semibold">{he ? "יומן Google" : "Google Calendar"}</h2>
          <p className="text-white/35 text-xs mt-0.5">
            {he ? "הוסף ראיונות עבודה ישירות ליומן שלך" : "Add job interviews directly to your calendar"}
          </p>
        </div>
      </div>

      {connected === null ? (
        <div className="h-8 bg-white/5 rounded-lg animate-pulse w-32" />
      ) : connected ? (
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-2.5">
            <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-emerald-400 text-sm font-medium">{he ? "מחובר" : "Connected"}</span>
            <span className="text-white/30 text-xs">{he ? "· יומן Google מחובר ופעיל" : "· Google Calendar is connected"}</span>
          </div>
          <button
            onClick={handleDisconnect}
            disabled={loading}
            className="text-xs text-rose-400/70 hover:text-rose-400 border border-rose-500/20 hover:border-rose-500/40 px-3 py-1.5 rounded-lg transition disabled:opacity-40"
          >
            {loading ? "..." : (he ? "נתק" : "Disconnect")}
          </button>
        </div>
      ) : (
        <button
          onClick={handleConnect}
          disabled={loading}
          className="flex items-center gap-2.5 bg-white/[0.06] hover:bg-white/[0.10] border border-white/10 hover:border-[#4285F4]/40 px-4 py-2.5 rounded-xl transition disabled:opacity-50 text-sm font-medium text-white"
        >
          {loading ? (
            <div className="w-4 h-4 border-2 border-white/30 border-t-white/80 rounded-full animate-spin" />
          ) : (
            <svg className="w-4 h-4" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
          )}
          {he ? "חבר יומן Google" : "Connect Google Calendar"}
        </button>
      )}

      {note && <p className="text-white/60 text-xs mt-3">{note}</p>}
    </div>
  );
}
