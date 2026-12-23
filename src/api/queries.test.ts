import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, createElement } from "react";
import { setScope, setTransport, type Scope } from "./client";
import { useBoard, useCampaignSwitch, useColumn, useLeads, useNumbers } from "./queries";
import { session } from "./session";

/* What the reader sees when they switch the business, leave a page or move a card while calls are on their way. */

jest.mock("@react-native-async-storage/async-storage", () => require("@react-native-async-storage/async-storage/jest/async-storage-mock"));
jest.mock("expo-secure-store", () => ({ getItemAsync: async () => null, setItemAsync: async () => undefined, deleteItemAsync: async () => undefined }));
const mockScreen: { scope: Scope } = { scope: { business: "A", pair: null, member: false } };
jest.mock("./business", () => ({ useBusiness: () => ({ business: { id: mockScreen.scope.business }, scope: mockScreen.scope }) }));

const { create } = require("react-test-renderer") as { create: (x: unknown) => { update: (x: unknown) => void; unmount: () => void } };
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const reply = (status: number, body?: unknown) => ({ ok: status < 400, status, json: async () => body });
const from = (init: RequestInit) => (init.headers as Record<string, string>)["X-Business"];
const pass = (ms: number) => act(() => new Promise<void>(done => setTimeout(done, ms)));

let qc: QueryClient;
const stand = (business: string) => {
  mockScreen.scope = { business, pair: null, member: false };
  setScope(mockScreen.scope);
};
/** Puts a hook on screen; `now()` is what it last answered. */
async function show<T>(hook: () => T) {
  let last: T;
  const Probe = () => {
    last = hook();
    return null;
  };
  const page = () => createElement(QueryClientProvider, { client: qc }, createElement(Probe));
  let root: ReturnType<typeof create>;
  await act(async () => {
    root = create(page());
  });
  return { now: () => last, draw: () => act(async () => root.update(page())), leave: () => act(async () => root.unmount()) };
}

beforeEach(async () => {
  qc = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 15_000, gcTime: Infinity }, mutations: { gcTime: Infinity } } });
  await session.set({ access_token: "a", refresh_token: "r" });
  stand("A");
});
afterEach(async () => {
  jest.useRealTimers();
  qc.clear();
  setTransport(null);
  await session.clear();
});

describe("switching the business", () => {
  test("never shows the old one's figures, while a new period keeps them fading", async () => {
    setTransport(async (_, init) => {
      await new Promise(done => setTimeout(done, 20));
      return reply(200, { who: from(init), filters: { until: "2026-01-01" } });
    });
    let period: "7" | "30" = "7";
    const s = await show(() => useNumbers(period));
    await pass(60);
    expect(s.now().data).toMatchObject({ who: "A" });
    period = "30";
    await s.draw();
    expect(s.now()).toMatchObject({ data: { who: "A" }, isPlaceholderData: true });
    await pass(60);
    stand("B");
    await s.draw();
    expect(s.now().data).toBeUndefined();
    await pass(60);
    expect(s.now().data).toMatchObject({ who: "B" });
    await s.leave();
  });

  test("leaves a board read that is on its way with the business it began for", async () => {
    setTransport(async (url, init) => {
      if (!url.includes("/pulse")) return reply(200, { who: from(init), cursor: "1" });
      await new Promise(done => setTimeout(done, 50));
      return reply(200, {});
    });
    const s = await show(() => useBoard("", "", true, false));
    await pass(20);
    void s.now().refetch();
    await pass(10);
    stand("B");
    await s.draw();
    await pass(100);
    expect(qc.getQueryData(["crm", "A", "board", "", ""])).toMatchObject({ who: "A" });
    expect(qc.getQueryData(["crm", "B", "board", "", ""])).toMatchObject({ who: "B" });
    await s.leave();
  });

  test("does the same for a list read page by page", async () => {
    const asked: string[] = [];
    setTransport(async (url, init) => {
      const n = Number(new URL(url).searchParams.get("page") ?? 1);
      asked.push(`${from(init)}${n}`);
      await new Promise(done => setTimeout(done, 20));
      return reply(200, { rows: [], page: { number: n, pages: 2 } });
    });
    const s = await show(() => useLeads("", true, false));
    await pass(40);
    void s.now().fetchNextPage();
    await pass(40);
    asked.length = 0;
    void s.now().refetch();
    await pass(5);
    stand("B");
    await s.draw();
    await pass(80);
    expect([...asked].sort()).toEqual(["A1", "A2", "B1"]);
    await s.leave();
  });
});

test("a refused press is told even after the page is left", async () => {
  setTransport(async () => {
    await new Promise(done => setTimeout(done, 30));
    return reply(200, { failure: { text: "Meta rad etdi" } });
  });
  const failed = jest.fn();
  const done = jest.fn();
  const s = await show(() => useCampaignSwitch({ done, failed }));
  await act(async () => s.now().mutate({ id: "1", action: "pause" }));
  await s.leave();
  await pass(60);
  expect(failed.mock.calls[0]?.[0]).toMatchObject({ message: "Meta rad etdi" });
  expect(done).not.toHaveBeenCalled();
});

describe("«Shu oy» of an account that is still on yesterday", () => {
  const month = async (accountToday: string) => {
    jest.useFakeTimers({ now: new Date(2026, 11, 23, 8), doNotFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "setImmediate", "clearImmediate", "queueMicrotask", "nextTick", "performance"] });
    const asked: string[] = [];
    setTransport(async url => {
      const q = new URL(url).searchParams;
      const end = q.get("end");
      asked.push(end ?? q.get("period") ?? "");
      return end && end > accountToday ? reply(422, { detail: "x" }) : reply(200, { filters: { until: end ?? accountToday } });
    });
    const s = await show(() => useNumbers("month"));
    await pass(40);
    const { data } = s.now();
    await s.leave();
    return { asked, until: data?.filters.until };
  };
  test("opens with its own day", async () => {
    stand("behind");
    expect(await month("2026-12-22")).toEqual({ asked: ["2026-12-23", "today", "2026-12-22"], until: "2026-12-22" });
  });
  test("costs nothing more where the day is the phone's", async () => {
    stand("here");
    expect(await month("2026-12-23")).toEqual({ asked: ["2026-12-23"], until: "2026-12-23" });
  });
});

test("the opened rest of a column is read again with the board, an unopened one is not asked for", async () => {
  let moved = false;
  const columns: string[] = [];
  setTransport(async url => {
    const { pathname } = new URL(url);
    if (!pathname.includes("/columns/")) return reply(200, { cursor: "1" });
    columns.push(pathname.split("/").at(-1) ?? "");
    return reply(200, { cards: moved ? [] : [{ id: "c1" }], hidden: 0, next_start: 0 });
  });
  const s = await show(() => {
    const board = useBoard("", "", true, false);
    const open = useColumn("s1", 20, "", "");
    useColumn("s2", 20, "", "");
    // Read while drawing, as the column does: a field nobody reads does not redraw.
    return { board, open, cards: open.data?.pages[0]?.cards };
  });
  await pass(20);
  expect(columns).toEqual([]);
  await act(async () => void (await s.now().open.refetch()));
  await pass(20);
  expect(s.now().cards).toHaveLength(1);
  moved = true;
  await act(async () => void (await s.now().board.refetch()));
  await pass(20);
  expect(s.now().cards).toEqual([]);
  expect(new Set(columns)).toEqual(new Set(["s1"]));
  await s.leave();
});
