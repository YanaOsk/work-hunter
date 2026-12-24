// The original 13 template ids, redrawn with Work Hunter's own design language
// (ids unchanged so saved CVs keep working).

import React from "react";
import { FONT } from "../cvFonts";
import { mix } from "@/lib/cvColors";
import {
  BODY, ContactItem, ContactLine, Ctx, Dates, Desc, EmptyNote, Entry, HAIR, INK, Kind, Look, MUTED,
  Name, Paper, PhotoOrInitials, Sections, Title, orgLine, rgba, yearOf,
} from "./kit";

const MAIN_KINDS: Kind[] = ["summary", "experience", "education", "military", "volunteering"];

// ─── Nova (slate) ─────────────────────────────────────────────────────────────

export function NovaTemplate({ c }: { c: Ctx }) {
  const look: Look = {
    heading: (t) => (
      <div className="flex items-center gap-2.5 mb-2.5">
        <span className="w-[9px] h-[9px] rounded-[2px]" style={{ background: c.fill }} />
        <h2 className="text-[15px] font-bold" style={{ color: INK }}>{t}</h2>
      </div>
    ),
    entry: (e) => (
      <div>
        <Dates e={e} className="block text-[11px] font-semibold tracking-wide mb-0.5" style={{ color: c.ink }} />
        <h3 className="text-[14px] font-bold leading-snug" style={{ color: INK }}>{e.title || "—"}</h3>
        {(e.org || e.location) && (
          <div className="text-[12.5px]">
            <span className="font-medium" style={{ color: BODY }}>{e.org}</span>
            {e.location && <span style={{ color: MUTED }}>{e.org ? " · " : ""}{e.location}</span>}
          </div>
        )}
        {e.note && <div className="text-[12px] mt-0.5" style={{ color: MUTED }}>{e.note}</div>}
        <Desc text={e.description} className="text-[12.75px] leading-[1.65] mt-1.5" markerColor={c.ink} />
      </div>
    ),
    para: (t) => <p className="text-[13px] leading-[1.7] whitespace-pre-wrap">{t}</p>,
    skills: (l) => (
      <div className="grid grid-cols-3 gap-x-4 gap-y-1.5">
        {l.map((s, i) => (
          <div key={i} className="flex items-center gap-2 text-[12.5px]">
            <span className="w-[5px] h-[5px] flex-shrink-0" style={{ border: `1.5px solid ${c.ink}` }} />{s}
          </div>
        ))}
      </div>
    ),
    langs: (l) => (
      <div className="grid grid-cols-2 gap-x-4 gap-y-1.5">
        {l.map((s, i) => <div key={i} className="text-[12.5px]">{s}</div>)}
      </div>
    ),
    gap: 22,
  };
  return (
    <Paper c={c} font={FONT.rubik}>
      <header className="px-10 pt-9 pb-6 flex items-center gap-5" style={{ background: c.tint }}>
        <PhotoOrInitials c={c} className="w-[84px] h-[84px] rounded-[14px]"
          initialsStyle={{ background: c.fill, color: "#fff", fontSize: 30, fontWeight: 700 }} />
        <div className="min-w-0">
          <h1 className="text-[30px] font-bold leading-tight tracking-[-0.01em]" style={{ color: INK }}><Name c={c} /></h1>
          <p className="text-[14px] font-medium mt-1" style={{ color: c.ink }}><Title c={c} /></p>
        </div>
      </header>
      {c.contacts.length > 0 && (
        <div className="px-10 py-3 flex flex-wrap gap-x-5 gap-y-1.5 text-[11.5px] border-b" style={{ borderColor: HAIR }}>
          {c.contacts.map((ct) => <ContactItem key={ct.kind} ct={ct} iconColor={c.ink} />)}
        </div>
      )}
      <div className="px-10 pt-7 pb-10">
        <EmptyNote c={c} />
        <Sections c={c} look={look} />
      </div>
    </Paper>
  );
}

// ─── Nordic (minimal) ─────────────────────────────────────────────────────────

