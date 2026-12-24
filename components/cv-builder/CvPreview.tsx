"use client";

import { t } from "@/lib/i18n";
import type { CvData, CvTemplate } from "@/lib/cvBuilder";
import { makeCtx, type Ctx } from "./templates/kit";
import {
  NovaTemplate, NordicTemplate, SidebarTemplate, ClassicTemplate, CodeTemplate, ImpactTemplate, TimelineTemplate,
  PrismTemplate, AtsTemplate, MinimalistTemplate, SplitTemplate, CreativeTemplate, ExecutiveProTemplate,
} from "./templates/restyled";
import {
  MeridianTemplate, AtlasTemplate, CanvasTemplate, IvoryTemplate, PlainAtsTemplate, ScholarTemplate, CampusTemplate,
} from "./templates/fresh";

interface Props {
  data: CvData;
}

export function detectCvDir(data: CvData): "rtl" | "ltr" {
  // Use content-rich fields only (exclude fullName — stays in original language after translation)
  const sample = [
    data.personal.title ?? "",
    data.summary ?? "",
    data.experiences[0]?.role ?? "",
    data.experiences[0]?.description ?? "",
    data.experiences[1]?.description ?? "",
  ].join(" ");
  const hebrew = (sample.match(/[א-ת]/g) ?? []).length;
  const latin  = (sample.match(/[a-zA-Z]/g) ?? []).length;
  const total  = hebrew + latin;
  if (total === 0) return "rtl"; // blank CV — default RTL (Israeli app)
  return hebrew / total > 0.25 ? "rtl" : "ltr";
}

const TEMPLATES: Record<CvTemplate, (p: { c: Ctx }) => React.ReactElement> = {
  slate: NovaTemplate,
  minimal: NordicTemplate,
  accent: SidebarTemplate,
  executive: ClassicTemplate,
  tech: CodeTemplate,
  bold: ImpactTemplate,
  elegant: TimelineTemplate,
  gradient: PrismTemplate,
  ats: AtsTemplate,
  clean: MinimalistTemplate,
  split: SplitTemplate,
  creative: CreativeTemplate,
  exec2: ExecutiveProTemplate,
  meridian: MeridianTemplate,
  atlas: AtlasTemplate,
  canvas: CanvasTemplate,
  ivory: IvoryTemplate,
  plain: PlainAtsTemplate,
  scholar: ScholarTemplate,
  campus: CampusTemplate,
};

export default function CvPreview({ data }: Props) {
  const dir = detectCvDir(data);
  const tx = t[dir === "rtl" ? "he" : "en"] as unknown as Record<string, string>;
  const c = makeCtx(data, tx, dir);
  const Template = TEMPLATES[data.template] ?? NovaTemplate;
  return <Template c={c} />;
}
