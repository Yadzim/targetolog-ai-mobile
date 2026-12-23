import { useInfiniteQuery, useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { ApiError, api, post, type Init, type S, type Scope } from "./client";
import { useBusiness } from "./business";

export type Numbers = S<"NumbersOut">;
export type Campaigns = S<"CampaignList">;
export type Campaign = S<"ListedCampaign">;
export type CampaignDetail = S<"CampaignDetail">;
export type Lead = S<"LeadOut">;
export type LeadDetail = S<"LeadDetailOut">;
export type Board = S<"app__modules__crm__schemas__BoardOut">;
export type Column = S<"app__modules__crm__schemas__ColumnOut">;
export type CrmCard = S<"app__modules__crm__schemas__CardOut">;
export type CardView = S<"CardViewOut">;

/** Each business keeps its own answers, and a read is sent in the name of the business its key carries: one that is
    still running when the reader switches must not bring the other's figures. */
const useScope = () => {
  const { business, scope } = useBusiness();
  return { b: business?.id ?? "", scope };
};
/** `keepPreviousData` within one business: a new period fades the old figures, another business never sees them. */
const keepWithin =
  (b: string) =>
  <T,>(last: T | undefined, from: { queryKey: readonly unknown[] } | undefined) =>
    from?.queryKey[1] === b ? last : undefined;

/* ---------------- figures ---------------- */

export type Period = "today" | "7" | "30" | "month";

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
/** The day it is for each business's ad account, as the backend last said. An account in America is still on yesterday
    for half of Tashkent's day, and the backend refuses a range that ends after its today. A day turns on the hour, so
    what was said holds until the next one. */
const todays = new Map<string, { day: string; hour: number }>();
const hourNow = () => Math.floor(Date.now() / 3_600_000);
const remember = (b: string, day: string | null | undefined) => {
  if (day) todays.set(b, { day, hour: hourNow() });
};
/** «Shu oy»: from the first of the month to today. The backend has no name for it, only for a count of days. */
export function monthOf(today = iso(new Date())): { since: string; until: string } {
  return { since: `${today.slice(0, 8)}01`, until: today };
}
const thisMonth = (b: string) => {
  const here = iso(new Date());
  const there = todays.get(b);
  return monthOf(there && there.hour === hourNow() && there.day < here ? there.day : here);
};
/** Reads «Shu oy». The phone's own day is tried first, since it is the account's too almost always; only when it is
    refused is the account's day asked for and the month read again. */
async function readMonth<T>(b: string, read: (m: ReturnType<typeof monthOf>) => Promise<T>, today: () => Promise<string>): Promise<T> {
  const m = thisMonth(b);
  try {
    return await read(m);
  } catch (e) {
    if (!(e instanceof ApiError) || (e.status !== 400 && e.status !== 422)) throw e;
    remember(b, await today());
    const own = thisMonth(b);
    if (own.until === m.until) throw e;
    return read(own);
  }
}

export function useNumbers(period: Period) {
  const { b, scope } = useScope();
  return useQuery({
    queryKey: ["numbers", b, period],
    queryFn: async () => {
      const read = (query: Init["query"]) => api<Numbers>("/metrics/numbers", { query, scope });
      if (period === "month") return readMonth(b, m => read({ start: m.since, end: m.until }), async () => (await read({ period: "today" })).filters.until);
      const o = await read({ period });
      remember(b, o.filters.until);
      return o;
    },
    placeholderData: keepWithin(b),
  });
}

const wait = (ms: number) => new Promise(done => setTimeout(done, ms));
/** Asks the networks for fresh figures and waits until they are in, then re-reads the screen. */
export function useSyncNumbers() {
  const qc = useQueryClient();
  const { scope } = useScope();
  return useMutation({
    mutationFn: async ({ since, onOpen }: { since: string; onOpen: boolean }) => {
      let o = await post<Numbers>("/metrics/numbers/refresh", undefined, { query: onOpen ? { on_open: true } : {}, scope });
      while (o.syncing && !o.gave_up) {
        await wait(Math.max(1, o.poll_seconds) * 1000);
        o = await api<Numbers>("/metrics/numbers/poll", { query: { since, tries: o.tries }, scope });
      }
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ["numbers"] }),
  });
}

