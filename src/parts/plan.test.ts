import { monthOf, type Billing } from "@/api/queries";
import { planState } from "./plan";

jest.mock("@react-native-async-storage/async-storage", () => require("@react-native-async-storage/async-storage/jest/async-storage-mock"));

const plan = { name: "Standart", code: "standart" };
const make = (sub: object | null, over: { status?: object; term?: object } = {}) =>
  ({ plans: { subscription: sub && { plan, expires_at: "2026-12-26T10:00:00Z", status: "active", ...sub }, term: over.term ?? null }, status: { subscription: null, never_subscribed: false, is_read_only: false, days_left: null, frozen: null, ...over.status } }) as unknown as Billing;

test("this month runs from its first day to today", () => {
  expect(monthOf("2026-12-14")).toEqual({ since: "2026-12-01", until: "2026-12-14" });
  expect(monthOf("2026-03-01")).toEqual({ since: "2026-03-01", until: "2026-03-01" });
});

test("how the plan stands", () => {
  expect(planState(make({}, { term: { days_left: 12, percent_left: 40 } }))).toMatchObject({ state: "active", daysLeft: 12, percent: 40 });
  expect(planState(make({}, { term: { days_left: 2, percent_left: 7 } })).state).toBe("ending");
  expect(planState(make({ status: "expired" })).state).toBe("expired");
  expect(planState(make(null)).state).toBe("expired");
  expect(planState(make(null, { status: { never_subscribed: true } })).state).toBe("none");
});
