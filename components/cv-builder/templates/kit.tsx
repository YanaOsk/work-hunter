// Shared building blocks for the CV templates.
//
// Every template receives a normalised `Ctx` (data already split into lists,
// accent shades pre-computed for contrast) and composes the primitives below.
// Elements marked data-cv-keep / data-cv-head are respected by the PDF
// page-break planner in CvBuilderPage.

import React from "react";
import type { CvData } from "@/lib/cvBuilder";
import { deep, fillFor, inkOn, tint, rgba } from "@/lib/cvColors";
import { cvFontVars } from "../cvFonts";

export { rgba };

export type Kind = "summary" | "experience" | "education" | "military" | "skills" | "languages" | "volunteering";

export interface Entry {
  id: string;
  title: string;
  org: string;
  location: string;
  start: string;
  end: string;
  description: string;
  note?: string;
}

export interface Contact {
  kind: "email" | "phone" | "location" | "linkedin" | "website";
  value: string;
  label: string;
}

export interface Ctx {
  data: CvData;
  tx: Record<string, string>;
  dir: "rtl" | "ltr";
  rtl: boolean;
  skills: string[];
  langs: string[];
  isEmpty: boolean;
  exps: Entry[];
  edus: Entry[];
  mil: Entry | null;
  volunteering: string;
  contacts: Contact[];
  initials: string;
  /** raw accent */
  ac: string;
  /** accent readable as text on white */
  ink: string;
  /** accent usable as a fill under white text */
  fill: string;
  /** very dark accent for big panels */
  deep: string;
  /** pale accent background */
  tint: string;
}

export const INK = "#16181d";
export const BODY = "#3b404a";
export const MUTED = "#6b7180";
export const HAIR = "#e4e6ea";

// ── Context ──────────────────────────────────────────────────────────────────

function splitList(s: string): string[] {
  return (s || "").split(/[,\n|]/).map((x) => x.trim()).filter(Boolean);
}

export function makeCtx(data: CvData, tx: Record<string, string>, dir: "rtl" | "ltr"): Ctx {
  const p = data.personal;
  const ac = data.accentColor || "#7c3aed";
  const skills = splitList(data.skills);
  const langs = splitList(data.languages);
  const exps: Entry[] = data.experiences.map((e) => ({
    id: e.id, title: e.role, org: e.company, location: e.location,
    start: e.start, end: e.current ? tx.cvFieldPresent : e.end, description: e.description,
  }));
  const edus: Entry[] = data.educations.map((e) => ({
    id: e.id, title: e.degree, org: e.school, location: e.location,
    start: e.start, end: e.current ? tx.cvFieldPresent : e.end, description: e.description,
  }));
  const m = data.military;
  const mil: Entry | null = m.unit || m.role
    ? {
        id: "mil", title: m.role || m.unit, org: m.role ? m.unit : "", location: "",
        start: m.start, end: m.end, description: "",
        note: m.reserveDuty ? tx.cvFieldMilReserve : undefined,
      }
    : null;
  const volunteering = (data.volunteering || "").trim();
  const rtl = dir === "rtl";
  const contacts: Contact[] = [];
  if (p.email) contacts.push({ kind: "email", value: p.email, label: tx.cvFieldEmail });
  if (p.phone) contacts.push({ kind: "phone", value: p.phone, label: tx.cvFieldPhone });
  if (p.location) contacts.push({ kind: "location", value: p.location, label: tx.cvFieldLocation });
  if (p.linkedin) contacts.push({ kind: "linkedin", value: p.linkedin, label: rtl ? "לינקדאין" : "LinkedIn" });
  if (p.website) contacts.push({ kind: "website", value: p.website, label: rtl ? "אתר" : "Website" });

  const words = (p.fullName || "").trim().split(/\s+/).filter(Boolean);
  const initials = words.length ? (words[0][0] + (words.length > 1 ? words[words.length - 1][0] : "")).toUpperCase() : "";

  return {
    data, tx, dir, rtl, skills, langs, exps, edus, mil, volunteering, contacts, initials,
    isEmpty: !data.summary && !exps.length && !edus.length && !skills.length && !langs.length && !mil && !volunteering,
    ac, ink: inkOn(ac), fill: fillFor(ac), deep: deep(ac), tint: tint(ac),
  };
}

// ── Paper ────────────────────────────────────────────────────────────────────

/**
 * The A4 sheet. Outer div is a size container so the inner sheet can be at
 * least one A4 page tall (141.4% of its width) — sidebars then fill page 1.
 */
export function Paper({ c, font, children, className = "", style }: {
  c: Ctx; font: string; children: React.ReactNode; className?: string; style?: React.CSSProperties;
}) {
  return (
    <div className={`cv-paper ${cvFontVars} bg-white rounded-[4px] shadow-[0_18px_50px_-20px_rgba(0,0,0,0.55)] print:shadow-none overflow-hidden`} style={{ containerType: "inline-size" }}>
      <div
        dir={c.dir}
        lang={c.rtl ? "he" : "en"}
        className={`relative ${className}`}
        style={{ minHeight: "141.4cqw", fontFamily: font, color: BODY, letterSpacing: "normal", lineHeight: 1.5, ...style }}
      >
        {children}
      </div>
    </div>
  );
}