/* ---------------- adverts ---------------- */

export const AD_PERIODS = { today: "today", "7": "7d", "30": "30d", month: "custom" } as const satisfies Record<Period, string>;
export type AdStatus = "running" | "paused" | "all";

export function useCampaigns(period: Period, status: AdStatus) {
  const { b, scope } = useScope();
  return useQuery({
    queryKey: ["campaigns", b, "list", period, status],
    queryFn: async () => {
      const read = (p: Period, range = {}) => api<Campaigns>("/campaigns", { query: { period: AD_PERIODS[p], status, source: "all", network: "all", ...range }, scope });
      const o = period === "month" ? await readMonth(b, m => read("month", m), async () => (await read("today")).range.today) : await read(period);
      remember(b, o.range.today);
      return o;
    },
    placeholderData: keepWithin(b),
    // The first pull from the network is running: ask until the list is in.
    refetchInterval: q => (q.state.data?.state === "reading" ? 4000 : false),
  });
}
export type CampaignAd = S<"CampaignAd">;
/** One campaign's adverts, for the pictures on its card. The list itself carries none, so each card asks once and keeps
    the answer: the pictures do not change while the list is read again. */
export function useCampaignAds(id: string) {
  const { b, scope } = useScope();
  return useQuery({ queryKey: ["campaigns", b, "ads", id], queryFn: () => api<CampaignAd[]>(`/campaigns/${encodeURIComponent(id)}/ads`, { scope }), staleTime: 15 * 60_000, retry: false });
}
export function useCampaign(id: string) {
  const { b, scope } = useScope();
  return useQuery({ queryKey: ["campaigns", b, "one", id], queryFn: () => api<CampaignDetail>(`/campaigns/${encodeURIComponent(id)}`, { scope }) });
}

type Control = S<"ControlState">;
/** The press was taken, but whether the network carried it out is not known. */
const unconfirmed = () => new ApiError(504, "unconfirmed", "");
/** A press reaches the network later: it is followed to its end, and only then called done or refused. */
export async function press(id: string, action: "pause" | "resume", scope?: Scope): Promise<void> {
  let s = await post<Control>(`/campaigns/${encodeURIComponent(id)}/${action}`, undefined, { scope });
  for (;;) {
    if (s.refused) throw new ApiError(409, "refused", s.refused);
    if (s.failure) throw new ApiError(409, "failed", s.failure.text);
    // The backend stopped waiting for the network: the advert may still be spending, so this is not "done".
    if (s.stalled) throw unconfirmed();
    if (!s.pending || s.gone) return;
    await wait(Math.max(1, s.pollSeconds) * 1000);
    s = await api<Control>(`/campaigns/manage/${s.level}/${encodeURIComponent(s.externalId)}/state`, { query: { tries: s.tries }, scope }).catch(() => {
      // The read was lost, not the press.
      throw unconfirmed();
    });
  }
}
type Switch = { id: string; action: "pause" | "resume" };
/** What came of it is told from here, not from `mutate`: those callbacks are dropped once the reader leaves the page,
    and a refusal would never be heard. */
export function useCampaignSwitch({ done, failed }: { done: (action: Switch["action"]) => void; failed: (error: unknown) => void }) {
  const qc = useQueryClient();
  const { scope } = useScope();
  return useMutation({
    mutationFn: ({ id, action }: Switch) => press(id, action, scope),
    onSuccess: (_, { action }) => done(action),
    onError: failed,
    onSettled: () => qc.invalidateQueries({ queryKey: ["campaigns"] }),
  });
}

/* ---------------- leads ---------------- */

