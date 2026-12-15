import { NativeTabs } from "expo-router/native-tabs";
import type { TabSpec } from "./tabs";
import { useTheme } from "./theme";

const SF = { index: "house.fill", ads: "megaphone.fill", leads: "chart.bar.fill", more: "person.crop.circle.fill" } as const;

/** iOS draws its own bar: the glass, its blur and its shrinking on scroll cost this app nothing. */
export function AppTabs({ tabs }: { tabs: TabSpec[] }) {
  const { c } = useTheme();
  return (
    <NativeTabs tintColor={c.accent} minimizeBehavior="onScrollDown">
      {tabs.map(x => (
        <NativeTabs.Trigger key={x.name} name={x.name} hidden={!x.open} contentStyle={{ backgroundColor: c.page }}>
          <NativeTabs.Trigger.Icon sf={SF[x.name]} />
          <NativeTabs.Trigger.Label>{x.title}</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
      ))}
    </NativeTabs>
  );
}
