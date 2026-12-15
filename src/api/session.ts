import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

/* The signed-in session: a short-lived access token kept in memory and a refresh token kept in the phone's own
   keychain. Every refresh spends the old refresh token, so the new one is written before anything else is sent. */

const KEY = "tg-refresh";
// The web build is only a preview for development: browsers have no keychain.
const store =
  Platform.OS === "web"
    ? { get: () => AsyncStorage.getItem(KEY), set: (v: string) => AsyncStorage.setItem(KEY, v), del: () => AsyncStorage.removeItem(KEY) }
    : { get: () => SecureStore.getItemAsync(KEY), set: (v: string) => SecureStore.setItemAsync(KEY, v), del: () => SecureStore.deleteItemAsync(KEY) };

let access: string | null = null;
let refresh: string | null = null;
const listeners = new Set<() => void>();
const tell = () => listeners.forEach(l => l());

export const session = {
  get access() {
    return access;
  },
  get refresh() {
    return refresh;
  },
  signedIn: () => refresh !== null,
  subscribe: (l: () => void) => {
    listeners.add(l);
    return () => void listeners.delete(l);
  },
  /** Reads the kept token at start. An unreadable keychain (a restored phone) means signing in again. */
  async load() {
    refresh = await store.get().catch(() => null);
    tell();
  },
  async set(pair: { access_token: string; refresh_token: string }) {
    access = pair.access_token;
    refresh = pair.refresh_token;
    await store.set(pair.refresh_token).catch(() => undefined);
    tell();
  },
  async clear() {
    access = null;
    refresh = null;
    await store.del().catch(() => undefined);
    tell();
  },
};