export function NordicTemplate({ c }: { c: Ctx }) {
  const full = c.data.personal.fullName?.trim() || "";
  const [first, ...rest] = full.split(/\s+/);
  const look: Look = {
    heading: (t) => <h2 className="text-[19px] font-light mb-3" style={{ color: INK }}>{t}</h2>,
    entry: (e) => (
      <div>
        <h3 className="text-[14.5px] font-bold leading-snug" style={{ color: INK }}>{e.title || "—"}</h3>
        <div className="text-[12.5px] mt-0.5">
          {orgLine(e) && <span style={{ color: BODY }}>{orgLine(e)}</span>}
          {orgLine(e) && (e.start || e.end) && <span style={{ color: MUTED }}> — </span>}
          <Dates e={e} style={{ color: MUTED }} />
        </div>
        {e.note && <div className="text-[12px] mt-0.5" style={{ color: MUTED }}>{e.note}</div>}
        <Desc text={e.description} className="text-[13px] leading-[1.7] mt-1.5" markerColor={c.ink} />
      </div>
    ),
    para: (t) => <p className="text-[13.5px] leading-[1.75] whitespace-pre-wrap">{t}</p>,
    skills: (l) => (
      <div className="grid grid-cols-3 gap-x-5 gap-y-2">
        {l.map((s, i) => <div key={i} className="text-[12.5px] pt-1.5 border-t" style={{ borderColor: HAIR, color: INK }}>{s}</div>)}
      </div>
    ),
    langs: (l) => (
      <div className="grid grid-cols-2 gap-x-5 gap-y-2">
        {l.map((s, i) => <div key={i} className="text-[12.5px] pt-1.5 border-t" style={{ borderColor: HAIR, color: INK }}>{s}</div>)}
      </div>
    ),
    gap: 26,
  };
  return (
    <Paper c={c} font={FONT.assistant}>
      <header className="px-12 pt-12 flex items-start gap-6">
        <div className="flex-1 min-w-0">
          <h1 className="text-[42px] leading-[1.05] tracking-[-0.01em]" style={{ color: INK }}>
            {full ? (
              <bdi><span className="font-light">{first}</span>{rest.length > 0 && <span className="font-bold"> {rest.join(" ")}</span>}</bdi>
            ) : <Name c={c} />}
          </h1>
          <p className="text-[14px] font-semibold mt-2 tracking-[0.02em]" style={{ color: c.ink }}><Title c={c} /></p>
          <p className="text-[12px] mt-3.5 leading-relaxed" style={{ color: MUTED }}>
            <ContactLine c={c} sep="  /  " sepColor="#c4c8cf" />
          </p>
        </div>
        <PhotoOrInitials c={c} showInitials={false} className="w-[78px] h-[78px]" />
      </header>
      <div className="mx-12 mt-7 h-px" style={{ background: INK }} />
      <div className="px-12 pt-7 pb-12">
        <EmptyNote c={c} />
        <Sections c={c} look={look} />
      </div>
    </Paper>
  );
}

// ─── Sidebar (accent) ─────────────────────────────────────────────────────────

export function SidebarTemplate({ c }: { c: Ctx }) {
  const side = { color: "#fff" };
  const sideHead = (t: string) => <h2 data-cv-head="" className="text-[13px] font-semibold mb-2 mt-6 first:mt-0">{t}</h2>;
  const look: Look = {
    heading: (t) => (
      <h2 className="inline-block text-[15px] font-bold mb-3 pb-[3px]" style={{ color: INK, borderBottom: `3px solid ${c.fill}` }}>{t}</h2>
    ),
    entry: (e) => (
      <div>
        <h3 className="text-[14px] font-semibold" style={{ color: INK }}>{e.title || "—"}</h3>
        <div className="text-[12.5px] flex flex-wrap gap-x-2" style={{ color: MUTED }}>
          {orgLine(e) && <span className="font-medium" style={{ color: BODY }}>{orgLine(e)}</span>}
          {orgLine(e) && (e.start || e.end) && <span aria-hidden>|</span>}
          <Dates e={e} />
        </div>
        {e.note && <div className="text-[12px]" style={{ color: MUTED }}>{e.note}</div>}
        <Desc text={e.description} className="text-[12.75px] leading-[1.65] mt-1.5" markerColor={c.ink} />
      </div>
    ),
    para: (t) => <p className="text-[13px] leading-[1.7] whitespace-pre-wrap">{t}</p>,
    skills: () => null,
    gap: 22,
  };
  return (
    <Paper c={c} font={FONT.plex} className="flex">
      <aside className="w-[31%] flex-shrink-0" style={{ background: c.fill, ...side }}>
        {c.data.personal.photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={c.data.personal.photo} alt="" className="w-full aspect-[4/5] object-cover block" />
        ) : (
          <div className="h-[120px] flex items-end px-6 pb-4 text-[44px] font-bold" style={{ background: "rgba(0,0,0,0.14)" }}>
            <bdi>{c.initials}</bdi>
          </div>
        )}
        <div className="px-6 py-6">
          {c.contacts.length > 0 && (
            <div className="space-y-2.5">
              {c.contacts.map((ct) => (
                <div key={ct.kind}>
                  <div className="text-[10.5px] opacity-75">{ct.label}</div>
                  <div className="text-[12px] break-all"><ContactItem ct={ct} icon={false} /></div>
                </div>
              ))}
            </div>
          )}
          {c.skills.length > 0 && (
            <div className="mt-6">
              {sideHead(c.tx.cvSecSkills)}
              {c.skills.map((s, i) => (
                <div key={i} className="text-[12px] py-[5px]" style={{ borderTop: i ? "1px solid rgba(255,255,255,0.2)" : undefined }}>{s}</div>
              ))}
            </div>
          )}
          {c.langs.length > 0 && (
            <div className="mt-6">
              {sideHead(c.tx.cvSecLanguages)}
              {c.langs.map((s, i) => (
                <div key={i} className="text-[12px] py-[5px]" style={{ borderTop: i ? "1px solid rgba(255,255,255,0.2)" : undefined }}>{s}</div>
              ))}
            </div>
          )}
        </div>
      </aside>
      <main className="flex-1 min-w-0 px-9 pt-10 pb-10">
        <h1 className="text-[32px] font-bold leading-[1.1]" style={{ color: INK }}><Name c={c} /></h1>
        <p className="text-[14px] font-medium mt-1.5 mb-7" style={{ color: c.ink }}><Title c={c} /></p>
        <EmptyNote c={c} />
        <Sections c={c} kinds={MAIN_KINDS} look={look} />
      </main>
    </Paper>
  );
}