export function useLeads(q: string, enabled: boolean, /** Read again on its own only while in view. */ live = true) {
  const { b, scope } = useScope();
  return useInfiniteQuery({
    queryKey: ["leads", b, "list", q],
    queryFn: ({ pageParam }) => api<S<"LeadListOut">>("/leads", { query: { q, page: pageParam > 1 ? pageParam : undefined }, scope }),
    initialPageParam: 1,
    getNextPageParam: last => (last.page.number < last.page.pages ? last.page.number + 1 : undefined),
    placeholderData: keepWithin(b),
    enabled,
    // Live while the reader is at the top; a long list re-read whole every time would waste their traffic.
    refetchInterval: x => (live && (x.state.data?.pages.length ?? 1) === 1 ? 30_000 : false),
  });
}
export function useLead(id: string) {
  const { b, scope } = useScope();
  return useQuery({ queryKey: ["leads", b, "one", id], queryFn: () => api<LeadDetail>(`/leads/${encodeURIComponent(id)}`, { scope }) });
}
export function useVerdict(id: string) {
  const qc = useQueryClient();
  return useMutation({
    // `current` stays empty: the backend clears the mark when it equals `status`, and the screen asks for a state.
    mutationFn: (status: string) => post(`/leads/${encodeURIComponent(id)}/verdict`, { status, current: "" }),
    onSettled: () => qc.invalidateQueries({ queryKey: ["leads"] }),
  });
}
export function useAddToCrm(id: string) {
  const qc = useQueryClient();
  return useMutation({ mutationFn: () => post<CrmCard>(`/crm/leads/${encodeURIComponent(id)}/add`), onSettled: () => refreshLeads(qc) });
}

/* ---------------- CRM ---------------- */

export type Flag = "" | "today" | "late" | "untaken" | "tasks";
const zone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "";
  } catch {
    return "";
  }
};

const FULL_READ_MS = 120_000;
export function useBoard(q: string, f: Flag, enabled = true, /** Read again on its own only while in view. */ live = true) {
  const { b, scope } = useScope();
  const qc = useQueryClient();
  const key = ["crm", b, "board", q, f];
  return useQuery({
    queryKey: key,
    queryFn: async () => {
      const kept = qc.getQueryState<Board>(key);
      // One light call says whether anything moved (204: nothing). Due times pass without the server changing, so the
      // board is still read whole every two minutes; a press marks it stale and is always read whole.
      if (kept?.data?.cursor && !kept.isInvalidated && Date.now() - readAt(kept.data) < FULL_READ_MS) {
        const moved = await api<unknown>("/crm/pulse", { query: { cursor: kept.data.cursor }, scope }).catch(() => true);
        if (moved === undefined) return kept.data;
      }
      const board = await api<Board>("/crm", { query: { q, f, tz: zone() }, scope });
      reads.set(board, Date.now());
      // The opened rest of a column is part of the same board: left as it was, it would list a card that has moved on.
      if (kept?.data) void qc.invalidateQueries({ queryKey: ["crm", b, "column"] }, { cancelRefetch: false });
      return board;
    },
    // The same object means "not read again": structural sharing would hand back a copy the clock does not know.
    structuralSharing: false,
    placeholderData: keepWithin(b),
    enabled,
    refetchInterval: live ? 25_000 : false,
  });
}
const reads = new WeakMap<object, number>();
const readAt = (b: object) => reads.get(b) ?? 0;

/** The cards of one column past those the board carries. Asked for by hand (`refetch`); once opened, they are read again
    together with the board. */
export function useColumn(stage: string, start: number, q: string, f: Flag) {
  const { b, scope } = useScope();
  return useInfiniteQuery({
    queryKey: ["crm", b, "column", stage, q, f],
    queryFn: ({ pageParam }) => api<Column>(`/crm/columns/${encodeURIComponent(stage)}`, { query: { start: pageParam, q, f, tz: zone() }, scope }),
    initialPageParam: start,
    getNextPageParam: last => (last.hidden > 0 ? last.next_start : undefined),
    enabled: x => x.state.data !== undefined,
  });
}

export function useCard(id: string) {
  const { b, scope } = useScope();
  return useQuery({ queryKey: ["crm", b, "card", id], queryFn: () => api<CardView>(`/crm/cards/${encodeURIComponent(id)}`, { scope }) });
}

export type CardPress =
  | { op: "take" }
  | { op: "no-answer" }
  | { op: "due/done" }
  | { op: "move"; to: string }
  | { op: "note"; text: string }
  | { op: "due"; due: string; note: string }
  | { op: "win"; amount: string; note: string }
  | { op: "lose"; reason: string; note: string }
  | { op: "assign"; assignee: string };

