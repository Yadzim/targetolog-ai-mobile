import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useBusiness } from "@/api/business";
import { useI18n } from "@/i18n";
import { Icon } from "./Icon";
import { NetworkLogo } from "./NetworkLogo";
import { Option, Row, Sheet, T } from "./kit";
import { useTheme } from "./theme";
import { networkOf } from "./words";

/** The top of every tab: which business the figures below are of, and the way to another one. */
export function BusinessHeader({ sub }: { sub?: string }) {
  const { t } = useI18n();
  const { c } = useTheme();
  const { business, all } = useBusiness();
  const [open, setOpen] = useState(false);
  const many = all.length > 1;
  return (
    <>
      <Pressable accessibilityRole={many ? "button" : "header"} accessibilityLabel={many ? `${business?.name ?? ""}. ${t("Biznesni almashtirish")}` : business?.name} disabled={!many} onPress={() => setOpen(true)} style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 12, minHeight: 52, paddingHorizontal: 4, opacity: pressed ? 0.6 : 1 })}>
        <View style={{ width: 46, height: 46, borderRadius: 16, backgroundColor: c.cta, alignItems: "center", justifyContent: "center" }}>
          <Text maxFontSizeMultiplier={1} style={{ color: c.ctaFg, fontSize: 20, fontWeight: "700" }}>
            {(business?.name ?? "").trim().slice(0, 1).toUpperCase() || "—"}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <Row gap={4}>
            <T size="xl" weight={700} lines={1} style={{ flexShrink: 1 }}>
              {business?.name ?? t("Biznes")}
            </T>
            {many ? (
              <View style={{ flexShrink: 0 }}>
                <Icon name="down" size={20} color={c.muted} />
              </View>
            ) : null}
          </Row>
          {sub ? (
            <T size="sm" tone="muted" lines={1}>
              {sub}
            </T>
          ) : null}
        </View>
      </Pressable>
      <BusinessPicker open={open} onClose={() => setOpen(false)} />
    </>
  );
}

export function BusinessPicker({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useI18n();
  const { business, all, choose } = useBusiness();
  return (
    <Sheet open={open} title={t("Biznesni tanlang")} onClose={onClose}>
      <View style={{ gap: 6 }}>
        {all.map(b => (
          <Option key={b.id} label={b.name} note={[b.category_label, b.city].filter(Boolean).join(" · ")} on={b.id === business?.id} onPress={() => (choose(b.id), onClose())}>
            <Networks ids={b.networks.map(n => n.provider)} />
          </Option>
        ))}
      </View>
    </Sheet>
  );
}

/** Where a business advertises. */
export function Networks({ ids }: { ids: string[] }) {
  const { t } = useI18n();
  const { c } = useTheme();
  const own = [...new Set(ids)];
  if (!own.length)
    return (
      <T size="xs" tone="warn">
        {t("Reklama tarmog'i ulanmagan")}
      </T>
    );
  return (
    <Row gap={6} style={{ flexWrap: "wrap", paddingTop: 6 }}>
      {own.map(id => (
        <Row key={id} gap={6} style={{ backgroundColor: c.raised, borderRadius: 999, paddingLeft: 8, paddingRight: 10, height: 28 }}>
          <NetworkLogo id={id} size={16} />
          <T size="xs" weight={600}>
            {networkOf(id).name}
          </T>
        </Row>
      ))}
    </Row>
  );
}

/** A network's mark on a plain tile, the same size whatever its own drawing. */
export function NetworkMark({ id, size }: { id: string; size: number }) {
  const { c } = useTheme();
  return (
    <View style={{ width: size, height: size, borderRadius: size / 3.2, backgroundColor: c.raised, alignItems: "center", justifyContent: "center" }}>
      <NetworkLogo id={id} size={size * 0.64} />
    </View>
  );
}
