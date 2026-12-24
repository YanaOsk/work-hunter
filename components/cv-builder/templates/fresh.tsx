// New templates (2026-12): Meridian, Atlas, Canvas, Ivory, Plain ATS, Scholar, Campus.

import React from "react";
import { FONT } from "../cvFonts";
import { mix } from "@/lib/cvColors";
import {
  BODY, ContactItem, ContactLine, Ctx, Dates, Desc, EmptyNote, HAIR, INK, Icon, Kind, Look, MUTED,
  Name, Paper, PhotoOrInitials, Sections, Title, orgLine,
} from "./kit";

// ─── Meridian — conservative professional ─────────────────────────────────────

export function MeridianTemplate({ c }: { c: Ctx }) {
  const look: Look = {
    heading: (t) => (
      <h2 className="text-[13px] font-bold px-2.5 py-[5px] mb-2.5" style={{ color: INK, background: "#f1f2f4", borderInlineStart: `3px solid ${c.fill}` }}>{t}</h2>
    ),
    entry: (e) => (
      <div>
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <h3 className="text-[13.5px] font-bold" style={{ color: INK }}>{e.title || "—"}</h3>
          <Dates e={e} className="text-[12px]" style={{ color: BODY }} />
        </div>
        {orgLine(e) && <div className="text-[12.5px] italic" style={{ color: BODY }}>{orgLine(e)}</div>}
        {e.note && <div className="text-[12px]" style={{ color: MUTED }}>{e.note}</div>}
        <Desc text={e.description} className="text-[12.75px] leading-[1.6] mt-1" marker="▪" markerColor={c.ink} />
      </div>
    ),
    para: (t) => <p className="text-[13px] leading-[1.65] whitespace-pre-wrap">{t}</p>,
    skills: (l) => (
      <div className="grid grid-cols-3 gap-x-4 gap-y-1">
        {l.map((s, i) => <div key={i} className="text-[12.5px] flex gap-2"><span style={{ color: c.ink }}>▪</span>{s}</div>)}
      </div>
    ),
    langs: (l) => <p className="text-[12.5px]">{l.join("  ·  ")}</p>,
    gap: 18,
    entryGap: 12,
  };
  return (
    <Paper c={c} font={FONT.plex}>
      <header className="px-11 pt-10 pb-5 flex items-center gap-5">
        <PhotoOrInitials c={c} showInitials={false} className="w-[80px] h-[80px] rounded-[3px]" />
        <div className="flex-1 min-w-0">
          <h1 className="text-[28px] font-bold leading-tight" style={{ color: INK }}><Name c={c} /></h1>
          <p className="text-[14px] font-medium mt-0.5" style={{ color: BODY }}><Title c={c} /></p>
        </div>
        {c.contacts.length > 0 && (
          <div className="grid grid-cols-2 gap-x-5 gap-y-1.5 text-[11.5px] max-w-[52%]" style={{ color: BODY }}>
            {c.contacts.map((ct) => <ContactItem key={ct.kind} ct={ct} iconColor={c.ink} />)}
          </div>
        )}
      </header>
      <div className="mx-11 h-px" style={{ background: INK }} />
      <div className="px-11 pt-6 pb-11">
        <EmptyNote c={c} />
        <Sections c={c} look={look} />
      </div>
    </Paper>
  );
}

// ─── Atlas — deep-colour L shape ──────────────────────────────────────────────

