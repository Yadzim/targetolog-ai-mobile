import { setTransport, type S } from "@/api/client";
import type { Billing, Board, Campaign, CampaignDetail, CardView, CrmCard, Lead, LeadDetail, Numbers, Stats } from "@/api/queries";

/* A made-up business that answers the app's calls inside the app itself: `npm run demo`, screenshots and the tests.
   Nothing here reaches a server, and the store build does not contain it (src/app/_layout.tsx). */

const HOUR = 3_600_000;
const ago = (h: number) => new Date(Date.now() - h * HOUR).toISOString();
const ahead = (h: number) => new Date(Date.now() + h * HOUR).toISOString();
const usd = (n: number) => ({ minor: Math.round(n * 100), currency: "USD", exponent: 2 });
const day = (back: number) => new Date(Date.now() - back * 24 * HOUR).toISOString().slice(0, 10);

/* ---------------- adverts ---------------- */

const controls = (over: Partial<S<"Controls">> = {}): S<"Controls"> => ({ canPause: true, canResume: false, canBudget: true, learning: false, earlyHours: 0, ...over });
const meta = { id: "meta", letter: "M", name: "Meta" };
const google = { id: "google", letter: "G", name: "Google" };
const ad = (id: string, name: string, over: Partial<Campaign> = {}): Campaign => ({
  id, externalId: `x${id}`, name, goal: "lead", kind: "lead", status: "active", network: meta, origin: "here", dailyBudget: usd(10), audience: "Toshkent, 22–45", endsAt: null, totalLimit: null,
  metrics: { results: 38, unitCost: usd(1.84), spent: usd(69.92) }, controls: controls(), adCount: 2, createdAt: ago(300), launchedAt: ago(290), ...over,
});
const ads: Campaign[] = [
  ad("1", "Ingliz tili kursi — kuzgi qabul", { endsAt: ahead(24 * 9) }),
  ad("2", "IELTS intensiv", { status: "learning", learning: { hours: 31, total: 72, readyAt: ahead(41) }, metrics: { results: 6, unitCost: usd(3.1), spent: usd(18.6) }, controls: controls({ learning: true, earlyHours: 41 }) }),
  ad("3", "Bepul sinov darsi, Telegram orqali yozilish va savollarga javob", { goal: "chat", kind: "chat", metrics: { results: 21, unitCost: usd(0.92), spent: usd(19.32) } }),
  ad("4", "Yozgi lager", { status: "paused", quietDays: 3, metrics: null, controls: controls({ canPause: false, canResume: true }) }),
  ad("5", "Google qidiruv: ingliz tili", { network: google, kind: "site", goal: "click", metrics: { results: 12, unitCost: usd(2.4), spent: usd(28.8) } }),
];

