import { Tabs } from "expo-router";
import { useEffect, useState, type ComponentProps } from "react";
import { Keyboard, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Icon } from "./Icon";
import { BAR } from "./kit";
import type { TabSpec } from "./tabs";
import { useTheme } from "./theme";

type BarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>["tabBar"]>>[0];

/** Android: One UI's short bar, floating clear of the edges. It is opaque: a live blur is what makes a cheap phone stutter. */
export function AppTabs({ tabs }: { tabs: TabSpec[] }) {
  const { c } = useTheme();
  return (
    <Tabs screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: c.page } }} tabBar={p => <Bar {...p} tabs={tabs} />}>
      {tabs.map(x => (
        <Tabs.Screen key={x.name} name={x.name} options={{ title: x.title, href: x.open ? undefined : null }} />
      ))}
    </Tabs>
  );
}

function Bar({ state, emitter, navigateToTab, tabs }: BarProps & { tabs: TabSpec[] }) {
  const { c } = useTheme();
  const { bottom } = useSafeAreaInsets();
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    const on = Keyboard.addListener("keyboardDidShow", () => setTyping(true));
    const off = Keyboard.addListener("keyboardDidHide", () => setTyping(false));
    return () => {
      on.remove();
      off.remove();
    };
  }, []);
  if (typing) return null;
  const here = state.routes[state.index];
  return (
    <View pointerEvents="box-none" style={{ position: "absolute", left: 24, right: 24, bottom: bottom + 12, alignItems: "center" }}>
      <View accessibilityRole="tablist" style={{ flexDirection: "row", width: "100%", maxWidth: 400, height: BAR, borderRadius: BAR / 2, padding: 5, backgroundColor: c.card, borderWidth: 1, borderColor: c.line, elevation: 4 }}>
        {tabs
          .filter(x => x.open)
          .map(x => {
            const route = state.routes.find(r => r.name === x.name);
            const on = here?.name === x.name;
            const colour = on ? c.accent : c.muted;
            const go = () => {
              if (!route) return;
              const e = emitter.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
              if (!on && !e.defaultPrevented) navigateToTab(route.key);
            };
            return (
              <Pressable key={x.name} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={x.title} onPress={go} style={{ flex: 1, borderRadius: BAR / 2, alignItems: "center", justifyContent: "center", gap: 2, backgroundColor: on ? c.tint : "transparent" }}>
                <Icon name={x.icon} size={22} color={colour} />
                <Text numberOfLines={1} maxFontSizeMultiplier={1.1} style={{ color: colour, fontSize: 11, lineHeight: 14, fontWeight: "600" }}>
                  {x.title}
                </Text>
              </Pressable>
            );
          })}
      </View>
    </View>
  );
}