// ─── Classic (executive) ──────────────────────────────────────────────────────

export function ClassicTemplate({ c }: { c: Ctx }) {
  const look: Look = {
    heading: (t) => (
      <div className="flex items-center gap-3 mb-3">
        <span className="flex-1 h-px" style={{ background: HAIR }} />
        <h2 className="text-[15px] font-bold tracking-[0.06em]" style={{ color: c.ink, fontVariant: "small-caps" }}>{t}</h2>
        <span className="flex-1 h-px" style={{ background: HAIR }} />
      </div>
    ),
    entry: (e) => (
      <div>
        <h3 className="text-[14.5px] font-bold" style={{ color: INK }}>{e.title || "—"}</h3>
        <div className="flex flex-wrap justify-between gap-x-3 text-[13px] italic" style={{ color: BODY }}>
          <span>{orgLine(e)}</span>
          <Dates e={e} />
        </div>
        {e.note && <div className="text-[12.5px] italic" style={{ color: MUTED }}>{e.note}</div>}
        <Desc text={e.description} className="text-[13px] leading-[1.65] mt-1" markerColor={c.ink} marker="–" />
      </div>
    ),
    para: (t) => <p className="text-[13.5px] leading-[1.7] whitespace-pre-wrap">{t}</p>,
    skills: (l) => <p className="text-[13.5px] leading-[1.7]" style={{ color: INK }}>{l.join(", ")}</p>,
    gap: 20,
  };
  return (
    <Paper c={c} font={FONT.frank}>
      <header className="px-14 pt-12 pb-4 text-center">
        <h1 className="text-[33px] font-medium tracking-[0.05em]" style={{ color: INK, fontVariant: "small-caps" }}><Name c={c} /></h1>
        <p className="text-[14.5px] italic mt-1" style={{ color: BODY }}><Title c={c} /></p>
        <p className="text-[12px] mt-3" style={{ color: BODY }}><ContactLine c={c} sep="   ◦   " sepColor={c.ink} /></p>
      </header>
      <div className="mx-14 h-px" style={{ background: INK }} />
      <div className="px-14 pt-6 pb-12">
        <EmptyNote c={c} />
        <Sections c={c} look={look} />
      </div>
    </Paper>
  );
}

// ─── Code (tech) ──────────────────────────────────────────────────────────────

export function CodeTemplate({ c }: { c: Ctx }) {
  const str = (s: string) => <span style={{ color: c.ink }}>&quot;<bdi>{s}</bdi>&quot;</span>;
  const arrow = c.rtl ? " ← " : " → ";
  const arr = (l: string[]) => (
    <p className="text-[12px] leading-[1.9]" dir="ltr" style={{ textAlign: c.rtl ? "right" : "left" }}>
      [{l.map((s, i) => <React.Fragment key={i}>{i > 0 && ", "}{str(s)}</React.Fragment>)}]
    </p>
  );
  const look: Look = {
    heading: (t) => (
      <h2 className="text-[15px] font-bold mb-2.5" style={{ color: INK }}>
        <span style={{ color: c.ink }}>## </span>{t}
      </h2>
    ),
    entry: (e) => (
      <div>
        <h3 className="text-[13.5px] font-bold" style={{ color: INK }}>{e.title || "—"}</h3>
        <div className="text-[12px]">
          {e.org && <bdi style={{ color: c.ink }}>@{e.org}</bdi>}
          {e.location && <span style={{ color: MUTED }}> {e.location}</span>}
          {(e.start || e.end) && <span style={{ color: MUTED }}>{"  // "}<Dates e={e} sep={arrow} /></span>}
        </div>
        {e.note && <div className="text-[12px]" style={{ color: MUTED }}>{`// ${e.note}`}</div>}
        <Desc text={e.description} className="text-[12.5px] leading-[1.7] mt-1" marker="-" markerColor={c.ink} />
      </div>
    ),
    para: (t, k) => k === "summary"
      ? <p className="text-[12.75px] leading-[1.75] whitespace-pre-wrap ps-3" style={{ borderInlineStart: `3px solid ${rgba(c.fill, 0.35)}` }}>{t}</p>
      : <p className="text-[12.5px] leading-[1.7] whitespace-pre-wrap">{t}</p>,
    skills: arr,
    gap: 22,
  };
  const file = c.rtl ? "קורות_חיים.md" : "resume.md";
  return (
    <Paper c={c} font={FONT.mono} style={{ background: "#fbfbfa" }}>
      <div className="h-[34px] flex items-center gap-2 px-4 border-b" style={{ background: "#eceef1", borderColor: "#dfe2e6" }} dir="ltr">
        <span className="w-[10px] h-[10px] rounded-full" style={{ background: "#ff5f57" }} />
        <span className="w-[10px] h-[10px] rounded-full" style={{ background: "#febc2e" }} />
        <span className="w-[10px] h-[10px] rounded-full" style={{ background: "#28c840" }} />
        <span className="ms-3 text-[11px] px-3 py-1 rounded-t-[5px] bg-[#fbfbfa]" style={{ color: BODY }}>{file}</span>
      </div>
      <div className="px-10 pt-8 pb-10">
        <h1 className="text-[27px] font-bold leading-tight" style={{ color: INK }}>
          <span style={{ color: c.ink }}># </span><Name c={c} />
        </h1>
        <p className="text-[13.5px] mt-1" style={{ color: BODY }}><span style={{ color: c.ink }}>&gt; </span><Title c={c} /></p>
        {c.contacts.length > 0 && (
          <div dir="ltr" className="mt-4 mb-7 rounded-[6px] px-4 py-3 text-[11.5px] grid grid-cols-2 gap-x-6 gap-y-1" style={{ background: "#f1f2f4" }}>
            {c.contacts.map((ct) => (
              <div key={ct.kind} className="flex gap-2 min-w-0">
                <span style={{ color: c.ink }}>{ct.kind}:</span>
                <span className="break-all"><ContactItem ct={ct} icon={false} /></span>
              </div>
            ))}
          </div>
        )}
        <EmptyNote c={c} />
        <Sections c={c} look={look} />
      </div>
    </Paper>
  );
}

