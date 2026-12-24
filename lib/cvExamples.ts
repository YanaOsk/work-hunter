import type { CvTemplate } from "./cvBuilder";

export const CV_EXAMPLE_CATEGORIES = [
  { id: "all", label: "הכל" },
  { id: "tech", label: "טכנולוגיה" },
  { id: "marketing", label: "שיווק" },
  { id: "finance", label: "כספים" },
  { id: "medical", label: "רפואה" },
  { id: "education", label: "חינוך" },
  { id: "management", label: "ניהול" },
  { id: "design", label: "עיצוב" },
  { id: "law", label: "משפטים" },
  { id: "hr", label: "משאבי אנוש" },
];

export interface CvExample {
  id: string;
  title: string;
  category: string;
  accent: string;
  exp: string;
  template: CvTemplate;
}

// Each profession example is shown in a template that suits it.
export const CV_EXAMPLES: CvExample[] = [
  { id: "software-engineer", title: "מהנדס/ת תוכנה", category: "tech", accent: "#4f46e5", exp: "5 שנות ניסיון", template: "tech" },
  { id: "product-manager", title: "מנהל/ת מוצר", category: "tech", accent: "#2563eb", exp: "4 שנות ניסיון", template: "atlas" },
  { id: "data-scientist", title: "מדען/ית נתונים", category: "tech", accent: "#0891b2", exp: "3 שנות ניסיון", template: "slate" },
  { id: "devops", title: "מהנדס/ת DevOps", category: "tech", accent: "#0d9488", exp: "4 שנות ניסיון", template: "plain" },
  { id: "qa-engineer", title: "מהנדס/ת QA", category: "tech", accent: "#7c3aed", exp: "3 שנות ניסיון", template: "minimal" },
  { id: "fullstack", title: "מפתח/ת Full Stack", category: "tech", accent: "#1d4ed8", exp: "4 שנות ניסיון", template: "split" },
  { id: "marketing-manager", title: "מנהל/ת שיווק", category: "marketing", accent: "#e11d48", exp: "6 שנות ניסיון", template: "creative" },
  { id: "social-media", title: "מנהל/ת מדיה חברתית", category: "marketing", accent: "#db2777", exp: "2 שנות ניסיון", template: "campus" },
  { id: "content-writer", title: "כותב/ת תוכן", category: "marketing", accent: "#ea580c", exp: "3 שנות ניסיון", template: "clean" },
  { id: "sales-manager", title: "מנהל/ת מכירות", category: "marketing", accent: "#16a34a", exp: "5 שנות ניסיון", template: "bold" },
  { id: "accountant", title: "רואה חשבון", category: "finance", accent: "#1e3a5f", exp: "7 שנות ניסיון", template: "meridian" },
  { id: "financial-analyst", title: "אנליסט/ית פיננסי", category: "finance", accent: "#0369a1", exp: "4 שנות ניסיון", template: "ats" },
  { id: "cfo", title: "סמנכ\"ל/ית כספים", category: "finance", accent: "#92400e", exp: "12 שנות ניסיון", template: "exec2" },
  { id: "doctor", title: "רופא/ה", category: "medical", accent: "#134e4a", exp: "8 שנות ניסיון", template: "scholar" },
  { id: "nurse", title: "אח/ות", category: "medical", accent: "#0d9488", exp: "5 שנות ניסיון", template: "elegant" },
  { id: "physiotherapist", title: "פיזיותרפיסט/ית", category: "medical", accent: "#059669", exp: "4 שנות ניסיון", template: "accent" },
  { id: "teacher", title: "מורה", category: "education", accent: "#d97706", exp: "6 שנות ניסיון", template: "campus" },
  { id: "principal", title: "מנהל/ת בית ספר", category: "education", accent: "#15803d", exp: "10 שנות ניסיון", template: "meridian" },
  { id: "lecturer", title: "מרצה אקדמי/ת", category: "education", accent: "#7f1d1d", exp: "8 שנות ניסיון", template: "scholar" },
  { id: "project-manager", title: "מנהל/ת פרויקטים", category: "management", accent: "#4f46e5", exp: "6 שנות ניסיון", template: "gradient" },
  { id: "operations", title: "מנהל/ת תפעול", category: "management", accent: "#374151", exp: "7 שנות ניסיון", template: "split" },
  { id: "ceo", title: "מנכ\"ל/ית", category: "management", accent: "#0f172a", exp: "15 שנות ניסיון", template: "ivory" },
  { id: "ux-designer", title: "מעצב/ת UX/UI", category: "design", accent: "#9333ea", exp: "4 שנות ניסיון", template: "canvas" },
  { id: "graphic-designer", title: "מעצב/ת גרפי", category: "design", accent: "#c026d3", exp: "5 שנות ניסיון", template: "creative" },
  { id: "lawyer", title: "עורך/ת דין", category: "law", accent: "#1e293b", exp: "8 שנות ניסיון", template: "executive" },
  { id: "legal-advisor", title: "יועץ/ת משפטי", category: "law", accent: "#1e3a5f", exp: "6 שנות ניסיון", template: "ivory" },
  { id: "hr-manager", title: "מנהל/ת משאבי אנוש", category: "hr", accent: "#be123c", exp: "5 שנות ניסיון", template: "atlas" },
  { id: "recruiter", title: "רקרוטר/ית", category: "hr", accent: "#0ea5e9", exp: "3 שנות ניסיון", template: "slate" },
];