function campaigns(q: URLSearchParams): S<"CampaignList"> {
  const status = q.get("status") ?? "all";
  const on = (a: Campaign) => a.status !== "paused";
  return {
    state: "ready", updatedAt: ago(0.2), sync: { syncedAt: ago(0.2), stale: false }, autoRefresh: false, access: { readOnly: false, lapseUntil: null }, unplaced: 0, sourceFallback: false,
    sources: { all: 5, here: 5, network: 0, other_account: 0 }, range: { since: day(6), until: day(0), earliest: day(89), today: day(0) }, started: null, trial: null,
    summary: { dailyBudget: usd(40), spent: usd(136.64), running: ads.filter(on).length },
    counts: { running: ads.filter(on).length, paused: ads.filter(a => !on(a)).length, all: ads.length }, total: ads.length,
    campaigns: ads.filter(a => status === "all" || (status === "running") === on(a)),
  };
}
function campaign(id: string): CampaignDetail | null {
  const a = ads.find(x => x.id === id);
  if (!a) return null;
  return {
    id: a.id, name: a.name, kind: a.kind, goal: a.goal, status: a.status, network: a.network, parentName: a.name, dailyBudget: a.dailyBudget, audience: a.audience, endsAt: null,
    learning: a.controls.learning ? { hours: 31, total: 72, readyAt: ahead(41) } : null, problem: null,
    stats: a.metrics ? { unitCost: a.metrics.unitCost ?? usd(0), unitCostDeltaPct: -8, spent: a.metrics.spent, results: a.metrics.results, resultsDeltaPct: 12, impressions: 18_420, ctr: 1.9 } : null,
    ads: [
      { id: "a1", externalId: "xa1", position: 1, format: "image", name: "Yangi guruhlar ochildi", text: "Yangi guruhlar ochildi", status: a.status, results: 24, unitCost: usd(1.6), spent: usd(38.4) },
      { id: "a2", externalId: "xa2", position: 2, format: "video", name: "O'quvchimiz fikri", text: "O'quvchimiz fikri", status: a.status, results: 14, unitCost: usd(2.25), spent: usd(31.52) },
    ],
    settings: { typeEn: "Leads", resultEvent: "Lead", place: "Toshkent shahri", startsAt: ago(290), limit: null, form: "Kursga yozilish" },
    groups: null, history: [{ id: "h1", text: "Kunlik byudjet 8 USD dan 10 USD ga oshirildi", at: ago(50), by: "you_changed" }], controls: a.controls, access: { readOnly: false, lapseUntil: null },
    panel: { hasChoice: true, hasFigures: false, periods: [] }, creatives: null,
  };
}

/* ---------------- figures ---------------- */

const daysOf = (q: URLSearchParams) => {
  const from = q.get("start") ?? q.get("since");
  if (from) return Math.round((Date.parse(day(0)) - Date.parse(from)) / (24 * HOUR)) + 1;
  return q.get("period") === "today" ? 1 : Number(q.get("period")) || 7;
};
function numbers(q: URLSearchParams): Numbers {
  const days = daysOf(q);
  const period = q.get("period") ?? "custom";
  const wave = (i: number, base: number) => Math.round(base * (1 + 0.45 * Math.sin(i * 1.3) + 0.15 * Math.cos(i * 0.6)));
  const spend = Array.from({ length: days }, (_, i) => wave(i, 1900));
  const leads = Array.from({ length: days }, (_, i) => wave(i + 1, 9));
  const total = spend.reduce((a, b) => a + b, 0);
  const count = leads.reduce((a, b) => a + b, 0);
  const points = leads.map((value, i) => ({ x: i, y: 0, label: day(days - 1 - i), display: String(value), value }));
  const outcome = (kind: string, results: number, minor: number, delta: number, good: boolean) => ({
    kind, label: kind, cost_label: "", hint: "", headline_note: "", count: String(results), cost: "", spend: "", spend_minor: minor, results, cost_minor: Math.round(minor / results), delta_pct: delta, is_good: good,
  });
  return {
    crm_qualified: null, lead_quality: null, periods: [], page: { name: "Everest o'quv markazi", key: "p", currency: "USD" },
    ad_account: { id: "a", name: "Everest", currency: "USD", timezone: "Asia/Tashkent" } as Numbers["ad_account"],
    filters: { key: period, since: day(days - 1), until: day(0), days, is_custom: period === "custom", earliest: day(89) },
    synced_at: ago(0.3), behind_since: null, is_stale: false, since: ago(1), syncing: false, account_ids: [], auto_refresh: false, tries: 0, poll_seconds: 1,
    dashboard: {
      currency: "USD", exponent: 2, has_run: true, decisions: [], by_city: [], by_city_source: "", by_hour: [], segments: [],
      leads: leadRows.slice(0, 4).map(l => ({ pk: l.id, name: l.full_name, city: l.city, phone_masked: "", when: l.submitted_at, campaign: l.source?.campaign_name ?? "", verdict: "" })),
      period: {
        key: period, label: period, spend: "", leads: count, qualified: 0, cpl: "", cpql: "", reported_leads: 0, reported_cpl: "", quality_pct: 0, spend_minor: total, day_spend: spend, days,
        kpis: [{ key: "spend", label: "", display: "", delta_pct: 14, trend: "up", is_good: true, hint: "" }],
        outcomes: [outcome("lead", count, Math.round(total * 0.8), 18, true), outcome("chat", Math.max(1, Math.round(count / 3)), Math.round(total * 0.2), -6, false)],
        series: [], funnel: [], views: [{ kind: "lead", label: "", funnel: [], series: [{ key: "count", label: "", polyline: "", peak: "", floor: "", points }] }],
        campaigns: ads.filter(a => a.metrics).map(a => ({ name: a.name, delivery: "active", delivery_label: "", spend: "", spend_minor: a.metrics?.spent.minor ?? 0, leads: a.metrics?.results ?? 0, qualified: 0, cpl: "", cpql: "", note: "", results: a.metrics?.results, kind: a.kind, result_cost_minor: a.metrics?.unitCost?.minor })),
      },
    },
  };
}