// ─── Impact (bold) ────────────────────────────────────────────────────────────

export function ImpactTemplate({ c }: { c: Ctx }) {
  const look: Look = {
    heading: (t) => (
      <h2 className="inline-block text-[15px] px-3 py-1 mb-3" style={{ background: INK, color: "#fff", fontFamily: FONT.secular }}>{t}</h2>
    ),
    entry: (e) => (
      <div>
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <h3 className="text-[15px] font-bold" style={{ color: INK }}>{e.title || "—"}</h3>
          <Dates e={e} className="text-[12px] font-bold" style={{ color: c.ink }} />
        </div>
        {orgLine(e) && <div className="text-[13px] font-medium" style={{ color: BODY }}>{orgLine(e)}</div>}
        {e.note && <div className="text-[12px]" style={{ color: MUTED }}>{e.note}</div>}
        <Desc text={e.description} className="text-[12.75px] leading-[1.65] mt-1.5" markerColor={c.ink} marker="■" />
      </div>
    ),
    para: (t) => <p className="text-[13.5px] leading-[1.7] whitespace-pre-wrap">{t}</p>,
    skills: (l) => (
      <p className="text-[13px] font-semibold leading-[1.9]" style={{ color: INK }}>
        {l.map((s, i) => <React.Fragment key={i}>{i > 0 && <span style={{ color: c.ink }}>{"  /  "}</span>}{s}</React.Fragment>)}
      </p>
    ),
    gap: 24,
  };
  return (
    <Paper c={c} font={FONT.rubik}>
      <header className="px-11 pt-11 pb-6">
        <h1 className="text-[50px] leading-[0.98]" style={{ color: c.ink, fontFamily: FONT.secular }}><Name c={c} /></h1>
        <p className="text-[15px] font-bold mt-3" style={{ color: INK }}><Title c={c} /></p>
        {c.contacts.length > 0 && (
          <p className="text-[12px] mt-3" style={{ color: BODY }}><ContactLine c={c} sep="  ●  " sepColor={c.ink} /></p>
        )}
      </header>
      <div className="mx-11 h-[6px]" style={{ background: INK }} />
      <div className="px-11 pt-7 pb-11">
        <EmptyNote c={c} />
        <Sections c={c} look={look} />
      </div>
    </Paper>
  );
}

// ─── Timeline (elegant) ───────────────────────────────────────────────────────

