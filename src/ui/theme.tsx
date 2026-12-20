import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { Appearance, Platform, useColorScheme } from "react-native";

/* One look for both phones: what One UI and iOS share. Surfaces part by their fill, never by a border or a shadow.
   In the dark the page is true black, so an OLED screen leaves those pixels off. The blue is the cabinet's own. */
const light = {
  page: "#F2F3F7", card: "#FFFFFF", raised: "#EEF0F4", track: "#E3E5EB", thumb: "#FFFFFF",
  ink: "#101318", muted: "#5C6370", faint: "#686F7D",
  line: "#E4E6EB",
  cta: "#1366E8", ctaFg: "#FFFFFF", accent: "#1259CC", tint: "#E5EEFD", chart: "#1366E8",
  ok: "#047857", okBg: "#E3F6EC", warn: "#855B00", warnBg: "#FCF1D9", danger: "#B91C1C", dangerBg: "#FDE9E9",
  scrim: "rgba(0,0,0,0.35)",
};
export type Colors = typeof light;
const dark: Colors = {
  page: "#000000", card: "#17191E", raised: "#262930", track: "#1F2228", thumb: "#41454F",
  ink: "#F1F3F6", muted: "#A3AAB7", faint: "#8D94A2",
  line: "#2A2D35",
  cta: "#2F74EA", ctaFg: "#FFFFFF", accent: "#7AAEFF", tint: "#182A48", chart: "#4C8DF6",
  ok: "#3DD598", okBg: "#10312A", warn: "#F5C04A", warnBg: "#352B14", danger: "#FF8585", dangerBg: "#3A1C20",
  scrim: "rgba(0,0,0,0.6)",
};

/** Fills behind a white icon in a list, the same in both themes. */
export const TILE = { blue: "#1F6FEB", green: "#16835A", orange: "#B85C00", violet: "#7150D8", grey: "#6B7280", red: "#CF3434" } as const;
/** A person's circle takes one of these by name, so the same lead keeps the same colour everywhere. */
export const PEOPLE = {
  light: [["#DDE9FD", "#1250B5"], ["#DDF3E7", "#05643F"], ["#FBE8D3", "#8A4300"], ["#E9E2FC", "#5636B0"], ["#FBE0E6", "#A3234A"]],
  dark: [["#1A2D4E", "#8DB9FF"], ["#12342A", "#67DBA9"], ["#3D2A14", "#F4B571"], ["#2C2349", "#BCA6FF"], ["#42202B", "#FF9DB4"]],
} as const;

export type ThemePref = "system" | "light" | "dark";
const KEY = "tg-theme";
export const readTheme = async (): Promise<ThemePref> => {
  const v = await AsyncStorage.getItem(KEY).catch(() => null);
  return v === "light" || v === "dark" ? v : "system";
};

const Ctx = createContext<{ c: Colors; dark: boolean; pref: ThemePref; setPref: (p: ThemePref) => void } | null>(null);
export function ThemeProvider({ initial, children }: { initial: ThemePref; children: ReactNode }) {
  const phone = useColorScheme();
  const [pref, set] = useState(initial);
  const setPref = useCallback((p: ThemePref) => {
    set(p);
    AsyncStorage.setItem(KEY, p).catch(() => undefined);
  }, []);
  // What the phone itself draws (iOS's glass tab bar and headers, the keyboard, Android's system dialogs) follows the
  // phone's mode, not this app's. Chosen here, the app's choice is handed to the phone for this app's windows.
  useEffect(() => {
    // The web preview has no phone parts to hand it to.
    if (Platform.OS !== "web") Appearance.setColorScheme(pref === "system" ? "auto" : pref);
  }, [pref]);
  const isDark = pref === "system" ? phone === "dark" : pref === "dark";
  const value = useMemo(() => ({ c: isDark ? dark : light, dark: isDark, pref, setPref }), [isDark, pref, setPref]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export function useTheme() {
  const v = useContext(Ctx);
  if (!v) throw new Error("ThemeProvider is missing");
  return v;
}

/* The type is the phone's own (SF Pro, One UI Sans, Roboto): nothing to load, and it follows the owner's settings. */
export const R = { card: 26, ctl: 16, pill: 999, sheet: 34 };
