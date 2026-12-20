import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Image, Linking, RefreshControl, ScrollView, View } from "react-native";
import { useCampaign, type CampaignDetail } from "@/api/queries";
import { useI18n } from "@/i18n";
import { formatDay, formatMoment, formatMoney, formatNumber } from "@/lib/format";
import { Badge, Button, Card, Chips, Fact, Failed, Group, Head, Line, Notice, Row, Skeleton, T, usePage } from "@/ui/kit";
import { NetworkLogo } from "@/ui/NetworkLogo";
import { SwitchAd } from "@/ui/SwitchAd";
import { R, useTheme } from "@/ui/theme";
import { resultWord, statusOf } from "@/ui/words";

export default function Ad() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { c } = useTheme();
  const page = usePage("inner");
  const q = useCampaign(id);
  const [pulled, setPulled] = useState(false);
  const pull = () => {
    setPulled(true);
    void q.refetch().finally(() => setPulled(false));
  };
  return (
    <ScrollView {...page.list} contentContainerStyle={[page.room, { gap: 14 }]} refreshControl={<RefreshControl refreshing={pulled} onRefresh={pull} tintColor={c.muted} colors={[c.cta]} progressBackgroundColor={c.card} />}>
      {q.data ? <Body a={q.data} /> : q.error ? <Failed error={q.error} retry={() => void q.refetch()} /> : <Skeleton rows={4} height={120} />}
    </ScrollView>
  );
}

function Body({ a }: { a: CampaignDetail }) {
  const { t, locale } = useI18n();
  const { c } = useTheme();
  const s = statusOf(t, a);
  return (
    <>
      <View style={{ gap: 8, paddingHorizontal: 8, paddingBottom: 4 }}>
        <T size="xl" weight={700} heading>
          {a.name}
        </T>
        <Row style={{ flexWrap: "wrap" }}>
          <Badge tone={s.tone} text={s.text} />
          <Row gap={6}>
            <NetworkLogo id={a.network.id} size={16} />
            <T size="sm" tone="muted">
              {a.network.name}
            </T>
          </Row>
        </Row>
      </View>
      {a.access.readOnly ? <Notice text={t("Obuna tugagan: hozir faqat ko'rish mumkin.")} /> : null}
      {a.problem ? <Notice tone="danger" text={[a.problem.text, a.problem.fix].filter(Boolean).join(" ")} /> : a.rejection ? <Notice tone="danger" text={[a.rejection.title, a.rejection.cause].filter(Boolean).join(". ")} /> : null}
      {a.stoppedAccount ? <Notice tone="danger" text={[t("{name}: reklama hisobi to'xtatilgan.", { name: a.stoppedAccount.name }), a.stoppedAccount.cause].filter(Boolean).join(" ")} /> : null}
      {a.learning ? <Notice tone="accent" text={t("{net} reklamani o'rganyapti: {h} / {all} soat. Shu paytda o'zgartirmagan ma'qul.", { net: a.network.name, h: a.learning.hours, all: a.learning.total })} /> : null}
      <Row gap={10}>
        <View style={{ flex: 1 }}>
          <SwitchAd a={a} locked={a.access.readOnly} />
        </View>
        <View style={{ flex: 1 }}>
          {/* Budget, audience and words are changed on the website, where the whole form is. */}
          <Button title={t("Tahrirlash")} icon="pencil" label={t("Saytda tahrirlash")} onPress={() => void Linking.openURL(`https://targetolog.ai/app/campaigns/${encodeURIComponent(a.id)}/edit/`).catch(() => undefined)} style={{ backgroundColor: c.card }} />
        </View>
      </Row>
      {a.stats ? (
        <Card>
          <Row gap={12} style={{ flexWrap: "wrap" }}>
            <Stat label={resultWord(t, a.kind)} value={formatNumber(a.stats.results, locale)} />
            <Stat label={t("Bittasining narxi")} value={a.stats.results ? formatMoney(a.stats.unitCost, locale) : "—"} />
            <Stat label={t("Sarflangan")} value={formatMoney(a.stats.spent, locale)} />
            <Stat label={t("Ko'rsatildi")} value={formatNumber(a.stats.impressions, locale)} />
          </Row>
        </Card>
      ) : (
        <Card>
          <T tone="muted">{t("Raqamlar hali yo'q: ular ishga tushgandan keyingi kuni chiqadi.")}</T>
        </Card>
      )}
      <Panel a={a} />
      {a.ads.length ? (
        <>
          <Head title={t("E'lonlar")} />
          <Group>
            {a.ads.map((ad, i) => {
              const st = statusOf(t, ad);
              return (
                <Line
                  key={ad.id}
                  first={i === 0}
                  last={i === a.ads.length - 1}
                  left={ad.thumb ? <Image source={{ uri: ad.thumb }} accessibilityIgnoresInvertColors style={{ width: 56, height: 56, borderRadius: R.ctl, backgroundColor: c.raised }} /> : undefined}
                  inset={ad.thumb ? 88 : 18}
                  title={ad.name || ad.headline || ad.text}
                  sub={`${resultWord(t, a.kind)}: ${formatNumber(ad.results, locale)}${ad.spent ? ` · ${formatMoney(ad.spent, locale)}` : ""}`}
                >
                  <View style={{ paddingTop: 4 }}>
                    <Badge tone={st.tone} text={st.text} />
                  </View>
                </Line>
              );
            })}
          </Group>
        </>
      ) : null}
      <Head title={t("Sozlamalar")} />
      <Card>
        <Fact label={t("Kunlik byudjet")} value={a.dailyBudget.minor > 0 ? formatMoney(a.dailyBudget, locale) : "—"} />
        {a.audience ? <Fact label={t("Auditoriya")} value={a.audience} /> : null}
        {a.settings.place ? <Fact label={t("Joy")} value={a.settings.place} /> : null}
        {a.settings.startsAt ? <Fact label={t("Boshlangan")} value={formatDay(a.settings.startsAt, locale)} /> : null}
        {a.endsAt ? <Fact label={t("Tugaydi")} value={formatDay(a.endsAt, locale)} /> : null}
      </Card>
      {a.history.length ? (
        <>
          <Head title={t("O'zgarishlar")} />
          <Card>
            {a.history.slice(0, 8).map(h => (
              <View key={h.id} style={{ gap: 2 }}>
                <T size="sm">{h.text}</T>
                <T size="xs" tone="muted">
                  {formatMoment(h.at, locale)}
                </T>
              </View>
            ))}
          </Card>
        </>
      ) : null}
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flexBasis: "45%", flexGrow: 1 }}>
      <T size="xs" tone="muted">
        {label}
      </T>
      <T size="xl" weight={700} fit>
        {value}
      </T>
    </View>
  );
}

/** The figures the owner chose on the site, in the words and periods the backend sends. */
function Panel({ a }: { a: CampaignDetail }) {
  const { t } = useI18n();
  const periods = a.panel.periods.filter(p => !p.empty && p.cards.length);
  const [key, setKey] = useState("");
  const p = periods.find(x => x.key === key) ?? periods[0];
  if (!p) return null;
  return (
    <>
    <Head title={t("Ko'rsatkichlar")} />
    <Card>
      {periods.length > 1 ? <Chips items={periods.map(x => ({ key: x.key, label: x.label }))} value={p.key} onChange={setKey} inset /> : null}
      <Row gap={12} style={{ flexWrap: "wrap" }}>
        {p.cards.map(x => (
          <Stat key={x.key} label={x.label} value={x.display} />
        ))}
      </Row>
    </Card>
    </>
  );
}
