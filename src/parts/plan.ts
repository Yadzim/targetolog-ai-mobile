import type { Billing } from "@/api/queries";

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