/* ---------------- leads and the board ---------------- */

const people = ["Dilnoza Karimova", "Javohir Tursunov", "Malika Rahimova", "", "Sardor Aliyev", "Nigora Usmonova", "Bekzod Yo'ldoshev", "Zarina Qodirova"];
const source: S<"AdLabel"> = { external_id: "xa1", name: "Yangi guruhlar ochildi", adset_name: "Toshkent, 22–45", campaign_name: "Ingliz tili kursi — kuzgi qabul" };
const leadRows: Lead[] = people.map((full_name, i) => ({
  id: `l${i}`, full_name, phone_e164: `+99890000000${i}`, email: "", city: "Toshkent", provider: "meta", form: "Kursga yozilish", campaign_external_id: "x1", adset_external_id: "s1", ad_external_id: "xa1",
  submitted_at: ago(0.4 + i * 5), is_test: false, is_organic: false, anonymized_at: null, verdict: null, note: "", source, place: null, is_new: i < 2,
}));
const stages: S<"StageOut">[] = [
  { id: "s-new", name: "Yangi lid", color: "#3B82F6", kind: "new", position: 0, counts_as_quality: false },
  { id: "s-work", name: "Jarayonda", color: "#F59E0B", kind: "open", position: 1, counts_as_quality: false },
  { id: "s-meet", name: "Uchrashuv belgilandi", color: "#8B5CF6", kind: "open", position: 2, counts_as_quality: true },
  { id: "s-won", name: "Sotildi", color: "#10B981", kind: "won", position: 3, counts_as_quality: true },
  { id: "s-lost", name: "Rad etildi", color: "#EF4444", kind: "lost", position: 4, counts_as_quality: false },
];
const me = { id: "u1", full_name: "Aziza Nurmatova", email: "demo@example.com" };
const manager = { id: "u2", full_name: "Kamola Ergasheva", email: "kamola@example.com" };
const where = ["s-new", "s-new", "s-new", "s-new", "s-work", "s-work", "s-meet", "s-won"];
const cards: CrmCard[] = leadRows.map((l, i) => ({
  id: `c${i}`, stage_id: where[i] ?? "s-new", assignee: i > 3 ? (i % 2 ? manager : me) : null, due_at: i === 4 ? ago(3) : i === 5 ? ahead(2) : null, due_note: i === 4 ? "Narxini aytish" : "", attempts: i === 5 ? 2 : 0,
  last_note: i === 4 ? "Kechki guruhni so'radi, narxini aniqlab qayta qo'ng'iroq qilish kerak." : "", last_note_at: null, returned: i === 1 ? 1 : 0, qualified_at: i > 5 ? ago(10) : null,
  won_amount_minor: i === 7 ? 120_000_000 : null, currency: "UZS", lost_reason_name: "", closed_at: i === 7 ? ago(5) : null, taken_at: null, created_at: l.submitted_at,
  lead: { id: l.id, full_name: l.full_name, phone_e164: l.phone_e164, email: "", city: l.city, ad_external_id: "xa1", ad_title: source.name ?? "", campaign_name: source.campaign_name, submitted_at: l.submitted_at },
}));
const history = new Map<string, S<"app__modules__crm__schemas__HistoryOut">[]>();
const log = (id: string, kind: string, text = "") => history.set(id, [{ kind, text, actor: me, created_at: new Date().toISOString() }, ...(history.get(id) ?? [])]);
let version = 1;

