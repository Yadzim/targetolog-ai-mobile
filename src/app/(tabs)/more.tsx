import Constants from "expo-constants";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Linking, Pressable, ScrollView, View } from "react-native";
import { useBusiness } from "@/api/business";
import { saveLanguage, useBilling } from "@/api/queries";
import { session } from "@/api/session";
import { LOCALES, useI18n } from "@/i18n";
import { formatPhone } from "@/lib/format";
import { PlanFace } from "@/parts/PlanFace";
import { Icon } from "@/ui/Icon";
import { BusinessPicker, Networks } from "@/ui/BusinessHeader";
import { Button, Card, Group, Head, Line, Option, Page, Person, Row, Rule, Sheet, Skeleton, T, Tile, Title, usePage } from "@/ui/kit";
import { R, useTheme, type ThemePref } from "@/ui/theme";

type Open = "business" | "language" | "theme" | "logout" | "delete" | null;

export default function More() {
  const { t, locale, setLocale } = useI18n();
  const { c, pref, setPref } = useTheme();
  const page = usePage();
  const { profile, business, all } = useBusiness();
  const router = useRouter();
  // One of the owner's people neither pays for the account nor sees what it costs.
  const billing = useBilling(!profile.member);
  const [open, setOpen] = useState<Open>(null);
  const close = () => setOpen(null);
  const themes: [ThemePref, string][] = [["system", t("Telefondagidek")], ["light", t("Yorug'")], ["dark", t("Qorong'i")]];
  return (
    <Page>
      <ScrollView {...page.list} contentContainerStyle={[page.room, { gap: 16 }]}>
        <Title title={t("Profil")} />
        <Card>
          <Row gap={16}>
            <Person name={profile.name} size={60} />
            <View style={{ flex: 1, gap: 2 }}>
              <T size="lg" weight={700} lines={1}>
                {profile.name || t("Menejer")}
              </T>
              {profile.email ? (
                <T size="sm" tone="muted" lines={1}>
                  {profile.email}
                </T>
              ) : null}
              {profile.phone ? (
                <T size="sm" tone="muted">
                  {formatPhone(profile.phone)}
                </T>
              ) : null}
            </View>
          </Row>
        </Card>
        {business ? (
          <>
            <Head title={t("Biznes")} />
            <Group>
              <Line first last={all.length < 2} left={<Tile icon="building" fill="blue" />} inset={64} title={business.name} sub={[business.category_label, business.city].filter(Boolean).join(" · ") || undefined} opens onPress={() => router.push("/business")}>
                <Networks ids={business.networks.map(n => n.provider)} />
              </Line>
              {all.length > 1 ? <Line last left={<Tile icon="refresh" fill="grey" />} title={t("Biznesni almashtirish")} right={String(all.length)} opens onPress={() => setOpen("business")} /> : null}
            </Group>
          </>
        ) : null}
        {profile.member ? null : billing.data ? (
          <>
            <Head title={t("Tarif va to'lov")} />
            <Pressable accessibilityRole="button" accessibilityLabel={t("Tarif va to'lov")} onPress={() => router.push("/billing")} style={({ pressed }) => ({ backgroundColor: pressed ? c.raised : c.card, borderRadius: R.card, padding: 18, gap: 14 })}>
              <PlanFace b={billing.data} />
              <Rule />
              <Row style={{ justifyContent: "space-between" }}>
                <T weight={600} tone="accent">
                  {t("Tariflar va to'lovlar tarixi")}
                </T>
                <Icon name="right" size={16} color={c.accent} />
              </Row>
            </Pressable>
          </>
        ) : billing.error ? (
          <Group>
            <Line first last left={<Tile icon="card" fill="green" />} title={t("Tarif va to'lov")} opens onPress={() => router.push("/billing")} />
          </Group>
        ) : (
          <Skeleton rows={1} height={150} />
        )}
        <Head title={t("Sozlamalar")} />
        <Group>
          <Line first inset={64} left={<Tile icon="globe" fill="green" />} title={t("Til")} right={LOCALES.find(([k]) => k === locale)?.[1]} opens onPress={() => setOpen("language")} />
          <Line last left={<Tile icon="sun" fill="orange" />} title={t("Ko'rinish")} right={themes.find(([k]) => k === pref)?.[1]} opens onPress={() => setOpen("theme")} />
        </Group>
        <Group>
          <Line first inset={64} left={<Tile icon="help" fill="violet" />} title={t("Yordam (Telegram)")} opens onPress={() => void Linking.openURL("https://t.me/targetolog_ai_konsultant").catch(() => undefined)} />
          <Line inset={64} left={<Tile icon="shield" fill="grey" />} title={t("Maxfiylik siyosati")} opens onPress={() => void Linking.openURL("https://targetolog.ai/privacy/").catch(() => undefined)} />
          <Line last left={<Tile icon="trash" fill="red" />} title={t("Hisob va ma'lumotlarni o'chirish")} opens onPress={() => setOpen("delete")} />
        </Group>
        <Group>
          <Line first last left={<Tile icon="logout" fill="grey" />} title={t("Chiqish")} tone="danger" onPress={() => setOpen("logout")} />
        </Group>
        <T size="xs" tone="faint" style={{ textAlign: "center" }}>
          {t("{v} versiya", { v: Constants.expoConfig?.version ?? "" })}
        </T>
      </ScrollView>

      <BusinessPicker open={open === "business"} onClose={close} />
      <Sheet open={open === "language"} title={t("Til")} onClose={close}>
        {LOCALES.map(([k, label]) => (
          <Option
            key={k}
            label={label}
            on={k === locale}
            onPress={() => {
              setLocale(k);
              close();
              // So the messages the server writes follow; the app itself does not wait for it.
              void saveLanguage(k).catch(() => undefined);
            }}
          />
        ))}
      </Sheet>
      <Sheet open={open === "theme"} title={t("Ko'rinish")} onClose={close}>
        {themes.map(([k, label]) => (
          <Option key={k} label={label} on={k === pref} onPress={() => (setPref(k), close())} />
        ))}
      </Sheet>
      <Sheet open={open === "delete"} title={t("Hisob va ma'lumotlarni o'chirish")} onClose={close}>
        <T tone="muted">{t("So'rov targetolog.ai saytida qoldiriladi: sahifa brauzerda ochiladi.")}</T>
        <Button look="danger" title={t("Sahifani ochish")} onPress={() => (close(), void Linking.openURL("https://targetolog.ai/data-deletion/").catch(() => undefined))} />
      </Sheet>
      <Sheet open={open === "logout"} title={t("Hisobdan chiqasizmi?")} onClose={close}>
        <T tone="muted">{t("Qayta kirish uchun email va parol kerak bo'ladi.")}</T>
        <Button look="danger" title={t("Chiqish")} onPress={() => (close(), void session.clear())} />
      </Sheet>
    </Page>
  );
}
