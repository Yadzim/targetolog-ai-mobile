import { View } from "react-native";
import type { Billing } from "@/api/queries";
import { useI18n } from "@/i18n";
import { formatDay } from "@/lib/format";
import { Badge, Row, T } from "@/ui/kit";
import { useTheme } from "@/ui/theme";
import { planState } from "./plan";

/** The plan's name, its state and how long it still runs; the profile shows the same face. */
export function PlanFace({ b }: { b: Billing }) {
  const { t, locale } = useI18n();
  const { c } = useTheme();
  const s = planState(b);
  const word = { active: t("Faol"), ending: t("Tugayapti"), expired: t("Tugagan"), none: t("Ochilmagan"), frozen: t("Muzlatilgan") }[s.state];
  const tone = ({ active: "ok", ending: "warn", expired: "danger", none: "muted", frozen: "warn" } as const)[s.state];
  const runs = s.state === "active" || s.state === "ending";
  return (
    <View style={{ gap: 10 }}>
      <Row style={{ justifyContent: "space-between" }}>
        <View style={{ flex: 1 }}>
          <T size="sm" weight={500} tone="muted">
            {t("Tarif")}
          </T>
          <T size="title" weight={700} fit>
            {s.name || t("Tarif yo'q")}
          </T>
        </View>
        <Badge tone={tone} text={word} />
      </Row>
      {runs ? (
        <>
          <View style={{ height: 8, borderRadius: 4, backgroundColor: c.raised, overflow: "hidden" }}>
            <View style={{ width: `${Math.max(2, Math.min(100, s.percent))}%`, height: 8, borderRadius: 4, backgroundColor: s.state === "ending" ? c.warn : c.chart }} />
          </View>
          <Row style={{ justifyContent: "space-between" }}>
            <T size="sm" weight={600}>
              {t("{n} kun qoldi", { n: s.daysLeft })}
            </T>
            <T size="sm" tone="muted">
              {t("{at} gacha", { at: formatDay(s.until, locale) })}
            </T>
          </Row>
        </>
      ) : null}
    </View>
  );
}