function board(q: URLSearchParams): Board {
  const ask = (q.get("q") ?? "").toLowerCase();
  const digits = ask.replace(/\D/g, "");
  const f = q.get("f");
  const late = (x: CrmCard) => !!x.due_at && !x.closed_at && new Date(x.due_at) < new Date();
  const task = (x: CrmCard) => !!x.due_at && !x.closed_at && !late(x);
  const untaken = (x: CrmCard) => x.stage_id === "s-new" && !x.assignee;
  const kept = cards.filter(x => (!ask || x.lead.full_name.toLowerCase().includes(ask) || (!!digits && x.lead.phone_e164.includes(digits))) && (f === "late" ? late(x) : f === "tasks" ? task(x) : f === "untaken" ? untaken(x) : true));
  return {
    pair: "p:a", pairs: [], setup_needed: false, running: true, is_owner: true, currency: "UZS", cursor: String(version),
    late: cards.filter(late).length, tasks: cards.filter(task).length, untaken: cards.filter(untaken).length, today: 4, members: [],
    columns: stages.map(stage => {
      const mine = kept.filter(x => x.stage_id === stage.id);
      return { stage, cards: mine, total: mine.length, won_minor: 0, reasons: [], start: 0, hidden: 0, next_start: mine.length };
    }),
  };
}
const answers = [{ key: "level", label: "Darajangiz qanday?", values: ["Boshlang'ich"] }, { key: "time", label: "Qaysi vaqt qulay?", values: ["Kechki 18:00 dan keyin"] }];
const cardView = (x: CrmCard): CardView => ({
  card: x, answers, source, stages, currency: "UZS", can_work: true, can_move: true, pair: "p:a",
  members: [{ id: "m2", user: manager, is_active: true, seated: true, takes_leads: true, must_change_password: false, kpi_fix_minor: null, kpi_percent: null, kpi_currency: "UZS" }],
  reasons: [{ id: "r1", name: "Narxi qimmat" }, { id: "r2", name: "Vaqti to'g'ri kelmadi" }, { id: "r3", name: "Noto'g'ri raqam" }],
  history: [...(history.get(x.id) ?? []), { kind: "arrived", text: "", actor: null, created_at: x.created_at }],
});

function pressCard(x: CrmCard, op: string, b: Record<string, string>) {
  version++;
  const to = (kind: string) => stages.find(s => s.kind === kind)?.id ?? x.stage_id;
  if (op === "take") x.assignee = me;
  if (op === "move") x.stage_id = b.to ?? x.stage_id;
  if (op === "note") x.last_note = b.text ?? "";
  if (op === "no-answer") x.attempts++;
  if (op === "due") Object.assign(x, { due_at: b.due, due_note: b.note });
  if (op === "due/done") Object.assign(x, { due_at: null, due_note: "" });
  if (op === "win") Object.assign(x, { stage_id: to("won"), won_amount_minor: Number((b.amount ?? "0").replace(/\s/g, "")) * 100, closed_at: new Date().toISOString() });
  if (op === "lose") Object.assign(x, { stage_id: to("lost"), lost_reason_name: "Narxi qimmat", closed_at: new Date().toISOString() });
  if (op === "assign") x.assignee = [me, manager].find(u => u.id === b.assignee) ?? null;
  const kind: Record<string, string> = { take: "taken", move: "moved", note: "note", "no-answer": "no_answer", due: "due_set", "due/done": "due_done", win: "won", lose: "lost", assign: "assigned" };
  log(x.id, kind[op] ?? "note", b.text ?? b.note ?? "");
}

/* ---------------- what the CRM sold, the plan, the business ---------------- */