export function AtlasTemplate({ c }: { c: Ctx }) {
  const panel = c.deep;
  const light = mix(c.fill, "#ffffff", 0.55);
  const sideLook: Look = {
    heading: (t) => <h2 className="text-[12px] font-bold tracking-[0.05em] mb-2" style={{ color: light }}>{t}</h2>,
    entry: (e) => (
      <div>
        <div className="text-[12.5px] font-semibold" style={{ color: "#fff" }}>{e.title || "—"}</div>
        {e.org && <div className="text-[11.5px]" style={{ color: "#cfd3da" }}>{e.org}</div>}
        <Dates e={e} className="block text-[11px]" style={{ color: "#a9afba" }} />
        {e.note && <div className="text-[11px]" style={{ color: "#a9afba" }}>{e.note}</div>}
      </div>
    ),
    para: (t) => <p className="text-[12px]">{t}</p>,
    skills: (l) => (
      <div>{l.map((s, i) => <div key={i} className="text-[12px] py-[5px]" style={{ borderBottom: "1px solid rgba(255,255,255,0.14)" }}>{s}</div>)}</div>
    ),
    gap: 22,
    entryGap: 10,
  };
  const mainLook: Look = {
    heading: (t, k) => (
      <div className="flex items-center gap-2 mb-3">
        <Icon name={k} size={16} color={c.ink} />
        <h2 className="text-[15px] font-bold" style={{ color: INK }}>{t}</h2>
      </div>
    ),
    entry: (e) => (
      <div>
        <h3 className="text-[14px] font-bold" style={{ color: INK }}>{e.title || "—"}</h3>
        <div className="text-[12.5px] flex flex-wrap gap-x-2">
          {orgLine(e) && <span className="font-semibold" style={{ color: c.ink }}>{orgLine(e)}</span>}
          <Dates e={e} style={{ color: MUTED }} />
        </div>
        <Desc text={e.description} className="text-[12.75px] leading-[1.65] mt-1" markerColor={c.ink} />
      </div>
    ),
    para: (t) => <p className="text-[13px] leading-[1.7] whitespace-pre-wrap">{t}</p>,
    skills: () => null,
    gap: 22,
  };
  return (
    <Paper c={c} font={FONT.assistant} className="flex flex-col">
      <div className="grid flex-1" style={{ gridTemplateColumns: "29% 1fr", gridTemplateRows: "auto 1fr" }}>
        <div className="flex items-center justify-center py-8" style={{ background: panel }}>
          <PhotoOrInitials c={c} className="w-[104px] h-[104px] rounded-full"
            style={{ border: "3px solid #fff" }}
            initialsStyle={{ background: "rgba(255,255,255,0.12)", color: "#fff", fontSize: 34, fontWeight: 700 }} />
        </div>
        <header className="flex flex-col justify-center px-9 py-8" style={{ background: panel }}>
          <h1 className="text-[32px] font-bold leading-[1.1]" style={{ color: "#fff" }}><Name c={c} faded="rgba(255,255,255,0.45)" /></h1>
          <p className="text-[15px] font-semibold mt-1.5" style={{ color: light }}><Title c={c} faded="rgba(255,255,255,0.45)" /></p>
        </header>
        <aside className="px-6 pt-7 pb-10" style={{ background: panel, color: "#fff" }}>
          {c.contacts.length > 0 && (
            <div className="space-y-2 mb-7 text-[11.5px]" style={{ color: "#e3e6eb" }}>
              {c.contacts.map((ct) => <div key={ct.kind}><ContactItem ct={ct} iconColor={light} /></div>)}
            </div>
          )}
          <Sections c={c} kinds={["skills", "languages", "military"]} look={sideLook} />
        </aside>
        <main className="min-w-0 px-9 pt-8 pb-10">
          <EmptyNote c={c} />
          <Sections c={c} kinds={["summary", "experience", "education", "volunteering"]} look={mainLook} />
        </main>
      </div>
    </Paper>
  );
}

// ─── Canvas — creative poster ─────────────────────────────────────────────────

