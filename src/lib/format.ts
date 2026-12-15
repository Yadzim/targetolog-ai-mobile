import type { Locale } from "@/i18n";

/* Numbers and dates are written by hand, not through Intl: the phones' engines carry different language data, and Uzbek
   in Latin script is missing or wrong on many of them. */

const MONTHS: Record<Locale, string[]> = {
  uz: ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"],
  ru: ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"],
  en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
};

export function formatNumber(n: number, locale: Locale, fraction = 0): string {
  const [whole = "0", part] = Math.abs(n).toFixed(fraction).split(".");
  const [group, point] = locale === "en" ? [",", "."] : [" ", ","];
  return `${n < 0 ? "−" : ""}${whole.replace(/\B(?=(\d{3})+(?!\d))/g, group)}${part ? point + part : ""}`;
}

export interface Money {
  minor: number;
  currency: string;
  exponent: number;
}
// ISO 4217 currencies with no minor unit; the CRM sends minor amounts without their exponent.
const WHOLE = new Set(["JPY", "KRW", "VND", "CLP", "ISK", "PYG", "UGX", "XAF", "XOF", "XPF"]);
export const minorMoney = (minor: number, currency: string): Money => ({ minor, currency, exponent: WHOLE.has(currency) ? 0 : 2 });

/** "33,23 USD", "1 250 000 UZS": cents are dropped where they say nothing (a whole amount, or ten thousand and up). */
export function formatMoney(m: Money, locale: Locale): string {
  const value = m.minor / 10 ** m.exponent;
  const fraction = Number.isInteger(value) || Math.abs(value) >= 10_000 ? 0 : m.exponent;
  return `${formatNumber(value, locale, fraction)} ${m.currency}`.trim();
}

const two = (n: number) => String(n).padStart(2, "0");
const dateOf = (v: string | Date) => {
  // A bare day ("2026-12-13") is that day here, not midnight in London.
  const d = typeof v === "string" ? new Date(/^\d{4}-\d{2}-\d{2}$/.test(v) ? `${v}T00:00:00` : v) : v;
  return Number.isNaN(d.getTime()) ? null : d;
};

export function formatTime(v: string | Date): string {
  const d = dateOf(v);
  return d ? `${two(d.getHours())}:${two(d.getMinutes())}` : "—";
}
/** "14 oktabr", with the year when it is not this one. */
export function formatDay(v: string | Date, locale: Locale, now = new Date()): string {
  const d = dateOf(v);
  if (!d) return "—";
  return `${d.getDate()} ${MONTHS[locale][d.getMonth()]}${d.getFullYear() === now.getFullYear() ? "" : ` ${d.getFullYear()}`}`;
}
/** "14:32" today, "14 oktabr, 14:32" before. */
export function formatMoment(v: string | Date, locale: Locale, now = new Date()): string {
  const d = dateOf(v);
  if (!d) return "—";
  return d.toDateString() === now.toDateString() ? formatTime(d) : `${formatDay(d, locale, now)}, ${formatTime(d)}`;
}

/** +998 90 123 45 67; another country's number passes as it is. */
export function formatPhone(raw: string): string {
  const d = raw.replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("998")) return `+998 ${d.slice(3, 5)} ${d.slice(5, 8)} ${d.slice(8, 10)} ${d.slice(10)}`;
  return raw;
}

export type Due = "late" | "today" | "later" | null;
export function dueOf(dueAt: string | null, closedAt: string | null, now = new Date()): Due {
  const d = dueAt && !closedAt ? dateOf(dueAt) : null;
  if (!d) return null;
  if (d < now) return "late";
  return d.toDateString() === now.toDateString() ? "today" : "later";
}

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(w => w[0]?.toUpperCase())
    .join("") || "#";