function stats(q: URLSearchParams): Stats {
  const days = daysOf(q);
  const daily = Array.from({ length: days }, (_, i) => Math.max(1, Math.round(9 * (1 + 0.45 * Math.sin((i + 1) * 1.3)))));
  const won = daily.map((v, i) => Math.round(v * (i % 3 ? 0.12 : 0.3)));
  const all = daily.reduce((a, b) => a + b, 0);
  const sold = won.reduce((a, b) => a + b, 0);
  const deal = 120_000_000;
  const spend = days * 24_000_000;
  const share = [1, 0.74, 0.41, all ? sold / all : 0, 0.18];
  const cell = (value: number) => ({ value, missing: null });
  const metric = (key: string, label: string, unit: "money" | "percent" | "ratio" | "minutes", lower_is_better = false) => ({ key, label, unit, lower_is_better });
  return {
    state: "on", range: { since: day(days - 1), until: day(0), today: day(0) }, currency: "UZS",
    totals: { leads: all, qualified: Math.round(all * 0.41), won: sold, lost: Math.round(all * 0.18), open: 7, late: 1, revenue_minor: sold * deal, avg_deal_minor: sold ? deal : null, conversion_pct: Math.round((sold / all) * 100), qualified_pct: 41, first_response_min: 12, leads_delta_pct: 18, revenue_delta_pct: 23 },
    funnel: stages.map((stage, i) => ({ stage, count: Math.round(all * (share[i] ?? 0)), pct: Math.round((share[i] ?? 0) * 100) })),
    daily: { days: daily.map((_, i) => day(days - 1 - i)), leads: daily, won },
    managers: [me, manager].map((user, i) => ({ user, leads: Math.round(all * (i ? 0.45 : 0.55)), won: i ? Math.floor(sold / 2) : Math.ceil(sold / 2), revenue_minor: (i ? Math.floor(sold / 2) : Math.ceil(sold / 2)) * deal, conversion_pct: i ? 16 : 19 })),
    ads: ads.slice(0, 3).map((a, i) => ({ id: a.id, name: a.name, leads: Math.round(all * [0.6, 0.15, 0.25][i]!), qualified: 0, won: Math.round(sold * [0.6, 0.1, 0.3][i]!), revenue_minor: Math.round(sold * [0.6, 0.1, 0.3][i]!) * deal })),
    reasons: [{ name: "Narxi qimmat", count: 6, pct: 50 }, { name: "Vaqti to'g'ri kelmadi", count: 4, pct: 33 }, { name: "Noto'g'ri raqam", count: 2, pct: 17 }],
    sales: {
      state: "on", currency: "UZS", missing_words: {},
      metrics: [metric("spend", "Sarflandi", "money"), metric("revenue", "Daromad", "money"), metric("roas", "ROAS", "ratio"), metric("cac", "Mijoz narxi (CAC)", "money", true), metric("conversion", "Konversiya", "percent"), metric("avg_deal", "O'rtacha chek", "money"), metric("deal_time", "Bitim muddati", "minutes", true)],
      totals: { spend: cell(spend), revenue: cell(sold * deal), roas: cell((sold * deal) / spend), cac: sold ? cell(Math.round(spend / sold)) : { value: null, missing: null }, conversion: cell((sold / all) * 100), avg_deal: cell(deal), deal_time: cell(4300) },
      earlier: { spend: cell(spend * 0.9), roas: cell((sold * deal) / spend / 1.1), cac: cell(Math.round(spend / Math.max(1, sold)) * 1.08), conversion: cell((sold / all) * 92), avg_deal: cell(deal), deal_time: cell(4900) },
    },
  };
}