export function EmptyNote({ c, color = "#9aa0ab" }: { c: Ctx; color?: string }) {
  if (!c.isEmpty) return null;
  return <p className="text-center py-10 text-[13px]" style={{ color }}>{c.tx.cvPlaceholder}</p>;
}

// ── Text helpers ─────────────────────────────────────────────────────────────

/** Isolates LTR runs (emails, URLs, phone numbers, English names) inside RTL text. */
export function Ltr({ children }: { children: string }) {
  return <bdi dir={/[a-zA-Z0-9@]/.test(children) && !/[֐-׿]/.test(children) ? "ltr" : undefined}>{children}</bdi>;
}

export function formatDate(s: string): string {
  const v = (s || "").trim();
  const m = /^(\d{4})-(\d{1,2})$/.exec(v);
  if (m) return `${m[2].padStart(2, "0")}/${m[1]}`;
  return v;
}

export function yearOf(s: string): string {
  const m = /(\d{4})/.exec(s || "");
  return m ? m[1] : (s || "");
}

/** "01/2022 – Present" in the reading order of the CV language. */
export function Dates({ e, sep = " – ", yearsOnly = false, className = "", style }: {
  e: Entry; sep?: string; yearsOnly?: boolean; className?: string; style?: React.CSSProperties;
}) {
  const f = yearsOnly ? yearOf : formatDate;
  const a = f(e.start);
  const b = f(e.end);
  if (!a && !b) return null;
  return (
    <span className={`whitespace-nowrap tabular-nums ${className}`} style={style}>
      {a && <bdi>{a}</bdi>}
      {a && b && sep}
      {b && <bdi>{b}</bdi>}
    </span>
  );
}

/** Description with optional bullet lines ("-", "•", "*" at line start). */
export function Desc({ text, className = "", style, marker = "•", markerColor }: {
  text: string; className?: string; style?: React.CSSProperties; marker?: string; markerColor?: string;
}) {
  if (!text?.trim()) return null;
  const lines = text.split("\n").map((l) => l.trimEnd()).filter((l) => l.trim());
  const isBullet = (l: string) => /^\s*[-•*▪·]\s+/.test(l);
  if (!lines.some(isBullet)) {
    return <p className={`whitespace-pre-wrap ${className}`} style={style}>{text.trim()}</p>;
  }
  return (
    <div className={className} style={style}>
      {lines.map((l, i) =>
        isBullet(l) ? (
          <div key={i} className="flex gap-2">
            <span aria-hidden style={{ color: markerColor }} className="flex-shrink-0">{marker}</span>
            <span>{l.replace(/^\s*[-•*▪·]\s+/, "")}</span>
          </div>
        ) : (
          <p key={i}>{l}</p>
        ),
      )}
    </div>
  );
}

export function orgLine(e: Entry, sep = ", "): string {
  return [e.org, e.location].filter(Boolean).join(sep);
}

// ── Icons ────────────────────────────────────────────────────────────────────

const ICONS: Record<string, string> = {
  email: "M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z",
  phone: "M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z",
  location: "M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0zM15 11a3 3 0 11-6 0 3 3 0 016 0z",
  linkedin: "M16 8a6 6 0 016 6v7h-4v-7a2 2 0 00-4 0v7h-4v-7a6 6 0 016-6zM2 9h4v12H2zM4 6a2 2 0 100-4 2 2 0 000 4z",
  website: "M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1",
  experience: "M20 7h-4V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v2H4a1 1 0 00-1 1v11a2 2 0 002 2h14a2 2 0 002-2V8a1 1 0 00-1-1zM10 5h4v2h-4z",
  education: "M12 14l9-5-9-5-9 5 9 5zm0 0l6.16-3.422A12.083 12.083 0 0118.82 17.5 11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z",
  skills: "M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z",
  languages: "M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 9h7M11 21l5-10 5 10M12.751 5C11.783 10.77 8.07 15.61 3 18.129",
  military: "M12 3l8 4v5c0 5-3.5 8.5-8 9-4.5-.5-8-4-8-9V7l8-4z",
  volunteering: "M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z",
  summary: "M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z",
};

export function Icon({ name, size = 12, color = "currentColor", stroke = 2, className = "" }: {
  name: string; size?: number; color?: string; stroke?: number; className?: string;
}) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={stroke}
      strokeLinecap="round" strokeLinejoin="round" className={`flex-shrink-0 ${className}`} aria-hidden>
      <path d={ICONS[name] ?? ICONS.website} />
    </svg>
  );
}

// ── Sections ─────────────────────────────────────────────────────────────────

export const DEFAULT_ORDER: Kind[] = ["summary", "experience", "education", "military", "skills", "languages", "volunteering"];

export function sectionTitle(c: Ctx, k: Kind): string {
  const map: Record<Kind, string> = {
    summary: c.tx.cvSecSummary, experience: c.tx.cvSecExperience, education: c.tx.cvSecEducation,
    military: c.tx.cvSecMilitary, skills: c.tx.cvSecSkills, languages: c.tx.cvSecLanguages,
    volunteering: c.tx.cvSecVolunteering,
  };
  return map[k];
}

