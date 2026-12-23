import { ApiError, api, setScope, setTransport, toError, urlOf } from "./client";
import { accessOf, pickBusiness } from "./business";
import { press } from "./queries";
import { session } from "./session";

jest.mock("expo-secure-store", () => ({ getItemAsync: async () => null, setItemAsync: async () => undefined, deleteItemAsync: async () => undefined }));
jest.mock("@react-native-async-storage/async-storage", () => require("@react-native-async-storage/async-storage/jest/async-storage-mock"));

const reply = (status: number, body?: unknown) => ({ ok: status < 400, status, json: async () => body }) as Response;
const auth = (init: RequestInit) => (init.headers as Record<string, string>).Authorization;
const fails = (p: Promise<unknown>) => p.then(() => null, (e: unknown) => e as ApiError);

afterEach(async () => {
  setTransport(null);
  setScope({ business: null, pair: null, member: false });
  await session.clear();
});

describe("the session", () => {
  test("calls refused together spend the refresh token once, and all of them go through", async () => {
    await session.set({ access_token: "old", refresh_token: "r1" });
    const spent: string[] = [];
    setTransport(async (url, init) => {
      if (url.endsWith("/auth/refresh")) {
        spent.push((JSON.parse(String(init.body)) as { refresh_token: string }).refresh_token);
        return reply(200, { access_token: "new", refresh_token: "r2" });
      }
      return auth(init) === "Bearer new" ? reply(200, { ok: true }) : reply(401, { detail: "x" });
    });
    await expect(Promise.all([api("/a"), api("/b"), api("/c")])).resolves.toHaveLength(3);
    expect(spent).toEqual(["r1"]);
    expect(session.refresh).toBe("r2");
  });

  test("a refused refresh token signs out; a server that is down does not", async () => {
    await session.set({ access_token: "old", refresh_token: "r1" });
    setTransport(async url => (url.endsWith("/auth/refresh") ? reply(503) : reply(401)));
    expect((await fails(api("/a")))?.status).toBe(503);
    expect(session.signedIn()).toBe(true);
    setTransport(async () => reply(401, { detail: "x" }));
    expect((await fails(api("/a")))?.status).toBe(401);
    expect(session.signedIn()).toBe(false);
  });
});

describe("the business on screen", () => {
  test("is named on its own calls only", async () => {
    await session.set({ access_token: "a", refresh_token: "r" });
    setScope({ business: "b1", pair: null, member: false });
    const named: Record<string, string | undefined> = {};
    setTransport(async (url, init) => {
      named[new URL(url).pathname] = (init.headers as Record<string, string>)["X-Business"];
      return reply(200, {});
    });
    await Promise.all([api("/campaigns"), api("/crm/cards/1"), api("/account")]);
    expect(named).toEqual({ "/api/v1/campaigns": "b1", "/api/v1/crm/cards/1": "b1", "/api/v1/account": undefined });
  });

  test("a manager's CRM is opened by its pair", () => {
    const s = { business: "b1", pair: "p:a", member: true };
    expect(urlOf("/crm", { q: "" }, s)).toMatch(/\/api\/v1\/crm\?pair=p%3Aa$/);
    expect(urlOf("/v3/businesses", {}, s)).toMatch(/\/api\/v3\/businesses$/);
  });

  test("is the one chosen here, else the cabinet's, else the first", () => {
    const card = (id: string, pair: string) => ({ id, networks: [{ provider: "meta", pair }], access: { grants: [] } }) as unknown as Parameters<typeof accessOf>[1] & object;
    const all = [card("a", "1"), card("b", "2")];
    expect(pickBusiness(all, null, "2")?.id).toBe("b");
    expect(pickBusiness(all, "a", "2")?.id).toBe("a");
    expect(pickBusiness(all, "gone", null)?.id).toBe("a");
    expect(pickBusiness([], null, null)).toBeNull();
  });

  test("a person sees what the business granted; with nothing named, the board alone", () => {
    const to = (grants: unknown[]) => accessOf(true, { access: { grants } } as unknown as Parameters<typeof accessOf>[1]);
    expect(to([])).toMatchObject({ dashboard: false, ads: false, crm: true, leads: false });
    expect(to([{ area: "ads", provider: "meta", level: "view" }])).toMatchObject({ ads: true, crm: false });
  });
});