export function TimelineTemplate({ c }: { c: Ctx }) {
  const entry = (e: Entry) => (
    <div className="grid" style={{ gridTemplateColumns: "62px 1fr" }}>
      <div className="relative flex justify-center">
        <span className="relative z-10 h-fit text-[11px] font-bold px-1.5 py-[3px] rounded-[4px] tabular-nums" style={{ background: c.fill, color: "#fff" }}>
          {yearOf(e.start) || yearOf(e.end) || "•"}
        </span>
        <span className="absolute top-[18px] bottom-[-14px] w-[2px]" style={{ background: HAIR }} />
      </div>
      <div className="pb-1">
        <h3 className="text-[14px] font-semibold" style={{ color: INK }}>{e.title || "—"}</h3>
        {orgLine(e) && <div className="text-[12.5px]" style={{ color: BODY }}>{orgLine(e)}</div>}
        <Dates e={e} className="block text-[11.5px]" style={{ color: MUTED }} />
        {e.note && <div className="text-[12px]" style={{ color: MUTED }}>{e.note}</div>}
        <Desc text={e.description} className="text-[12.75px] leading-[1.65] mt-1" markerColor={c.ink} />
      </div>
    </div>
  );
  const look: Look = {
    heading: (t, _k, i) => (
      <div className="flex items-baseline gap-3 mb-3">
        <span className="text-[26px] font-light tabular-nums leading-none" style={{ color: c.ink }}>{String(i + 1).padStart(2, "0")}</span>
        <h2 className="text-[15px] font-semibold" style={{ color: INK }}>{t}</h2>
      </div>
    ),
    entry,
    para: (t) => <p className="text-[13px] leading-[1.7] whitespace-pre-wrap">{t}</p>,
    skills: (l) => (
      <div className="grid grid-cols-2 gap-x-6 gap-y-1">
        {l.map((s, i) => <div key={i} className="text-[12.5px] flex gap-2"><span style={{ color: c.ink }}>–</span>{s}</div>)}
      </div>
    ),
    langs: (l) => <p className="text-[12.5px]">{l.join("   ·   ")}</p>,
    gap: 24,
    entryGap: 14,
  };
  return (
    <Paper c={c} font={FONT.plex}>
      <header className="px-10 pt-10 pb-7 text-center flex flex-col items-center">
        <PhotoOrInitials c={c} className="w-[92px] h-[92px] rounded-full mb-4"
          style={{ border: "3px solid #fff", boxShadow: `0 0 0 2px ${c.fill}` }}
          initialsStyle={{ background: c.tint, color: c.ink, fontSize: 30, fontWeight: 600 }} />
        <h1 className="text-[28px] font-bold leading-tight" style={{ color: INK }}><Name c={c} /></h1>
        <p className="text-[13.5px] font-medium mt-1" style={{ color: c.ink }}><Title c={c} /></p>
        <div className="mt-3 flex flex-wrap justify-center gap-x-4 gap-y-1 text-[11.5px]">
          {c.contacts.map((ct) => <ContactItem key={ct.kind} ct={ct} iconColor={c.ink} />)}
        </div>
      </header>
      <div className="px-10 pb-11 pt-2">
        <EmptyNote c={c} />
        <Sections c={c} look={look} />
      </div>
    </Paper>
  );
}

// ─── Prism (gradient) ─────────────────────────────────────────────────────────

export function PrismTemplate({ c }: { c: Ctx }) {
  const angle = c.rtl ? 245 : 115;
  const clip = c.rtl ? "polygon(0 0, 100% 0, 100% 100%, 0 84%)" : "polygon(0 0, 100% 0, 100% 84%, 0 100%)";
  const look: Look = {
    heading: (t) => (
      <h2 className="inline-block text-[12.5px] font-semibold px-3 py-[3px] rounded-full mb-3" style={{ background: c.fill, color: "#fff" }}>{t}</h2>
    ),
    entry: (e, _k, i) => (
      <div className={i ? "pt-3" : ""} style={{ borderTop: i ? `1px dashed ${HAIR}` : undefined }}>
        <h3 className="text-[14px] font-bold" style={{ color: INK }}>{e.title || "—"}</h3>
        {orgLine(e) && <div className="text-[12.5px] font-semibold" style={{ color: c.ink }}>{orgLine(e)}</div>}
        <Dates e={e} className="block text-[11.5px]" style={{ color: MUTED }} />
        {e.note && <div className="text-[12px]" style={{ color: MUTED }}>{e.note}</div>}
        <Desc text={e.description} className="text-[12.75px] leading-[1.65] mt-1" markerColor={c.ink} />
      </div>
    ),
    para: (t) => <p className="text-[13px] leading-[1.7] whitespace-pre-wrap">{t}</p>,
    skills: (l) => (
      <div className="flex flex-wrap gap-1.5">
        {l.map((s, i) => (
          <span key={i} className="text-[11.5px] font-medium px-2 py-[2px] rounded-[3px]" style={{ border: `1.5px solid ${c.ink}`, color: c.ink }}>{s}</span>
        ))}
      </div>
    ),
    langs: (l) => <div className="space-y-0.5">{l.map((s, i) => <div key={i} className="text-[12.5px]">{s}</div>)}</div>,
    gap: 22,
  };
  return (
    <Paper c={c} font={FONT.plex}>
      <header className="px-11 pt-10 pb-14"
        style={{ color: "#fff", background: `linear-gradient(${angle}deg, ${c.fill} 0%, ${c.fill} 62%, ${c.deep} 62%, ${c.deep} 100%)`, clipPath: clip }}>
        <h1 className="text-[34px] font-bold leading-tight"><Name c={c} faded="rgba(255,255,255,0.5)" /></h1>
        <p className="text-[15px] mt-1 opacity-90"><Title c={c} faded="rgba(255,255,255,0.5)" /></p>
        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1.5 text-[12px] opacity-95">
          {c.contacts.map((ct) => <ContactItem key={ct.kind} ct={ct} />)}
        </div>
      </header>
      <div className="px-11 pt-4 pb-11">
        <EmptyNote c={c} />
        <Sections c={c} look={look} />
      </div>
    </Paper>
  );
}

