import AsyncStorage from "@react-native-async-storage/async-storage";
import { getLocales } from "expo-localization";
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { en } from "./en";
import { ru } from "./ru";

/* Uzbek is the source: the sentence itself is the key. A sentence missing from ru.ts does not compile, and en.ts must
   hold exactly the same ones, so a screen can never show an untranslated line. */
export type Msg = keyof typeof ru;
export type Locale = "uz" | "ru" | "en";
export const LOCALES: [Locale, string][] = [["uz", "O'zbekcha"], ["ru", "Русский"], ["en", "English"]];
export type T = (msg: Msg, vars?: Record<string, string | number>) => string;

export function translate(locale: Locale, msg: Msg, vars?: Record<string, string | number>): string {
  const text: string = locale === "ru" ? ru[msg] : locale === "en" ? en[msg] : msg;
  return vars ? text.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? "")) : text;
}

const KEY = "tg-locale";
const isLocale = (v: unknown): v is Locale => v === "uz" || v === "ru" || v === "en";
/** The language chosen here, else the phone's, else Uzbek. */
export async function readLocale(): Promise<Locale> {
  const kept = await AsyncStorage.getItem(KEY).catch(() => null);
  if (isLocale(kept)) return kept;
  const phone = getLocales()[0]?.languageCode;
  return isLocale(phone) ? phone : "uz";
}

const Ctx = createContext<{ locale: Locale; t: T; setLocale: (l: Locale) => void } | null>(null);
export function I18nProvider({ initial, children }: { initial: Locale; children: ReactNode }) {
  const [locale, set] = useState(initial);
  const setLocale = useCallback((l: Locale) => {
    set(l);
    AsyncStorage.setItem(KEY, l).catch(() => undefined);
  }, []);
  const value = useMemo(() => ({ locale, setLocale, t: ((m, v) => translate(locale, m, v)) as T }), [locale, setLocale]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export function useI18n() {
  const v = useContext(Ctx);
  if (!v) throw new Error("I18nProvider is missing");
  return v;
}