export function hasKind(c: Ctx, k: Kind): boolean {
  switch (k) {
    case "summary": return !!c.data.summary?.trim();
    case "experience": return c.exps.length > 0;
    case "education": return c.edus.length > 0;
    case "military": return !!c.mil;
    case "skills": return c.skills.length > 0;
    case "languages": return c.langs.length > 0;
    case "volunteering": return !!c.volunteering;
  }
}

export interface Look {
  heading: (title: string, kind: Kind, index: number) => React.ReactNode;
  entry: (e: Entry, kind: Kind, i: number) => React.ReactNode;
  para: (text: string, kind: Kind) => React.ReactNode;
  skills: (list: string[]) => React.ReactNode;
  langs?: (list: string[]) => React.ReactNode;
  /** px between sections */
  gap?: number;
  /** px between entries */
  entryGap?: number;
  /** lay entries of this kind out in two columns */
  grid?: (kind: Kind) => boolean;
  /** wraps each section (e.g. for a hanging-heading grid) */
  wrap?: (heading: React.ReactNode, body: React.ReactNode, kind: Kind, index: number) => React.ReactNode;
}

export function Sections({ c, kinds = DEFAULT_ORDER, look }: { c: Ctx; kinds?: Kind[]; look: Look }) {
  const present = kinds.filter((k) => hasKind(c, k));
  const gap = look.gap ?? 22;
  const entryGap = look.entryGap ?? 14;
  return (
    <>
      {present.map((k, idx) => {
        let body: React.ReactNode;
        if (k === "summary") body = look.para(c.data.summary.trim(), k);
        else if (k === "volunteering") body = look.para(c.volunteering, k);
        else if (k === "skills") body = look.skills(c.skills);
        else if (k === "languages") body = (look.langs ?? look.skills)(c.langs);
        else {
          const list = k === "experience" ? c.exps : k === "education" ? c.edus : c.mil ? [c.mil] : [];
          const grid = look.grid?.(k) && list.length > 1;
          body = (
            <div style={grid
              ? { display: "grid", gridTemplateColumns: "1fr 1fr", gap: entryGap }
              : { display: "flex", flexDirection: "column", gap: entryGap }}>
              {list.map((e, i) => <div key={e.id} data-cv-keep="">{look.entry(e, k, i)}</div>)}
            </div>
          );
        }
        const heading = <div data-cv-head="">{look.heading(sectionTitle(c, k), k, idx)}</div>;
        return (
          <section key={k} style={{ marginBottom: idx === present.length - 1 ? 0 : gap }}>
            {look.wrap ? look.wrap(heading, body, k, idx) : (<>{heading}{body}</>)}
          </section>
        );
      })}
    </>
  );
}

export function PhotoOrInitials({ c, className = "", style, initialsStyle, showInitials = true }: {
  c: Ctx; className?: string; style?: React.CSSProperties; initialsStyle?: React.CSSProperties; showInitials?: boolean;
}) {
  const src = c.data.personal.photo;
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" className={`object-cover flex-shrink-0 ${className}`} style={style} />;
  }
  if (!showInitials || !c.initials) return null;
  return (
    <div className={`flex items-center justify-center flex-shrink-0 select-none ${className}`} style={{ ...style, ...initialsStyle }}>
      <bdi>{c.initials}</bdi>
    </div>
  );
}

/** Full name, or a faded placeholder while empty. */
export function Name({ c, faded = "#c4c8cf" }: { c: Ctx; faded?: string }) {
  const n = c.data.personal.fullName?.trim();
  return n ? <bdi>{n}</bdi> : <span style={{ color: faded }}>{c.tx.cvPreviewEmptyName}</span>;
}

export function Title({ c, faded = "#c4c8cf" }: { c: Ctx; faded?: string }) {
  const t = c.data.personal.title?.trim();
  return t ? <>{t}</> : <span style={{ color: faded }}>{c.tx.cvPreviewEmptyTitle}</span>;
}

export function ContactItem({ ct, iconColor, size = 12, className = "", style, icon = true }: {
  ct: Contact; iconColor?: string; size?: number; className?: string; style?: React.CSSProperties; icon?: boolean;
}) {
  return (
    <span className={`inline-flex items-center gap-1.5 min-w-0 ${className}`} style={style}>
      {icon && <Icon name={ct.kind} size={size} color={iconColor} />}
      <span className="break-all"><Ltr>{ct.value}</Ltr></span>
    </span>
  );
}

/** Contacts as one text line joined by `sep`. */
export function ContactLine({ c, sep, sepColor, labels = false }: { c: Ctx; sep: string; sepColor?: string; labels?: boolean }) {
  return (
    <>
      {c.contacts.map((ct, i) => (
        <React.Fragment key={ct.kind}>
          {i > 0 && <span aria-hidden style={{ color: sepColor }}>{sep}</span>}
          <span className="whitespace-nowrap">{labels && `${ct.label}: `}<Ltr>{ct.value}</Ltr></span>
        </React.Fragment>
      ))}
    </>
  );
}
