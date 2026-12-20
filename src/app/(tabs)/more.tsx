import Constants from "expo-constants";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Linking, ScrollView, View } from "react-native";
import { useBusiness } from "@/api/business";
import { saveLanguage, useBilling } from "@/api/queries";
import { session } from "@/api/session";
import { LOCALES, useI18n } from "@/i18n";
import { formatDay, formatPhone } from "@/lib/format";
import { planState } from "@/parts/plan";
import { BusinessPicker, Networks } from "@/ui/BusinessHeader";
import { Button, Card, Group, Line, Option, Page, Person, Row, Sheet, T, Tile, Title, usePage } from "@/ui/kit";
import { useTheme, type ThemePref } from "@/ui/theme";

type Open = "business" | "language" | "theme" | "logout" | "delete" | null;

export default function More() {
  const { t, locale, setLocale } = useI18n();
  const { pref, setPref } = useTheme();
  const page = usePage();
  const { profile, business, all } = useBusiness();
  const router = useRouter();
  // One of the owner's people neither pays for the account nor sees what it costs.
  const billing = useBilling(!profile.member);
  const [open, setOpen] = useState<Open>(null);
  const close = () => setOpen(null);
  const planLine = (b: NonNullable<typeof billing.data>) => {
    const p = planState(b);
    return p.name ? t("{plan} tarifi", { plan: p.name }) : t("Tarif yo'q");
  };
  const planNote = (b: NonNullable<typeof billing.data>) => {
    const p = planState(b);
    if (p.state === "active" || p.state === "ending") return t("{n} kun qoldi · {at} gacha", { n: p.daysLeft, at: formatDay(p.until, locale) });
    return p.state === "frozen" ? t("Muzlatilgan") : p.state === "none" ? t("Ochilmagan") : t("Tugagan");
  };
  const themes: [ThemePref, string][] = [["system", t("Telefondagidek")], ["light", t("Yorug'")], ["dark", t("Qorong'i")]];
  return (
    <Page>
      <ScrollView {...page.list} contentContainerStyle={[page.room, { gap: 12 }]}>
        <Title title={t("Profil")} />
        <Card style={{ padding: 14 }}>
          <Row gap={14}>
            <Person name={profile.name} size={52} />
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
            <Group>
              <Line first last={all.length < 2} left={<Tile icon="building" fill="blue" />} inset={64} title={business.name} sub={[business.category_label, business.city].filter(Boolean).join(" · ") || undefined} opens onPress={() => router.push("/business")}>
                <Networks ids={business.networks.map(n => n.provider)} />
              </Line>
              {all.length > 1 ? <Line last left={<Tile icon="refresh" fill="grey" />} title={t("Biznesni almashtirish")} right={String(all.length)} opens onPress={() => setOpen("business")} /> : null}
            </Group>
          </>
        ) : null}
        {profile.member ? null : (
          <Group>
            <Line first last left={<Tile icon="card" fill="green" />} inset={64} title={billing.data ? planLine(billing.data) : t("Tarif va to'lov")} sub={billing.data ? planNote(billing.data) : undefined} opens onPress={() => router.push("/billing")} />
          </Group>
        )}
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
