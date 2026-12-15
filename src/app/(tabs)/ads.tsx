import { useRouter } from "expo-router";
import { useState } from "react";
import { FlatList, Pressable, RefreshControl, View } from "react-native";
import { useCampaigns, type AdStatus, type Campaign, type Campaigns, type Period } from "@/api/queries";
import { useI18n } from "@/i18n";
import { formatMoney, formatNumber } from "@/lib/format";
import { BusinessHeader } from "@/ui/BusinessHeader";
import { NetworkLogo } from "@/ui/NetworkLogo";
import { SwitchAd } from "@/ui/SwitchAd";
import { Amount, Badge, Chips, Empty, Failed, Notice, Page, Row, Rule, Segments, Skeleton, T, usePage } from "@/ui/kit";
import { R, useTheme } from "@/ui/theme";
import { resultWord, statusOf, usePeriods } from "@/ui/words";

export default function Ads() {
  const { t, locale } = useI18n();
  const { c } = useTheme();
  const page = usePage();
  const [period, setPeriod] = useState<Period>("month");
  const [status, setStatus] = useState<AdStatus>("running");
  const periods = usePeriods();
  const q = useCampaigns(period, status);
  const [pulled, setPulled] = useState(false);
  const d = q.data;
  const pull = () => {
    setPulled(true);
    void q.refetch().finally(() => setPulled(false));
  };
  return (
    <Page>
      <FlatList
        {...page.list}
        data={d?.state === "ready" ? d.campaigns : []}
        keyExtractor={a => a.id}
        renderItem={({ item }) => <AdRow a={item} readOnly={!!d?.access.readOnly} />}
        contentContainerStyle={[page.room, { gap: 12 }]}
        style={{ opacity: q.isPlaceholderData ? 0.5 : 1 }}
        refreshControl={<RefreshControl refreshing={pulled} onRefresh={pull} progressViewOffset={page.wheel} tintColor={c.muted} colors={[c.cta]} progressBackgroundColor={c.card} />}
        ListHeaderComponent={
          <View style={{ gap: 14, paddingBottom: 2 }}>
            <BusinessHeader sub={d?.state === "ready" ? t("Sarflangan: {sum}", { sum: formatMoney(d.summary.spent, locale) }) : t("Reklama")} />
            <Segments items={periods} value={period} onChange={setPeriod} />
            <Chips
              items={[
                { key: "running", label: t("Ishlayapti"), count: d?.counts.running },
                { key: "paused", label: t("To'xtatilgan"), count: d?.counts.paused },
                { key: "all", label: t("Hammasi"), count: d?.counts.all },
              ]}
              value={status}
              onChange={setStatus}
            />
            {d ? <Notes d={d} /> : null}
          </View>
        }
        ListEmptyComponent={
          d ? (
            d.state === "not_connected" ? (
              <Empty icon="ads" title={t("Reklama hisobi ulanmagan")} text={t("Hisobni targetolog.ai saytida ulang, ko'rsatkichlar shu yerda chiqadi.")} />
            ) : d.state === "reading" ? (
              <Empty icon="refresh" title={t("Reklamalar o'qilmoqda")} text={t("Birinchi marta bir necha daqiqa ketishi mumkin.")} />
            ) : d.total === 0 ? (
              <Empty icon="ads" title={t("Reklama hali yo'q")} text={t("Yangi reklama targetolog.ai saytida beriladi.")} />
            ) : (
              <Empty icon="ads" title={t("Bu holatda reklama yo'q")} text={t("Boshqa holatni tanlang.")} />
            )
          ) : q.error ? (
            <Failed error={q.error} retry={() => void q.refetch()} />
          ) : (
            <Skeleton rows={3} height={200} />
          )
        }
      />
    </Page>
  );
}

function Notes({ d }: { d: Campaigns }) {
  const { t } = useI18n();
  return (
    <>
      {d.access.frozen ? <Notice text={t("Obuna muzlatilgan: hozir faqat ko'rish mumkin.")} /> : d.access.readOnly ? <Notice text={t("Obuna tugagan: hozir faqat ko'rish mumkin.")} /> : null}
      {d.disconnected ? <Notice tone="danger" text={t("Reklama tarmog'i bilan aloqa uzilgan. Raqamlar eski: hisobni saytda qayta ulang.")} /> : null}
      {d.stoppedAccounts?.map(a => (
        <Notice key={a.externalId} tone="danger" text={[t("{name}: reklama hisobi to'xtatilgan.", { name: a.name }), a.cause].filter(Boolean).join(" ")} />
      ))}
    </>
  );
}

function AdRow({ a, readOnly }: { a: Campaign; readOnly: boolean }) {
  const { t, locale } = useI18n();
  const { c } = useTheme();
  const router = useRouter();
  const s = statusOf(t, a);
  const locked = readOnly || !!a.sending || !!a.deleting;
  const switchable = !locked && (a.status === "paused" ? a.controls.canResume : a.controls.canPause);
  return (
    <View style={{ backgroundColor: c.card, borderRadius: R.card, overflow: "hidden" }}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${a.name}, ${s.text}`} onPress={() => router.push({ pathname: "/ad/[id]", params: { id: a.id } })} style={({ pressed }) => ({ padding: 16, gap: 12, backgroundColor: pressed ? c.raised : c.card })}>
        {/* The button's room is kept free on the right; it stands beside the press area, not in it. */}
        <View style={{ gap: 6, paddingRight: switchable ? 124 : 0, minHeight: 36 }}>
          <Row gap={8} style={{ alignItems: "flex-start" }}>
            <View style={{ paddingTop: 1 }}>
              <NetworkLogo id={a.network.id} size={18} />
            </View>
            <T size="sm" weight={600} lines={2} style={{ flex: 1 }}>
              {a.name}
            </T>
          </Row>
          <Row gap={8} style={{ flexWrap: "wrap" }}>
            <Badge tone={a.sending ? "warn" : s.tone} text={a.sending ? t("Yuborilmoqda…") : s.text} />
            {a.dailyBudget.minor > 0 ? (
              <T size="xs" tone="muted" lines={1}>
                {t("kuniga {sum}", { sum: formatMoney(a.dailyBudget, locale) })}
              </T>
            ) : null}
          </Row>
        </View>
        <Rule />
        {a.metrics ? (
          <Row gap={12}>
            <Figure label={resultWord(t, a.kind)} value={formatNumber(a.metrics.results, locale)} narrow />
            <Figure label={t("Bittasining narxi")} value={a.metrics.unitCost ? formatMoney(a.metrics.unitCost, locale) : "—"} />
            <Figure label={t("Sarflangan")} value={formatMoney(a.metrics.spent, locale)} />
          </Row>
        ) : (
          <T size="sm" tone="muted">
            {t("Bu davrda sarf yo'q")}
          </T>
        )}
        {a.problem ? (
          <T size="sm" tone="danger" lines={3}>
            {a.problem}
          </T>
        ) : null}
      </Pressable>
      <View style={{ position: "absolute", top: 14, right: 14 }}>
        <SwitchAd a={a} locked={locked} onCard />
      </View>
    </View>
  );
}

/** A count is short and a sum is long: the sums take the room. */
function Figure({ label, value, narrow }: { label: string; value: string; narrow?: boolean }) {
  return (
    <View style={{ flex: narrow ? 0.7 : 1 }}>
      <Amount size="num" text={value} />
      <T size="xs" tone="muted" lines={1}>
        {label}
      </T>
    </View>
  );
}
