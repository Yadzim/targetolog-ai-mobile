import type { Campaign, Period } from "@/api/queries";
import { useI18n, type Locale, type Msg, type T } from "@/i18n";
import { formatMoney, formatNumber, type Money } from "@/lib/format";

/* Words several screens share. */

const RESULTS: Record<string, Msg> = { lead: "Lid", chat: "Yozishma", call: "Qo'ng'iroq", view: "Ko'rish", click: "Bosish", site: "Saytdagi natija", profile: "Profilga kirish", sub: "Obuna" };
/** The backend names some goals in two ways (site_lead, recall); one it adds later reads as a plain «Natija». */
const ALIAS: Record<string, string> = { site_lead: "site", recall: "view", messages: "chat", leads: "lead" };
export const resultWord = (t: T, kind: string) => t(RESULTS[ALIAS[kind] ?? kind] ?? "Natija");

export function usePeriods(): { key: Period; label: string }[] {
  const { t } = useI18n();
  return [
    { key: "today", label: t("Bugun") },
    { key: "7", label: t("{n} kun", { n: 7 }) },
    { key: "month", label: t("Shu oy") },
    { key: "30", label: t("{n} kun", { n: 30 }) },
  ];
}

type Tone = "ok" | "warn" | "danger" | "muted";
const STATUS: Record<string, [Tone, Msg]> = {
  active: ["ok", "Ishlayapti"],
  // Meta's own list says «Active» while an advert learns; the learning is told on the advert's page.
  learning: ["ok", "Ishlayapti"],
  pending: ["warn", "Tekshiruvda"],
  rejected: ["danger", "Muammo bor"],
  paused: ["muted", "To'xtatilgan"],
  finished: ["muted", "Tugagan"],
  paused_above: ["muted", "Kampaniya to'xtatilgan"],
  billing: ["warn", "To'lov kutilmoqda"],
};
/** A status read through a dead connection or on a stopped account is not what runs now: that is said instead. */
export function statusOf(t: T, a: Pick<Campaign, "status" | "frozenSince" | "staleSince" | "accountStopped">): { tone: Tone; text: string } {
  if (a.frozenSince !== null && a.frozenSince !== undefined) return { tone: "warn", text: t("Ulanish uzilgan") };
  if (a.accountStopped && a.status !== "paused" && a.status !== "finished") return { tone: "danger", text: t("Hisob to'xtatilgan") };
  if (a.staleSince) return { tone: "warn", text: t("Holati eskirgan") };
  const [tone, word] = STATUS[a.status] ?? ["muted", "Noma'lum"];
  return { tone, text: t(word as Msg) };
}

/** Big sums short, as they are said: «56,6 mln UZS»; anything under a million stays whole. */
export function shortMoney(t: T, m: Money, locale: Locale): string {
  const v = m.minor / 10 ** m.exponent;
  const n = (x: number) => formatNumber(x, locale, Number.isInteger(Math.round(x * 10) / 10) ? 0 : 1);
  if (Math.abs(v) >= 1e9) return t("{n} mlrd {cur}", { n: n(v / 1e9), cur: m.currency });
  if (Math.abs(v) >= 1e6) return t("{n} mln {cur}", { n: n(v / 1e6), cur: m.currency });
  return formatMoney(m, locale);
}
export function duration(t: T, minutes: number): string {
  if (minutes < 60) return t("{n} daq.", { n: Math.round(minutes) });
  if (minutes < 48 * 60) return t("{n} soat", { n: Math.round(minutes / 60) });
  return t("{n} kun", { n: Math.round(minutes / 1440) });
}
export const changeWord = (pct: number) => `${pct > 0 ? "+" : "−"}${Math.abs(Math.round(pct))}%`;

/** The networks as the website names them; one the app does not know yet is shown by its own id. */
const NETWORKS: Record<string, string> = { meta: "Meta", google: "Google", yandex: "Yandex Direct", chatgpt: "ChatGPT Ads", telegram: "Telegram Ads", linkedin: "LinkedIn" };
export const networkOf = (id: string) => ({ name: NETWORKS[id] ?? id });
