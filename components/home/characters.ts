/**
 * הגודל האמיתי של כל דמות ב-/public/c. חייב להתאים לקובץ:
 * כשהיחס לא נכון, הדף משנה גובה ברגע שהתמונה נטענת, והגלילה קופצת.
 */
const SIZES = {
  dani: [460, 894], idan: [466, 900], lior: [493, 900], maya: [472, 879], michal: [484, 879], noa: [497, 900],
  omer: [543, 900], roni: [473, 879], savta: [420, 900], shira: [406, 900], tamar: [563, 879], yon: [450, 900],
} as const;

export function characterSize(name: string): { width: number; height: number } {
  const [width, height] = SIZES[name as keyof typeof SIZES] ?? [480, 900];
  return { width, height };
}