const refreshLeads = (qc: QueryClient) => Promise.all([qc.invalidateQueries({ queryKey: ["crm"] }), qc.invalidateQueries({ queryKey: ["leads"] })]);
export function useCardPress(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ op, ...body }: CardPress) => post(`/crm/cards/${encodeURIComponent(id)}/${op}`, Object.keys(body).length ? body : undefined),
    // Refused too: someone else may have moved the card meanwhile, and the screen must show where it is now.
    onSettled: () => refreshLeads(qc),
  });
}

/* ---------------- what the CRM sold ---------------- */

/** One figure the backend computed, or the reason there is none: never both. */
export interface Cell {
  value: number | null;
  missing: string | null;
}
export interface Metric {
  key: string;
  label: string;
  unit: "money" | "count" | "percent" | "ratio" | "minutes";
  lower_is_better: boolean;
}
/** GET /crm/stats. The backend's schema leaves it untyped, so its shape is written here from the cabinet's bridge. */
export interface Stats {
  state: "on" | "off" | "draft";
  range: { since: string; until: string; today: string };
  currency: string;
  totals: {
    leads: number; qualified: number; won: number; lost: number; open: number; late: number;
    revenue_minor: number; avg_deal_minor: number | null; conversion_pct: number; qualified_pct: number;
    first_response_min: number | null; leads_delta_pct: number | null; revenue_delta_pct: number | null;
  };
  funnel: { stage: S<"StageOut">; count: number; pct: number }[];
  daily: { days: string[]; leads: number[]; won: number[] };
  managers: { user: { id: string; full_name: string; email: string }; leads: number; won: number; revenue_minor: number; conversion_pct: number }[];
  ads: { id: string; name: string; campaign_name?: string; leads: number; qualified: number; won: number; revenue_minor: number }[];
  reasons: { name: string; count: number; pct: number }[];
  /** Advertising set against its sales; a manager and an older backend are sent none. */
  sales?: { state: string; currency: string; metrics: Metric[]; missing_words: Record<string, string>; totals: Record<string, Cell>; earlier: Record<string, Cell> | null } | null;
}
export function useStats(period: Period, enabled: boolean) {
  const { b, scope } = useScope();
  return useQuery({
    queryKey: ["crm", b, "stats", period],
    queryFn: () => {
      const read = (query: Init["query"]) => api<Stats>("/crm/stats", { query, scope });
      return period === "month" ? readMonth(b, read, async () => (await read({ period: "today" })).range.today) : read({ period });
    },
    placeholderData: keepWithin(b),
    enabled,
  });
}

/* ---------------- the plan and the business ---------------- */

export type Plan = S<"app__modules__billing__schemas__PlanOut">;
export interface Billing {
  plans: S<"PlansOut">;
  status: S<"StatusOut">;
}
/** The plan is the account's, not one business's. Only its state is read: the app neither prices nor sells it. */
export function useBilling(enabled = true) {
  return useQuery({
    queryKey: ["billing"],
    queryFn: async (): Promise<Billing> => {
      const [plans, status] = await Promise.all([api<S<"PlansOut">>("/billing"), api<S<"StatusOut">>("/billing/status")]);
      return { plans, status };
    },
    enabled,
  });
}

/** Asks for the account and everything in it to be deleted. The request is the website's own form's; the deletion
    itself is done by the team within the days `GET` names. */
export const askDeletion = (email: string, reason: string) =>
  api<S<"DeletionCreatedOut">>("/public/data-deletion", { method: "POST", json: { email, reason }, anonymous: true });
export const useDeletionDays = (enabled: boolean) =>
  useQuery({ queryKey: ["deletion-days"], queryFn: () => api<S<"DeletionPageOut">>("/public/data-deletion", { anonymous: true }), enabled, staleTime: Infinity });

export type BusinessDetail = S<"BusinessDetailOut">;
export function useBusinessDetail(id: string) {
  return useQuery({ queryKey: ["business", id], queryFn: () => api<BusinessDetail>(`/v3/businesses/${encodeURIComponent(id)}`), enabled: !!id });
}

/* ---------------- account ---------------- */

export const saveLanguage = (language: string) => api("/account/language", { method: "PUT", json: { language } });
export const login = (email: string, password: string) => api<S<"TokenPair">>("/auth/login", { method: "POST", json: { email, password }, anonymous: true });
export const askReset = (email: string) => api<{ message: string }>("/auth/reset/email", { method: "POST", json: { email }, anonymous: true });