export function CanvasTemplate({ c }: { c: Ctx }) {
  const full = c.data.personal.fullName?.trim() || "";
  const [first, ...rest] = full.split(/\s+/);
  const look: Look = {
    heading: (t) => (
      <h2 className="text-[20px] mb-3.5" style={{
        color: INK, fontFamily: FONT.secular, textDecorationLine: "underline", textDecorationStyle: "wavy",
        textDecorationColor: c.fill, textDecorationThickness: 2, textUnderlineOffset: 7,
      }}>{t}</h2>
    ),
    entry: (e) => (
      <div className="h-full px-3.5 py-3 rounded-b-[6px]" style={{ background: "#f6f6f7", borderTop: `4px solid ${c.fill}` }}>
        <Dates e={e} className="block text-[11px] font-bold" style={{ color: c.ink }} />
        <h3 className="text-[14px] font-bold leading-snug" style={{ color: INK }}>{e.title || "—"}</h3>
        {orgLine(e) && <div className="text-[12.5px] font-medium" style={{ color: BODY }}>{orgLine(e)}</div>}
        {e.note && <div className="text-[12px]" style={{ color: MUTED }}>{e.note}</div>}
        <Desc text={e.description} className="text-[12.5px] leading-[1.6] mt-1" markerColor={c.ink} />
      </div>
    ),
    grid: (k: Kind) => k === "experience" || k === "education",
    para: (t) => <p className="text-[13.5px] leading-[1.7] whitespace-pre-wrap">{t}</p>,
    skills: (l) => (
      <div className="flex flex-wrap gap-2">
        {l.map((s, i) => <span key={i} className="text-[12px] font-semibold px-2.5 py-1.5" style={{ border: `1.5px solid ${INK}`, color: INK }}>{s}</span>)}
      </div>
    ),
    langs: (l) => <p className="text-[13px]">{l.join("   ✕   ")}</p>,
    gap: 26,
    entryGap: 12,
  };
  return (
    <Paper c={c} font={FONT.rubik}>
      <div aria-hidden className="absolute top-[-36px] end-[18px] text-[230px] leading-none select-none" style={{ color: c.tint, fontFamily: FONT.secular }}>
        <bdi>{first?.[0] ?? ""}</bdi>
      </div>
      <header className="relative px-11 pt-12 pb-8 flex items-end gap-7">
        <div className="flex-1 min-w-0">
          <h1 className="text-[54px] leading-[0.98]" style={{ fontFamily: FONT.secular, color: INK }}>
            {full ? (
              <bdi>
                <span className="block">{first}</span>
                {rest.length > 0 && <span className="block" style={{ color: c.ink }}>{rest.join(" ")}</span>}
              </bdi>
            ) : <Name c={c} />}
          </h1>
          <p className="text-[15px] font-medium mt-3" style={{ color: BODY }}><Title c={c} /></p>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11.5px]">
            {c.contacts.map((ct) => <ContactItem key={ct.kind} ct={ct} iconColor={c.ink} />)}
          </div>
        </div>
        {c.data.personal.photo && (
          <div className="relative w-[112px] h-[112px] flex-shrink-0 me-2 mb-2">
            <div className="absolute inset-0 translate-x-2 translate-y-2" style={{ background: c.fill }} />
            <PhotoOrInitials c={c} showInitials={false} className="relative w-[112px] h-[112px]" />
          </div>
        )}
      </header>
      <div className="relative px-11 pb-11">
        <EmptyNote c={c} />
        <Sections c={c} look={look} />
      </div>
    </Paper>
  );
}

// ─── Ivory — minimal luxury ───────────────────────────────────────────────────

export function IvoryTemplate({ c }: { c: Ctx }) {
  const diamond = (size = 6) => <span aria-hidden className="inline-block rotate-45" style={{ width: size, height: size, background: c.ink }} />;
  const look: Look = {
    heading: (t) => (
      <div className="flex items-center justify-center gap-3 mb-4">
        {diamond()}
        <h2 className="text-[18px] tracking-[0.06em]" style={{ color: INK, fontFamily: FONT.bellefair }}>{t}</h2>
        {diamond()}
      </div>
    ),
    entry: (e) => (
      <div>
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <h3 className="text-[14.5px] font-semibold" style={{ color: INK }}>{e.title || "—"}</h3>
          <Dates e={e} className="text-[11.5px] tracking-[0.08em]" style={{ color: MUTED }} />
        </div>
        {orgLine(e) && <div className="text-[13px] italic" style={{ color: MUTED }}>{orgLine(e, " — ")}</div>}
        {e.note && <div className="text-[12px]" style={{ color: MUTED }}>{e.note}</div>}
        <Desc text={e.description} className="text-[13px] leading-[1.8] mt-1" markerColor={c.ink} marker="·" />
      </div>
    ),
    para: (t, k) => <p className={`text-[13.5px] leading-[1.85] whitespace-pre-wrap ${k === "summary" ? "text-center" : ""}`}>{t}</p>,
    skills: (l) => (
      <div className="flex flex-wrap justify-center items-center gap-x-2.5 gap-y-1 text-[13px] leading-[1.9]" style={{ color: INK }}>
        {l.map((s, i) => <React.Fragment key={i}>{i > 0 && diamond(4)}<span>{s}</span></React.Fragment>)}
      </div>
    ),
    gap: 30,
    entryGap: 16,
  };
  return (
    <Paper c={c} font={FONT.assistant} style={{ color: "#4a4d55" }}>
      <header className="px-16 pt-14 pb-8 flex flex-col items-center text-center">
        {c.data.personal.photo && (
          <div className="p-[3px] rounded-full mb-4" style={{ border: `1px solid ${c.ink}` }}>
            <PhotoOrInitials c={c} showInitials={false} className="w-[74px] h-[74px] rounded-full" />
          </div>
        )}
        <h1 className="text-[40px] leading-tight tracking-[0.04em]" style={{ color: INK, fontFamily: FONT.bellefair }}><Name c={c} /></h1>
        <p className={`text-[12.5px] mt-2 ${c.rtl ? "tracking-[0.06em]" : "tracking-[0.22em]"}`} style={{ color: MUTED }}><Title c={c} /></p>
        {c.contacts.length > 0 && (
          <p className="text-[11.5px] mt-4 flex flex-wrap justify-center items-center gap-x-3 gap-y-1">
            {c.contacts.map((ct, i) => (
              <React.Fragment key={ct.kind}>
                {i > 0 && diamond(4)}
                <ContactItem ct={ct} icon={false} />
              </React.Fragment>
            ))}
          </p>
        )}
        <div className="w-16 h-px mt-7" style={{ background: c.ink }} />
      </header>
      <div className="px-16 pb-14">
        <EmptyNote c={c} />
        <Sections c={c} look={look} />
      </div>
    </Paper>
  );
}

