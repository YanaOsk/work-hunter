/** בדיקת כתובת מייל בהרשמה: צורה, טעויות הקלדה נפוצות, והאם הדומיין בכלל מקבל מיילים. */
const FORMAT = /^[a-zA-Z0-9_%+-]+(\.[a-zA-Z0-9_%+-]+)*@([a-zA-Z0-9]([a-zA-Z0-9-]*[a-zA-Z0-9])?\.)+[a-zA-Z]{2,}$/;

export const validFormat = (email: string) => email.length <= 254 && FORMAT.test(email);

const KNOWN = ["gmail.com", "hotmail.com", "outlook.com", "yahoo.com", "icloud.com", "walla.co.il", "walla.com"];
/** דומיינים אמיתיים שדומים לנפוצים באות אחת */
const REAL = ["mail.com", "gmx.com", "ymail.com", "email.com", "aol.com"];
const EXACT: Record<string, string> = {
  "gmail.co": "gmail.com", "gmail.co.il": "gmail.com", "gmail.con": "gmail.com", "gmail.cm": "gmail.com", "gmail.om": "gmail.com",
  "hotmail.co": "hotmail.com", "hotmail.con": "hotmail.com", "yahoo.con": "yahoo.com", "outlook.con": "outlook.com", "walla.co": "walla.co.il", "walla.il": "walla.co.il",
};

/** מרחק של טעות אחת: אות חסרה, מיותרת, מוחלפת, או שתי אותיות שהתחלפו. */
function oneSlip(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  if (a.length === b.length) {
    return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
  }
  return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
}

/** מחזיר את הכתובת המתוקנת אם נראה שיש טעות בדומיין, אחרת null. */
export function suggestEmail(email: string): string | null {
  const [user, raw] = email.trim().split("@");
  const domain = raw?.toLowerCase();
  if (!user || !domain || KNOWN.includes(domain) || REAL.includes(domain)) return null;
  const fix = EXACT[domain] ?? KNOWN.find((k) => k !== "walla.com" && oneSlip(domain, k));
  return fix ? `${user}@${fix}` : null;
}