test("refusals are read in every shape the backend writes them", () => {
  expect(toError(409, { detail: "Band", code: "busy" })).toMatchObject({ code: "busy", message: "Band" });
  expect(toError(422, { detail: [{ loc: ["body", "email"], msg: "Value error, noto'g'ri" }] }).fields).toEqual({ email: "noto'g'ri" });
  expect(toError(409, { detail: { crm: "seat" } }).code).toBe("crm_seat");
  expect(toError(502, null)).toMatchObject({ code: "http_502", message: "" });
});

describe("an answer that did not arrive whole", () => {
  const { fetch } = globalThis;
  afterEach(() => {
    globalThis.fetch = fetch;
    jest.useRealTimers();
  });
  test("is an error, not an empty success", async () => {
    globalThis.fetch = async () => ({ ok: true, status: 200, text: async () => '{"rows": [' }) as Response;
    expect(await fails(api("/leads"))).toMatchObject({ status: 0, code: "unreadable" });
  });
  test("ends in an error when it stalls after its headers", async () => {
    jest.useFakeTimers();
    globalThis.fetch = async (_, init) => ({ ok: true, status: 200, text: () => new Promise((_done, no) => init?.signal?.addEventListener("abort", () => no(new Error("aborted")))) }) as Response;
    const said = fails(api("/leads"));
    await jest.advanceTimersByTimeAsync(30_000);
    expect(await said).toMatchObject({ status: 0, code: "network" });
  });
});

describe("stopping an advert", () => {
  const state = { level: "campaign", externalId: "x1", pending: false, stalled: false, failure: null, action: null, tries: 0, pollSeconds: 0 };
  test("is done only once the network has answered", async () => {
    const asked: string[] = [];
    setTransport(async url => {
      asked.push(new URL(url).pathname);
      return reply(200, asked.length === 1 ? { ...state, pending: true } : state);
    });
    await press("1", "pause");
    expect(asked).toEqual(["/api/v1/campaigns/1/pause", "/api/v1/campaigns/manage/campaign/x1/state"]);
  });
  test("a refusal that comes as a 200 is still a refusal", async () => {
    setTransport(async () => reply(200, { ...state, refused: "Obuna tugagan" }));
    expect((await fails(press("1", "pause")))?.message).toBe("Obuna tugagan");
    setTransport(async () => reply(200, { ...state, failure: { text: "Meta rad etdi", fix: null } }));
    expect((await fails(press("1", "pause")))?.message).toBe("Meta rad etdi");
  });
  test("a network that never confirmed is not a success", async () => {
    setTransport(async () => reply(200, { ...state, pending: true, stalled: true }));
    expect((await fails(press("1", "pause")))?.code).toBe("unconfirmed");
    // The press was taken and only the read after it was lost.
    setTransport(async url => (url.endsWith("/pause") ? reply(200, { ...state, pending: true }) : reply(503)));
    expect((await fails(press("1", "pause")))?.code).toBe("unconfirmed");
  });
  test("is followed in the name of the business it was pressed in", async () => {
    await session.set({ access_token: "a", refresh_token: "r" });
    const named: (string | undefined)[] = [];
    setTransport(async (_, init) => {
      named.push((init.headers as Record<string, string>)["X-Business"]);
      setScope({ business: "B", pair: null, member: false });
      return reply(200, { ...state, pending: named.length === 1 });
    });
    await press("1", "pause", { business: "A", pair: null, member: false });
    expect(named).toEqual(["A", "A"]);
  });
});
