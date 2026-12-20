import { QueryClient, QueryClientProvider, focusManager, useQueryClient } from "@tanstack/react-query";
import { DarkTheme, DefaultTheme, Stack, ThemeProvider as NavigationTheme } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import * as SystemUI from "expo-system-ui";
import { useEffect, useState, useSyncExternalStore } from "react";
import { AppState, Platform, View } from "react-native";
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";
import { BusinessProvider, forgetBusiness } from "@/api/business";
import { ApiError, setScope } from "@/api/client";
import { session } from "@/api/session";
import { I18nProvider, readLocale, useI18n, type Locale } from "@/i18n";
import { Button, Failed, Skeleton, ToastProvider } from "@/ui/kit";
import { ThemeProvider, readTheme, useTheme, type ThemePref } from "@/ui/theme";

void SplashScreen.preventAutoHideAsync();

const queries = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 15_000,
      // The backend said no: asking again changes nothing. A dropped connection or a busy server is tried twice more.
      retry: (n, e) => n < 2 && (!(e instanceof ApiError) || e.status === 0 || e.status >= 500),
    },
  },
});

// A card opened straight from a link or a notification still has the tabs to go back to.
export const unstable_settings = { initialRouteName: "(tabs)" };

export default function Root() {
  const [start, setStart] = useState<{ locale: Locale; theme: ThemePref } | null>(null);
  useEffect(() => {
    void (async () => {
      // Kept out of the store build altogether: the branch is gone once EXPO_PUBLIC_DEMO is not "1".
      if (process.env.EXPO_PUBLIC_DEMO === "1") (require("@/demo") as typeof import("@/demo")).startDemo();
      const [locale, theme] = await Promise.all([readLocale(), readTheme(), session.load()]);
      setStart({ locale, theme });
    })();
  }, []);
  useEffect(() => {
    const sub = AppState.addEventListener("change", s => focusManager.setFocused(s === "active"));
    return () => sub.remove();
  }, []);
  useEffect(() => {
    if (start) void SplashScreen.hideAsync();
  }, [start]);
  if (!start) return null;
  return (
    <SafeAreaProvider>
      <I18nProvider initial={start.locale}>
        <ThemeProvider initial={start.theme}>
          <QueryClientProvider client={queries}>
            <ToastProvider>
              <Screens />
            </ToastProvider>
          </QueryClientProvider>
        </ThemeProvider>
      </I18nProvider>
    </SafeAreaProvider>
  );
}

function Screens() {
  const { c, dark } = useTheme();
  const { t } = useI18n();
  const qc = useQueryClient();
  const signedIn = useSyncExternalStore(session.subscribe, session.signedIn, session.signedIn);
  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(c.page);
  }, [c.page]);
  useEffect(() => {
    if (signedIn) return;
    // Signed out, by the button or by the backend: nothing of this account may greet the next one.
    qc.clear();
    setScope({ business: null, pair: null, member: false });
    void forgetBusiness();
  }, [signedIn, qc]);

  const stack = (
    <Stack
      screenOptions={{
        // iOS floats its glass back button over the page; Android's header is the page's own colour.
        ...(Platform.OS === "ios" ? { headerTransparent: true } : { headerStyle: { backgroundColor: c.page } }),
        headerTintColor: c.ink,
        headerTitleStyle: { fontWeight: "600", fontSize: 17 },
        headerShadowVisible: false,
        headerBackButtonDisplayMode: "minimal",
        contentStyle: { backgroundColor: c.page },
        // A swipe to the right anywhere on a page goes back, as in Telegram, not only from the screen's edge. Android has
        // no such swipe in its native stack: its own back gesture from either edge does it, and the page slides as on iOS.
        gestureEnabled: true,
        fullScreenGestureEnabled: true,
        animation: Platform.OS === "android" ? "slide_from_right" : "default",
      }}
    >
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="ad/[id]" options={{ title: t("Reklama") }} />
        <Stack.Screen name="lead/[id]" options={{ title: t("Lid") }} />
        <Stack.Screen name="card/[id]" options={{ title: t("Lid") }} />
        <Stack.Screen name="business" options={{ title: t("Biznes") }} />
        <Stack.Screen name="billing" options={{ title: t("Tarif va to'lov") }} />
      </Stack.Protected>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="login" options={{ headerShown: false }} />
      </Stack.Protected>
    </Stack>
  );
  return (
    // The phone draws the header and its back button itself: untold, it draws them light on a dark page.
    <NavigationTheme value={dark ? DarkTheme : DefaultTheme}>
      <StatusBar style={dark ? "light" : "dark"} />
      {signedIn ? (
        <BusinessProvider waiting={<Opening />} failed={(error, retry) => <NotOpened error={error} retry={retry} />}>
          {stack}
        </BusinessProvider>
      ) : (
        stack
      )}
    </NavigationTheme>
  );
}

function Opening() {
  const { c } = useTheme();
  const { top } = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: c.page, padding: 16, paddingTop: top + 24 }}>
      <Skeleton rows={5} />
    </View>
  );
}
function NotOpened({ error, retry }: { error: unknown; retry: () => void }) {
  const { c } = useTheme();
  const { t } = useI18n();
  return (
    <View style={{ flex: 1, backgroundColor: c.page, justifyContent: "center", padding: 16 }}>
      <Failed error={error} retry={retry} />
      <Button title={t("Chiqish")} onPress={() => void session.clear()} style={{ alignSelf: "center" }} />
    </View>
  );
}