// ─── ATS (ats) — serif, monochrome ─────────────────────────────────────────────

export function AtsTemplate({ c }: { c: Ctx }) {
  const black = "#000000";
  const look: Look = {
    heading: (t) => (
      <h2 className="text-[14px] font-bold tracking-[0.04em] mb-2 pb-0.5" style={{ color: black, fontVariant: "small-caps", borderBottom: "0.75px solid #9a9a9a" }}>{t}</h2>
    ),
    entry: (e) => (
      <div>
        <div className="text-[13.5px]" style={{ color: black }}>
          <span className="font-bold">{e.title || "—"}</span>
          {orgLine(e) && <span>{" — "}{orgLine(e)}</span>}
        </div>
        <Dates e={e} className="block text-[12.5px] italic" style={{ color: "#333" }} />
        {e.note && <div className="text-[12.5px]" style={{ color: "#333" }}>{e.note}</div>}
        <Desc text={e.description} className="text-[13px] leading-[1.6] mt-0.5" style={{ color: "#1a1a1a" }} />
      </div>
    ),
    para: (t) => <p className="text-[13px] leading-[1.6] whitespace-pre-wrap" style={{ color: "#1a1a1a" }}>{t}</p>,
    skills: (l) => <p className="text-[13px] leading-[1.6]" style={{ color: "#1a1a1a" }}>{l.join(", ")}</p>,
    gap: 16,
    entryGap: 10,
  };
  return (
    <Paper c={c} font={FONT.frank}>
      <header className="px-[52px] pt-11 pb-4">
        <h1 className="text-[26px] font-bold" style={{ color: black }}><Name c={c} /></h1>
        {c.data.personal.title && <p className="text-[14px]" style={{ color: "#222" }}>{c.data.personal.title}</p>}
        <div className="text-[12px] mt-1.5 flex flex-wrap gap-x-5 gap-y-0.5" style={{ color: "#222" }}>
          {c.contacts.map((ct) => <span key={ct.kind} className="whitespace-nowrap">{ct.label}: <ContactItem ct={ct} icon={false} /></span>)}
        </div>
      </header>
      <div className="px-[52px] pt-2 pb-11">
        <EmptyNote c={c} />
        <Sections c={c} look={look} />
      </div>
    </Paper>
  );
}

// ─── Minimalist (clean) ───────────────────────────────────────────────────────

export function MinimalistTemplate({ c }: { c: Ctx }) {
  const look: Look = {
    heading: (t) => <h2 className="text-[12.5px] font-semibold tracking-[0.04em] mb-2.5" style={{ color: c.ink }}>{t}</h2>,
    entry: (e, _k, i) => (
      <div className={i ? "pt-3.5" : ""} style={{ borderTop: i ? `1px solid ${HAIR}` : undefined }}>
        <h3 className="text-[14.5px] font-semibold" style={{ color: INK }}>{e.title || "—"}</h3>
        <div className="text-[12.5px]" style={{ color: MUTED }}>
          {[e.org, e.location].filter(Boolean).join(" · ")}
          {orgLine(e) && (e.start || e.end) && " · "}
          <Dates e={e} />
        </div>
        {e.note && <div className="text-[12px]" style={{ color: MUTED }}>{e.note}</div>}
        <Desc text={e.description} className="text-[13px] leading-[1.75] mt-1.5" markerColor={c.ink} marker="—" />
      </div>
    ),
    para: (t) => <p className="text-[13.5px] leading-[1.8] whitespace-pre-wrap">{t}</p>,
    skills: (l) => <p className="text-[13px] leading-[1.8]">{l.join("  /  ")}</p>,
    gap: 30,
    entryGap: 14,
  };
  return (
    <Paper c={c} font={FONT.assistant}>
      <header className="px-[60px] pt-14 pb-8 flex items-center gap-6">
        <div className="flex-1 min-w-0">
          <h1 className="text-[34px] font-semibold tracking-[-0.01em] leading-tight" style={{ color: INK }}><Name c={c} /></h1>
          <p className="text-[15px] font-light mt-0.5" style={{ color: BODY }}><Title c={c} /></p>
          <div className="mt-3.5 flex flex-wrap gap-x-5 gap-y-1 text-[12px]" style={{ color: MUTED }}>
            {c.contacts.map((ct) => <ContactItem key={ct.kind} ct={ct} icon={false} />)}
          </div>
        </div>
        <PhotoOrInitials c={c} showInitials={false} className="w-[66px] h-[66px] rounded-full" />
      </header>
      <div className="px-[60px] pb-14">
        <EmptyNote c={c} />
        <Sections c={c} look={look} />
      </div>
    </Paper>
  );
}

// ─── Split ────────────────────────────────────────────────────────────────────

