export type PlanId = "free" | "weekly" | "monthly" | "quarterly" | "annual";

export interface Plan {
  id: PlanId;
  nameEn: string;
  nameHe: string;
  price: number;
  displayPrice: string;
  per?: string;
  subPriceHe?: string;
  subPriceEn?: string;
  featuresHe: string[];
  color: "slate" | "sky" | "teal" | "purple" | "amber";
  /** Days until expiry. null = lifetime (never expires). undefined = free (no subscription). */
  renewalDays?: number | null;
}

const SHARED_FEATURES_HE = [
  "בניית קורות חיים מקצועית עם AI",
  "שדרוג וניתוח קורות חיים",
  "תרגום קורות חיים חכם (עברית ↔ אנגלית)",
  "יועץ קריירה ללא הגבלה",
  "סקאוט חיפוש עבודה ללא הגבלה",
];

/** One-time purchases (shown on the price table; checkout + credits not wired yet). */
export interface OneTimeProduct {
  id: "scout_single" | "cv_single" | "advisor_full" | "job_pack";
  nameHe: string;
  nameEn: string;
  price: number;
  icon: string;
  featuresHe: string[];
  worthHe?: string;
  bestValue?: boolean;
}

export type ProductId = OneTimeProduct["id"];

/** ספריית המדריכים: מוצר דיגיטלי שנקנה בלי חשבון (רכישת אורח), עם קישור גישה במייל. */
export const LIBRARY_PRODUCT = {
  id: "guides_library",
  nameHe: "ספריית המדריכים של Work Hunter",
  nameEn: "Work Hunter Guide Library",
  price: 160,
  featuresHe: ["27 מדריכים מעוצבים ב-PDF", "27 סרטונים קצרים", "27 מצגות", "265 משימות מעשיות", "גישה קבועה בקישור אישי"],
} as const;

/** סוף מבצע ההשקה (שעון ישראל). אחריו הספירה לאחור נעלמת מהדף. */
export const LIBRARY_PROMO_END = "2027-01-31T23:59:59+02:00";

/** Free advisor-chat messages per day (Israel time). */
export const FREE_CHAT_DAILY_LIMIT = 10;

/** How many jobs one Scout credit opens. */
export const SCOUT_CREDIT_JOBS = 15;

export function isProductId(id: string): id is ProductId {
  return ONE_TIME_PRODUCTS.some((p) => p.id === id);
}

/** A plan or a one-time product, in the Plan shape the checkout and emails already use. */
export function findPurchasable(id: string): (Plan & { oneTime?: boolean }) | null {
  if (id in PLANS) return PLANS[id as PlanId];
  if (id === LIBRARY_PRODUCT.id) {
    return {
      id: LIBRARY_PRODUCT.id as unknown as PlanId,
      nameEn: LIBRARY_PRODUCT.nameEn,
      nameHe: LIBRARY_PRODUCT.nameHe,
      price: LIBRARY_PRODUCT.price,
      displayPrice: `₪${LIBRARY_PRODUCT.price}`,
      per: "חד-פעמי",
      featuresHe: [...LIBRARY_PRODUCT.featuresHe],
      color: "amber",
      oneTime: true,
    };
  }
  const p = ONE_TIME_PRODUCTS.find((x) => x.id === id);
  if (!p) return null;
  return {
    id: p.id as unknown as PlanId,
    nameEn: p.nameEn,
    nameHe: p.nameHe,
    price: p.price,
    displayPrice: `₪${p.price}`,
    per: "חד-פעמי",
    featuresHe: p.featuresHe,
    color: "amber",
    oneTime: true,
  };
}

export const ONE_TIME_PRODUCTS: OneTimeProduct[] = [
  {
    id: "scout_single", nameHe: "שיחת Scout אחת", nameEn: "One Scout search", price: 15, icon: "🔎",
    featuresHe: ["שיחה אחת עם Scout", "עד 15 משרות מדורגות לפי התאמה", "קישור ישיר לכל משרה"],
  },
  {
    id: "cv_single", nameHe: "קורות חיים בודדים", nameEn: "One CV", price: 19, icon: "📄",
    featuresHe: ["הורדת קורות חיים ב-PDF", "עריכה והורדות בלי הגבלה", "גישה ל-30 יום"],
  },
  {
    id: "advisor_full", nameHe: "ייעוץ תעסוקתי מלא", nameEn: "Full career advice", price: 39, icon: "💡",
    featuresHe: ["הסיכום המלא ב-PDF", "שכר, ראיון מדומה ומכתב מקדים", "צ'אט עם היועץ", "גישה ל-14 יום"],
  },
  {
    id: "job_pack", nameHe: "חבילת מחפשים עבודה", nameEn: "Job-hunt pack", price: 59, icon: "🎒", bestValue: true,
    worthHe: "בנפרד: ₪88",
    featuresHe: ["ייעוץ תעסוקתי מלא", "קורות חיים אחד", "2 שיחות Scout"],
  },
];

export const PLANS: Record<PlanId, Plan> = {
  free: {
    id: "free",
    nameEn: "Free",
    nameHe: "חינמי",
    price: 0,
    displayPrice: "₪0",
    featuresHe: [
      "אבחון אישיות מלא (MBTI + Holland)",
      "כיוון חיים — בחירת מסלול",
      "תצוגה מוגבלת של הסיכום",
      "צ'אט יועץ מוגבל (10 הודעות ביום)",
    ],
    color: "slate",
  },
  weekly: {
    id: "weekly",
    nameEn: "Weekly",
    nameHe: "שבועי",
    price: 25,
    displayPrice: "₪25",
    per: "/ שבוע",
    renewalDays: 7,
    featuresHe: SHARED_FEATURES_HE,
    color: "sky",
  },
  monthly: {
    id: "monthly",
    nameEn: "Monthly",
    nameHe: "חודשי",
    price: 49,
    displayPrice: "₪49",
    per: "/ חודש",
    renewalDays: 30,
    featuresHe: SHARED_FEATURES_HE,
    color: "teal",
  },
  quarterly: {
    id: "quarterly",
    nameEn: "3 Months",
    nameHe: "3 חודשים",
    price: 99,
    displayPrice: "₪99",
    per: "/ 3 חודשים",
    subPriceHe: "כ-₪33 לחודש",
    subPriceEn: "~₪33/mo",
    renewalDays: 90,
    featuresHe: SHARED_FEATURES_HE,
    color: "purple",
  },
  annual: {
    id: "annual",
    nameEn: "Annual",
    nameHe: "שנתי",
    price: 249,
    displayPrice: "₪249",
    per: "/ שנה",
    subPriceHe: "כ-₪21 לחודש",
    subPriceEn: "~₪21/mo",
    renewalDays: 365,
    featuresHe: SHARED_FEATURES_HE,
    color: "amber",
  },
};
