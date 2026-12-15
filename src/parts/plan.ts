import type { Billing } from "@/api/queries";
import type { Money } from "@/lib/format";

/* How the account's plan stands, as the website's billing page reads it. */

export interface PlanState {
  state: "active" | "ending" | "expired" | "none" | "frozen";
  name: string;
  until: string;
  daysLeft: number;
  /** 0..100 of the paid term still ahead. */
  percent: number;
}
export function planState(b: Billing): PlanState {
  const sub = b.plans.subscription ?? b.status.subscription;
  const base = { name: sub?.plan.name ?? "", until: sub?.expires_at ?? "", daysLeft: 0, percent: 0 };
  // With no plan running the backend names none; whether one ever ran tells a lapsed plan from one never opened.
  if (!sub) return { ...base, state: b.status.never_subscribed ? "none" : "expired" };
  if (b.status.frozen) return { ...base, state: "frozen" };
  if (sub.status === "expired" || sub.status === "canceled" || b.status.is_read_only) return { ...base, state: "expired" };
  const daysLeft = b.plans.term?.days_left ?? b.status.days_left ?? 0;
  return { ...base, daysLeft, percent: b.plans.term?.percent_left ?? 100, state: daysLeft <= 3 ? "ending" : "active" };
}

/** An account abroad is billed in so'm and shown dollars: at the bill's own rate, else at today's. */
export function shown(minor: number, currency: string, b: Billing, kept?: string | null): Money {
  const rate = currency !== "UZS" ? 0 : Number(kept || (b.display?.currency === "USD" ? b.display.uzs_per_usd : 0));
  return rate > 0 ? { minor: Math.round(minor / rate), currency: "USD", exponent: 2 } : { minor, currency, exponent: 2 };
}

/** What is sold: free plans are not given any more, and a try-out already used is never taken again. */
export const sold = (b: Billing) => b.plans.plans.filter(p => p.price > 0 && !(p.is_one_time && b.plans.cards.length > 0 && !b.plans.cards.some(x => x.code === p.code)));