export function SplitTemplate({ c }: { c: Ctx }) {
  const mainLook: Look = {
    heading: (t) => (
      <div className="mb-3">
        <h2 className="text-[15px] font-bold" style={{ color: INK }}>{t}</h2>
        <span className="block w-7 h-[2.5px] mt-1" style={{ background: c.fill }} />
      </div>
    ),
    entry: (e) => (
      <div>
        <h3 className="text-[14px] font-bold" style={{ color: INK }}>{e.title || "—"}</h3>
        {orgLine(e) && <div className="text-[12.5px] font-semibold" style={{ color: BODY }}>{orgLine(e)}</div>}
        <Dates e={e} className="block text-[11.5px]" style={{ color: MUTED }} />
        <Desc text={e.description} className="text-[12.75px] leading-[1.65] mt-1" markerColor={c.ink} />
      </div>
    ),
    para: (t) => <p className="text-[13px] leading-[1.7] whitespace-pre-wrap">{t}</p>,
    skills: () => null,
    gap: 22,
  };
  const sideLook: Look = {
    heading: (t) => <h2 className="text-[12.5px] font-bold mb-2" style={{ color: c.ink }}>{t}</h2>,
    entry: (e) => (
      <div>
        <div className="text-[12.5px] font-semibold" style={{ color: INK }}>{e.title || "—"}</div>
        {e.org && <div className="text-[12px]" style={{ color: BODY }}>{e.org}</div>}
        <Dates e={e} className="block text-[11px]" style={{ color: MUTED }} />
        {e.note && <div className="text-[11.5px]" style={{ color: MUTED }}>{e.note}</div>}
      </div>
    ),
    para: (t) => <p className="text-[12px] leading-[1.6] whitespace-pre-wrap">{t}</p>,
    skills: (l) => (
      <div>{l.map((s, i) => <div key={i} className="text-[12px] py-1" style={{ borderTop: i ? `1px solid ${rgba(c.fill, 0.15)}` : undefined }}>{s}</div>)}</div>
    ),
    gap: 20,
    entryGap: 10,
  };
  return (
    <Paper c={c} font={FONT.plex} className="flex flex-col">
      <header className="px-10 pt-9 pb-6 flex items-start gap-5" style={{ borderBottom: `2px solid ${c.fill}` }}>
        <PhotoOrInitials c={c} showInitials={false} className="w-[72px] h-[72px] rounded-md" />
        <div className="flex-1 min-w-0">
          <h1 className="text-[30px] font-bold leading-tight" style={{ color: INK }}><Name c={c} /></h1>
          <p className="text-[14px] font-medium mt-0.5" style={{ color: c.ink }}><Title c={c} /></p>
        </div>
        <div className="flex flex-col items-end gap-1 text-[11.5px] text-end max-w-[42%]" style={{ color: BODY }}>
          {c.contacts.map((ct) => <ContactItem key={ct.kind} ct={ct} iconColor={c.ink} />)}
        </div>
      </header>
      <div className="flex flex-1">
        <main className="flex-1 min-w-0 px-8 pt-7 pb-10">
          <EmptyNote c={c} />
          <Sections c={c} kinds={["summary", "experience", "volunteering"]} look={mainLook} />
        </main>
        <aside className="w-[35%] flex-shrink-0 px-6 pt-7 pb-10" style={{ background: c.tint }}>
          <Sections c={c} kinds={["education", "skills", "languages", "military"]} look={sideLook} />
        </aside>
      </div>
    </Paper>
  );
}

// ─── Creative ─────────────────────────────────────────────────────────────────

export function CreativeTemplate({ c }: { c: Ctx }) {
  const marker = (strength: number) => `linear-gradient(transparent 60%, ${rgba(c.fill, strength)} 60%)`;
  const look: Look = {
    heading: (t) => (
      <h2 className="mb-3">
        <span className="text-[16px] font-extrabold px-0.5" style={{ color: INK, background: marker(0.28) }}>{t}</span>
      </h2>
    ),
    entry: (e) => (
      <div>
        <h3 className="text-[14.5px] font-bold" style={{ color: INK }}>{e.title || "—"}</h3>
        <div className="text-[12.5px]">
          {e.org && <span className="font-semibold" style={{ color: c.ink }}>{e.org}</span>}
          {e.location && <span style={{ color: MUTED }}>{e.org ? ", " : ""}{e.location}</span>}
          {(e.start || e.end) && <span style={{ color: MUTED }}>{orgLine(e) ? "  •  " : ""}<Dates e={e} /></span>}
        </div>
        {e.note && <div className="text-[12px]" style={{ color: MUTED }}>{e.note}</div>}
        <Desc text={e.description} className="text-[12.75px] leading-[1.65] mt-1" markerColor={c.ink} marker="✦" />
      </div>
    ),
    para: (t) => <p className="text-[13.5px] leading-[1.7] whitespace-pre-wrap">{t}</p>,
    skills: (l) => (
      <div className="flex flex-wrap gap-1.5">
        {l.map((s, i) => <span key={i} className="text-[12px] font-medium px-2.5 py-1 rounded-[6px]" style={{ background: c.fill, color: "#fff" }}>{s}</span>)}
      </div>
    ),
    langs: (l) => (
      <div className="flex flex-wrap gap-x-5 gap-y-1">
        {l.map((s, i) => <span key={i} className="text-[12.5px] flex gap-1.5"><span style={{ color: c.ink }}>✦</span>{s}</span>)}
      </div>
    ),
    gap: 24,
  };
  return (
    <Paper c={c} font={FONT.rubik}>
      <div className="absolute -top-[110px] -end-[110px] w-[320px] h-[320px] rounded-full" style={{ background: c.tint }} />
      <div className="absolute top-[150px] end-[36px] w-[22px] h-[22px] rounded-full" style={{ background: c.fill }} />
      <header className="relative px-11 pt-12 pb-7 flex items-center gap-6">
        <div className="flex-1 min-w-0">
          <h1 className="text-[36px] font-extrabold leading-tight" style={{ color: INK }}>
            <span style={{ background: marker(0.35) }}><Name c={c} /></span>
          </h1>
          <p className="text-[15px] font-medium mt-1.5" style={{ color: BODY }}><Title c={c} /></p>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11.5px]">
            {c.contacts.map((ct) => <ContactItem key={ct.kind} ct={ct} iconColor={c.ink} />)}
          </div>
        </div>
        <PhotoOrInitials c={c} showInitials={false} className="w-[104px] h-[104px] rounded-full" style={{ border: "4px solid #fff", boxShadow: "0 6px 18px rgba(0,0,0,0.15)" }} />
      </header>
      <div className="relative px-11 pb-11">
        <EmptyNote c={c} />
        <Sections c={c} look={look} />
      </div>
    </Paper>
  );
}