// ─── Plain ATS — pure ATS, Arial ──────────────────────────────────────────────

export function PlainAtsTemplate({ c }: { c: Ctx }) {
  const look: Look = {
    heading: (t) => (
      <h2 className="text-[13px] font-bold uppercase tracking-[0.03em] pt-2 mb-1.5" style={{ color: "#000", borderTop: "1px solid #b5b5b5" }}>{t}</h2>
    ),
    entry: (e) => (
      <div style={{ color: "#111" }}>
        <div className="text-[13px]">
          <span className="font-bold">{e.title || "—"}</span>
          {e.org && <span>{", "}{e.org}</span>}
          {e.location && <span>{" — "}{e.location}</span>}
        </div>
        <Dates e={e} className="block text-[12.5px]" />
        {e.note && <div className="text-[12.5px]">{e.note}</div>}
        <Desc text={e.description} className="text-[12.75px] leading-[1.55] mt-0.5" />
      </div>
    ),
    para: (t) => <p className="text-[12.75px] leading-[1.55] whitespace-pre-wrap" style={{ color: "#111" }}>{t}</p>,
    skills: (l) => <p className="text-[12.75px] leading-[1.55]" style={{ color: "#111" }}>{l.join(", ")}</p>,
    gap: 14,
    entryGap: 9,
  };
  return (
    <Paper c={c} font={FONT.arial}>
      <header className="px-12 pt-10 pb-3" style={{ color: "#000" }}>
        <h1 className="text-[24px] font-bold"><Name c={c} /></h1>
        {c.data.personal.title && <p className="text-[13.5px]">{c.data.personal.title}</p>}
        {c.contacts.map((ct) => (
          <div key={ct.kind} className="text-[12px]">{ct.label}: <ContactItem ct={ct} icon={false} /></div>
        ))}
      </header>
      <div className="px-12 pt-1 pb-10">
        <EmptyNote c={c} />
        <Sections c={c} look={look} />
      </div>
    </Paper>
  );
}

// ─── Scholar — academic / management ──────────────────────────────────────────

const SCHOLAR_ORDER: Kind[] = ["summary", "education", "experience", "military", "skills", "languages", "volunteering"];

export function ScholarTemplate({ c }: { c: Ctx }) {
  const look: Look = {
    heading: (t) => (
      <h2 className="text-[15px] font-bold tracking-[0.05em] pt-1.5 mb-2.5" style={{ color: c.ink, fontFamily: FONT.frank, fontVariant: "small-caps", borderTop: `1px solid ${HAIR}` }}>{t}</h2>
    ),
    entry: (e) => (
      <div className="grid gap-x-4" style={{ gridTemplateColumns: "84px 1fr" }}>
        <Dates e={e} yearsOnly sep="–" className="text-[12.5px] pt-[1px]" style={{ color: BODY, fontFamily: FONT.frank }} />
        <div className="min-w-0">
          <h3 className="text-[13.5px] font-semibold" style={{ color: INK }}>{e.title || "—"}</h3>
          {orgLine(e) && <div className="text-[13px] italic" style={{ color: BODY, fontFamily: FONT.frank }}>{orgLine(e)}</div>}
          {e.note && <div className="text-[12px]" style={{ color: MUTED }}>{e.note}</div>}
          <Desc text={e.description} className="text-[12.75px] leading-[1.6] mt-0.5" markerColor={c.ink} marker="–" />
        </div>
      </div>
    ),
    para: (t) => <p className="text-[13px] leading-[1.65] whitespace-pre-wrap">{t}</p>,
    skills: (l) => <p className="text-[13px] leading-[1.65]">{l.join("; ")}</p>,
    gap: 18,
    entryGap: 11,
  };
  return (
    <Paper c={c} font={FONT.plex}>
      <header className="px-12 pt-11 pb-4">
        <h1 className="text-[31px] font-semibold leading-tight" style={{ color: INK, fontFamily: FONT.frank }}><Name c={c} /></h1>
        <p className="text-[15px] italic" style={{ color: BODY, fontFamily: FONT.frank }}><Title c={c} /></p>
        {c.contacts.length > 0 && (
          <p className="text-[12px] mt-2" style={{ color: BODY }}><ContactLine c={c} sep="  ·  " sepColor={c.ink} /></p>
        )}
      </header>
      <div className="mx-12 h-[1.5px]" style={{ background: c.ink }} />
      <div className="px-12 pt-5 pb-11">
        <EmptyNote c={c} />
        <Sections c={c} kinds={SCHOLAR_ORDER} look={look} />
      </div>
    </Paper>
  );
}

