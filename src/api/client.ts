import type { components } from "./schema";
import { session } from "./session";

export type S<K extends keyof components["schemas"]> = components["schemas"][K];

export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? "https://api.targetolog.ai";
const TIMEOUT_MS = 30_000;

export class ApiError extends Error {
  constructor(
    /** 0: the server was never reached. */
    readonly status: number,
    readonly code: string,
    message: string,
    readonly fields: Record<string, string> = {},
  ) {
    super(message);
  }
}

/** The backend's refusals: `{detail, code, problems}`, a 422 list, the CRM's `{detail: {crm: "seat"}}`, or a network's
    own refusal with its cause. */
export function toError(status: number, data: unknown): ApiError {
  const d = (data ?? {}) as { detail?: unknown; code?: string; problems?: Record<string, unknown>; refusal?: { title?: string; cause?: string } };
  const code = d.code ?? `http_${status}`;
  if (d.refusal?.title) return new ApiError(status, code, [d.refusal.title, d.refusal.cause].filter(Boolean).join("\n"));
  if (d.problems && typeof d.problems === "object") {
    const fields: Record<string, string> = {};
    for (const [k, v] of Object.entries(d.problems)) fields[k] = String(v);
    return new ApiError(status, code, typeof d.detail === "string" && d.detail ? d.detail : (Object.values(fields)[0] ?? ""), fields);
  }
  if (Array.isArray(d.detail)) {
    const fields: Record<string, string> = {};
    for (const e of d.detail as { loc?: (string | number)[]; msg?: string }[]) {
      const key = String(e.loc?.at(-1) ?? "");
      if (e.msg) fields[key] ??= e.msg.replace(/^Value error, /, "");
    }
    return new ApiError(status, "invalid", Object.values(fields)[0] ?? "", fields);
  }
  if (d.detail && typeof d.detail === "object") return new ApiError(status, `crm_${String((d.detail as { crm?: unknown }).crm ?? "refused")}`, "");
  return new ApiError(status, code, typeof d.detail === "string" ? d.detail : "");
}

/* The business on screen. An owner's calls name it in X-Business; a person working in someone else's business opens its
   CRM by the pair instead (the backend does not read the header there). */
export interface Scope {
  business: string | null;
  pair: string | null;
  member: boolean;
}
let scope: Scope = { business: null, pair: null, member: false };
export const setScope = (s: Scope) => {
  scope = s;
};
const PER_BUSINESS = /^\/(metrics|leads|crm|campaigns)(\/|\?|$)/;

export interface Init {
  method?: "GET" | "POST" | "PUT";
  query?: Record<string, string | number | boolean | undefined>;
  json?: unknown;
  /** Sent without the session: signing in, asking for a password link. */
  anonymous?: boolean;
  /** The business the call speaks for. A flow of several calls passes the one it began with: the reader may switch
      meanwhile. Unnamed, it is the one on screen when the call is made. */
  scope?: Scope;
}

export function urlOf(path: string, query: Init["query"] = {}, s = scope): string {
  const q = Object.entries(query).filter(([, v]) => v !== undefined && v !== "");
  if (s.member && s.pair && /^\/crm(\/|$)/.test(path)) q.push(["pair", s.pair]);
  const tail = q.map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`).join("&");
  return `${API_URL}/api${path.startsWith("/v3/") ? "" : "/v1"}${path}${tail ? `?${tail}` : ""}`;
}

type Answer = Pick<Response, "ok" | "status" | "json">;
type Send = (url: string, init: RequestInit) => Promise<Answer>;
async function overNetwork(url: string, init: RequestInit): Promise<Answer> {
  const stop = new AbortController();
  // A stalled connection must end in an error the reader can retry, not in an endless spinner.
  const timer = setTimeout(() => stop.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, { ...init, signal: stop.signal });
    // Read under the same clock: a connection can stall after the headers too.
    const text = await res.text();
    return { ok: res.ok, status: res.status, json: async () => JSON.parse(text) as unknown };
  } catch {
    throw new ApiError(0, "network", "");
  } finally {
    clearTimeout(timer);
  }
}
let send: Send = overNetwork;
/** The demo build and the tests answer calls themselves. */
export const setTransport = (fn: Send | null) => {
  send = fn ?? overNetwork;
};

let refreshing: Promise<boolean> | null = null;
/** One refresh for everybody: a refresh token works once, so two calls must never spend it at the same time. */
const refreshSession = () =>
  (refreshing ??= refreshOnce().finally(() => {
    refreshing = null;
  }));

async function refreshOnce(): Promise<boolean> {
  const token = session.refresh;
  if (!token) return false;
  const r = await send(urlOf("/auth/refresh"), {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ refresh_token: token }),
  });
  if (r.ok) {
    await session.set((await r.json()) as S<"TokenPair">);
    return true;
  }
  // Only the backend refusing the token ends the session; a deploy or a busy server keeps it.
  if (r.status >= 400 && r.status < 500 && r.status !== 408 && r.status !== 429) {
    await session.clear();
    return false;
  }
  throw new ApiError(r.status, "refresh_failed", "");
}

async function raw(path: string, init: Init, at: Scope, retried = false): Promise<Answer> {
  // Signed in from the last visit: the access token was never stored, so it is asked for first.
  if (!init.anonymous && !session.access && session.refresh) await refreshSession();
  const used = session.access;
  const headers: Record<string, string> = { Accept: "application/json" };
  if (init.json !== undefined) headers["Content-Type"] = "application/json";
  if (!init.anonymous && used) headers.Authorization = `Bearer ${used}`;
  if (!init.anonymous && at.business && PER_BUSINESS.test(path)) headers["X-Business"] = at.business;
  const res = await send(urlOf(path, init.query, at), { method: init.method ?? "GET", headers, body: init.json === undefined ? undefined : JSON.stringify(init.json) });
  if (res.status !== 401 || init.anonymous || retried) return res;
  // Another call may have refreshed while this one was on its way: its token is tried before spending one more.
  if (session.access !== used || (await refreshSession())) return raw(path, init, at, true);
  return res;
}

/** JSON in, JSON out. An empty answer (204) is `undefined`. */
export async function api<T>(path: string, init: Init = {}): Promise<T> {
  const res = await raw(path, init, init.scope ?? scope);
  if (res.status === 204) return undefined as T;
  const data: unknown = await res.json().catch(() => {
    // A page of a proxy or a cut answer is no answer: passed on as empty, it would leave the screen waiting forever.
    if (res.ok) throw new ApiError(0, "unreadable", "");
    return null;
  });
  if (!res.ok) throw toError(res.status, data);
  return data as T;
}
export const post = <T,>(path: string, json?: unknown, init?: Pick<Init, "query" | "scope">) => api<T>(path, { ...init, method: "POST", json });