// ─── Executive Pro (exec2) ────────────────────────────────────────────────────

export function ExecutiveProTemplate({ c }: { c: Ctx }) {
  const charcoal = "#24272e";
  const light = mix(c.fill, "#ffffff", 0.5);
  const mainLook: Look = {
    heading: (t) => (
      <h2 className="text-[18px] font-semibold mb-3 pb-1 border-b" style={{ color: INK, borderColor: HAIR, fontFamily: FONT.frank }}>{t}</h2>
    ),
    entry: (e) => (
      <div>
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <h3 className="text-[14px] font-bold" style={{ color: INK }}>{e.title || "—"}</h3>
          <Dates e={e} className="text-[11.5px]" style={{ color: MUTED }} />
        </div>
        {orgLine(e) && <div className="text-[12.5px] font-semibold" style={{ color: c.ink }}>{orgLine(e)}</div>}
        <Desc text={e.description} className="text-[12.75px] leading-[1.65] mt-1" markerColor={c.ink} />
      </div>
    ),
    para: (t) => <p className="text-[13px] leading-[1.7] whitespace-pre-wrap">{t}</p>,
    skills: () => null,
    gap: 24,
  };
  const sideLook: Look = {
    heading: (t) => <h2 className="text-[11.5px] font-semibold tracking-[0.08em] mb-2" style={{ color: light }}>{t}</h2>,
    entry: (e) => (
      <div>
        <div className="text-[12.5px] font-semibold" style={{ color: "#fff" }}>{e.title || "—"}</div>
        {e.org && <div className="text-[11.5px]" style={{ color: "#c9ccd2" }}>{e.org}</div>}
        <Dates e={e} className="block text-[11px]" style={{ color: "#9aa0aa" }} />
        {e.note && <div className="text-[11px]" style={{ color: "#9aa0aa" }}>{e.note}</div>}
      </div>
    ),
    para: (t) => <p className="text-[12px] leading-[1.6]">{t}</p>,
    skills: (l) => <div className="space-y-1">{l.map((s, i) => <div key={i} className="text-[12px]">{s}</div>)}</div>,
    gap: 22,
    entryGap: 10,
  };
  return (
    <Paper c={c} font={FONT.plex} className="flex">
      <main className="flex-1 min-w-0 px-10 pt-11 pb-11">
        <div className="ps-4 mb-8" style={{ borderInlineStart: `4px solid ${c.fill}` }}>
          <h1 className="text-[36px] font-medium leading-[1.1]" style={{ color: INK, fontFamily: FONT.frank }}><Name c={c} /></h1>
          <p className="text-[14.5px] mt-1" style={{ color: BODY }}><Title c={c} /></p>
        </div>
        <EmptyNote c={c} />
        <Sections c={c} kinds={["summary", "experience", "volunteering"]} look={mainLook} />
      </main>
      <aside className="w-[32%] flex-shrink-0 px-6 pt-9 pb-10" style={{ background: charcoal, color: "#e4e6ea" }}>
        <PhotoOrInitials c={c} showInitials={false} className="w-[110px] h-[110px] mx-auto mb-6 block" style={{ border: `3px solid ${c.fill}` }} />
        {c.contacts.length > 0 && (
          <div className="space-y-2 mb-7 text-[11.5px]">
            {c.contacts.map((ct) => <div key={ct.kind}><ContactItem ct={ct} iconColor={light} /></div>)}
          </div>
        )}
        <Sections c={c} kinds={["education", "skills", "languages", "military"]} look={sideLook} />
      </aside>
    </Paper>
  );
}