// ─── Campus — student / first job ─────────────────────────────────────────────

const CAMPUS_ORDER: Kind[] = ["summary", "education", "skills", "experience", "volunteering", "military", "languages"];

export function CampusTemplate({ c }: { c: Ctx }) {
  const look: Look = {
    heading: (t, k) => (
      <div className="flex items-center gap-2.5 mb-3">
        <span className="w-[28px] h-[28px] rounded-[8px] flex items-center justify-center" style={{ background: c.tint }}>
          <Icon name={k} size={15} color={c.ink} />
        </span>
        <h2 className="text-[15.5px] font-bold" style={{ color: INK }}>{t}</h2>
      </div>
    ),
    entry: (e) => (
      <div className="ps-[38px]">
        <h3 className="text-[14px] font-bold" style={{ color: INK }}>{e.title || "—"}</h3>
        {orgLine(e) && <div className="text-[12.5px] font-semibold" style={{ color: c.ink }}>{orgLine(e)}</div>}
        <Dates e={e} className="block text-[11.5px]" style={{ color: MUTED }} />
        {e.note && <div className="text-[12px]" style={{ color: MUTED }}>{e.note}</div>}
        <Desc text={e.description} className="text-[12.75px] leading-[1.65] mt-1" markerColor={c.ink} />
      </div>
    ),
    para: (t) => <p className="text-[13px] leading-[1.7] whitespace-pre-wrap ps-[38px]">{t}</p>,
    skills: (l) => (
      <div className="flex flex-wrap gap-1.5 ps-[38px]">
        {l.map((s, i) => <span key={i} className="text-[12px] font-medium px-3 py-[3px] rounded-full" style={{ border: `1.5px solid ${c.ink}`, color: c.ink }}>{s}</span>)}
      </div>
    ),
    langs: (l) => (
      <div className="flex flex-wrap gap-x-6 gap-y-1 ps-[38px]">{l.map((s, i) => <span key={i} className="text-[12.5px]">{s}</span>)}</div>
    ),
    gap: 22,
  };
  return (
    <Paper c={c} font={FONT.rubik}>
      <header className="relative px-10 pt-9 pb-16" style={{ background: c.tint }}>
        <div className="flex items-center gap-5">
          <PhotoOrInitials c={c} className="w-[96px] h-[96px] rounded-full"
            style={{ border: "4px solid #fff", boxShadow: `0 0 0 3px ${c.fill}` }}
            initialsStyle={{ background: c.fill, color: "#fff", fontSize: 32, fontWeight: 800 }} />
          <div className="min-w-0">
            <h1 className="text-[30px] font-extrabold leading-tight" style={{ color: INK }}><Name c={c} /></h1>
            <p className="text-[14.5px] font-medium mt-0.5" style={{ color: c.ink }}><Title c={c} /></p>
          </div>
        </div>
        {c.contacts.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5 text-[11.5px]" style={{ color: BODY }}>
            {c.contacts.map((ct) => (
              <span key={ct.kind} className="rounded-full px-2.5 py-[3px] bg-white" style={{ border: `1px solid ${HAIR}` }}>
                <ContactItem ct={ct} size={11} iconColor={c.ink} />
              </span>
            ))}
          </div>
        )}
        <svg aria-hidden viewBox="0 0 600 40" preserveAspectRatio="none" className="absolute bottom-[-1px] left-0 w-full h-[34px]">
          <path d="M0 40 L0 22 C 100 2, 200 2, 300 18 C 400 34, 500 34, 600 14 L600 40 Z" fill="#ffffff" />
        </svg>
      </header>
      <div className="px-10 pt-4 pb-11">
        <EmptyNote c={c} />
        <Sections c={c} kinds={CAMPUS_ORDER} look={look} />
      </div>
    </Paper>
  );
}