const plan = (code: string, name: string, price: number, pages: number, adsets: number, highlights: string[], is_one_time = false): S<"app__modules__billing__schemas__PlanOut"> => ({
  id: code, code, name, tagline: "", price, currency: "UZS", period_days: is_one_time ? 7 : 30, max_adsets: adsets, daily_chat_requests: 50, included_pages: pages, included_google_accounts: 1, extra_page_price: 100_000, is_one_time, features: [], highlights, per_page: null,
});
// Made-up prices: the real ones come from the backend.
const plans = [plan("standart", "Standart", 500_000, 1, 20, ["1 ta Business account", "AI chat", "To'liq tahlil"]), plan("pro", "Pro", 1_000_000, 3, 60, ["3 ta Business account", "Barcha AI-funksiyalar", "Ustuvor qo'llab-quvvatlash"])];
const subscription = { id: "sub", status: "active", plan: plans[0]!, extra_pages: 0, started_at: ago(18 * 24), expires_at: ahead(12 * 24), term_started_at: ago(18 * 24), setup_completed_at: ago(18 * 24), ad_account_id: null };
const bill = (number: string, back: number): S<"InvoiceOut"> => ({ number, kind: "plan", status: "paid", plan: plans[0]!, amount_minor: 50_000_000, credit_minor: 0, wallet_minor: 0, currency: "UZS", period_days: 30, pages: 0, pages_minor: 0, expires_at: null, paid_at: ago(back * 24), created_at: ago(back * 24), paid_via: "multicard" });
// Only what the app reads: the rest of the answer is the website's purchase dialog.
const billing = { plans, cards: plans.map(p => ({ code: p.code, tag: "", action: "pick" })), subscription, term: { days_left: 12, days_total: 30, percent_left: 40 }, page_slots: { allowed: 1, used: 1, free: 0 }, adsets_running: 4, chat: { limit: 50, used: 8 }, recent_bills: [bill("1002", 18), bill("1001", 48)], featured: "pro", sales_offer: null } as unknown as Billing["plans"];
const status: Billing["status"] = { is_read_only: false, subscription, never_subscribed: false, may_prepare: true, days_left: 12, ending_soon: false, lapse_until: "", frozen: null, sales_offer: null };

const account = (id: string, name: string) => ({ id, external_id: id, name, currency: "USD" });
const network = (provider: string, name: string, pageName?: string): S<"NetworkOut"> => ({ provider, kind: "ads", pair: "", page: pageName ? { id: `p-${name}`, external_id: "1", name: pageName, instagram_username: "" } : null, ad_account: account(`a-${name}`, name), bound_at: ago(3000) });
const businesses: S<"BusinessCardOut">[] = [
  { name: "Everest o'quv markazi", networks: [network("meta", "Everest", "Everest o'quv markazi"), network("google", "Everest Search")] },
  { name: "Everest Kids", networks: [network("meta", "Everest Kids", "Everest Kids")] },
  { name: "Everest Online", networks: [] },
].map((x, i) => ({ id: `b${i}`, category_label: "O'quv markazi", city: "Toshkent", access: { is_owner: true, roles: [], is_rop: false, reads_all_leads: true, grants: [] }, ...x }));

/* ---------------- the calls ---------------- */

const REFUSED = (status: number, detail: string) => ({ status, body: { detail } });
export function answer(method: string, path: string, q: URLSearchParams, b: Record<string, string>): { status: number; body?: unknown } {
  const ok = (body: unknown) => ({ status: 200, body });
  if (path === "/auth/login") return b.password === "demo" ? ok({ access_token: "a", refresh_token: "r" }) : REFUSED(401, "Email yoki parol noto'g'ri.");
  if (path === "/auth/refresh") return ok({ access_token: "a", refresh_token: "r" });
  if (path === "/auth/reset/email") return ok({ message: "Havola yuborildi. Emailingizni tekshiring." });
  if (path === "/account") return ok({ ...me, phone: "+998900000000", language: "uz", is_staff: false, date_joined: ago(9000), email_verified_at: null, welcomed_at: null, crm_owner_id: null, kind: "client" } satisfies S<"UserOut">);
  if (path === "/account/language") return ok({});
  if (path === "/v3/businesses") return ok({ businesses } satisfies S<"BusinessListOut">);
  const b0 = businesses.find(x => path === `/v3/businesses/${x.id}`);
  if (b0)
    return ok({
      ...b0, members_count: 2,
      profile: { id: b0.id, page_id: null, ad_account_id: null, name: b0.name, category: "education", category_label: "O'quv markazi", timezone: "Asia/Tashkent", country_code: "UZ", city: "Toshkent", lat: null, lng: null, contact_phone: "+998900000000", website: "https://example.com/", offer_text: "Birinchi dars bepul. Guruhda 10 kishigacha.", working_hours: {}, regions: [{ key: "1", name: "Toshkent", kind: "city" }] },
    } satisfies S<"BusinessDetailOut">);
  if (path === "/billing") return ok(billing);
  if (path === "/billing/status") return ok(status);
  if (path === "/billing/display") return ok({ country: "UZ", currency: "UZS", uzs_per_usd: null, rate_date: "" });
  if (path === "/billing/card") return ok({ available: true, card: { pan: "860000******0000", ps: "uzcard", holder: "", bound_at: ago(400) }, autopay: true, pending: false, next_charge_at: ahead(12 * 24) });
  if (path === "/crm/stats") return ok(stats(q));
  if (path === "/connections/cabinet") return ok({ pair: null, pairs: [] });
  if (path.startsWith("/metrics/numbers")) return ok(numbers(q));
  if (path === "/campaigns") return ok(campaigns(q));
  let m = /^\/campaigns\/(\w+)\/(pause|resume)$/.exec(path);
  if (m) {
    const a = ads.find(x => x.id === m?.[1]);
    if (!a) return REFUSED(404, "Topilmadi");
    const on = m[2] === "resume";
    Object.assign(a, { status: on ? "active" : "paused", controls: controls({ canPause: on, canResume: !on }) });
    return ok({ level: "campaign", externalId: a.externalId, pending: false, stalled: false, failure: null, action: null, tries: 0, pollSeconds: 1 } satisfies S<"ControlState">);
  }
  m = /^\/campaigns\/(\w+)\/ads$/.exec(path);
  if (m) return ok(campaign(m[1] ?? "")?.ads ?? []);
  m = /^\/campaigns\/(\w+)$/.exec(path);
  if (m) {
    const a = campaign(m[1] ?? "");
    return a ? ok(a) : REFUSED(404, "Bu reklama topilmadi.");
  }
  if (path === "/leads") {
    const ask = (q.get("q") ?? "").toLowerCase();
    const rows = leadRows.filter(l => l.full_name.toLowerCase().includes(ask));
    return ok({ rows, crm_on: true, page: { number: 1, pages: 1, total: rows.length, first: 1, last: rows.length }, newest_at: ago(0.4) });
  }
  m = /^\/leads\/(\w+)(\/verdict)?$/.exec(path);
  if (m) {
    const l = leadRows.find(x => x.id === m?.[1]);
    if (!l) return REFUSED(404, "Bu lid topilmadi.");
    if (m[2]) l.verdict = b.status || null;
    return ok({ ...l, place: { stage_name: "Yangi lid", color: "#3B82F6", assignee: "" }, answer_rows: answers, statuses: [] } satisfies LeadDetail);
  }
  if (path === "/crm/pulse") return q.get("cursor") === String(version) ? { status: 204 } : ok({});
  if (path === "/crm") return ok(board(q));
  m = /^\/crm\/cards\/(\w+)(?:\/(.+))?$/.exec(path);
  if (m) {
    const x = cards.find(k => k.id === m?.[1]);
    if (!x) return REFUSED(404, "Bu lid topilmadi.");
    if (method === "POST") pressCard(x, m[2] ?? "", b);
    return ok(method === "POST" ? x : cardView(x));
  }
  return REFUSED(404, `Demo: ${method} ${path}`);
}

export function startDemo() {
  setTransport(async (url, init) => {
    await new Promise(done => setTimeout(done, 250));
    const u = new URL(url);
    const path = u.pathname.replace(/^\/api(\/v1)?/, "");
    const r = answer(init.method ?? "GET", path, u.searchParams, init.body ? (JSON.parse(String(init.body)) as Record<string, string>) : {});
    // A copy, as a server's answer would be: the screens must never hold the demo's own objects.
    return { ok: r.status < 400, status: r.status, json: async () => JSON.parse(JSON.stringify(r.body ?? null)) as unknown } as Response;
  });
}
