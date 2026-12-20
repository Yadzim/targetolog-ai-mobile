import { useRouter } from "expo-router";
import { useState } from "react";
import { FlatList, Image, Pressable, RefreshControl, StyleSheet, View } from "react-native";
import { useCampaignAds, useCampaigns, type AdStatus, type Campaign, type CampaignAd, type Campaigns, type Period } from "@/api/queries";
import { useI18n } from "@/i18n";
import { formatDay, formatMoney, formatNumber } from "@/lib/format";
import { BusinessHeader } from "@/ui/BusinessHeader";
import { NetworkLogo } from "@/ui/NetworkLogo";
import { Icon } from "@/ui/Icon";
import { Chips, Empty, Failed, Notice, Page, Row, Segments, Skeleton, T, usePage } from "@/ui/kit";
import { useTheme } from "@/ui/theme";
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
        renderItem={({ item }) => <AdRow a={item} />}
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

function AdRow({ a }: { a: Campaign }) {
  const { t, locale } = useI18n();
  const { c } = useTheme();
  const router = useRouter();
  const s = statusOf(t, a);
  const dot = { ok: c.ok, warn: c.warn, danger: c.danger, muted: c.faint }[s.tone];
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${a.name}, ${s.text}`} onPress={() => router.push({ pathname: "/ad/[id]", params: { id: a.id } })} style={({ pressed }) => ({ backgroundColor: pressed ? c.raised : c.card, borderRadius: 22, padding: 14, gap: 12 })}>
      <Row gap={12} style={{ alignItems: "flex-start" }}>
        <Creatives id={a.id} count={a.adCount ?? 0} dot={dot} />
        <View style={{ flex: 1, gap: 2 }}>
          <T weight={600} lines={2}>
            {a.name}
          </T>
          <Row gap={6} style={{ flexWrap: "wrap" }}>
            <T size="sm" weight={600} style={{ color: dot }}>
              {a.sending ? t("Yuborilmoqda…") : s.text}
            </T>
            <T size="sm" tone="muted">
              ·
            </T>
            <NetworkLogo id={a.network.id} size={14} />
            <T size="sm" tone="muted" lines={1}>
              {resultWord(t, a.kind)}
            </T>
          </Row>
        </View>
      </Row>
      {a.metrics ? (
        <Row gap={0} style={{ alignItems: "stretch" }}>
          <Figure label={resultWord(t, a.kind)} value={formatNumber(a.metrics.results, locale)} first />
          <Figure label={t("Bittasining narxi")} value={a.metrics.unitCost ? formatMoney(a.metrics.unitCost, locale) : "—"} />
          <Figure label={t("Sarflangan")} value={formatMoney(a.metrics.spent, locale)} />
        </Row>
      ) : (
        <T size="sm" tone="muted">
          {t("Bu davrda sarf yo'q")}
        </T>
      )}
      <Alert a={a} />
    </Pressable>
  );
}

/** The campaign's pictures and videos, the first on top of the next as a fanned stack. */
function Creatives({ id, count, dot }: { id: string; count: number; dot: string }) {
  const { c } = useTheme();
  const q = useCampaignAds(id);
  const shown = (q.data ?? []).slice(0, 2);
  const many = count > 1 || shown.length > 1;
  const tile = (ad: CampaignAd | undefined, i: number) => (
    <View key={i} style={{ position: "absolute", left: i ? 8 : 0, top: i ? 0 : 8, width: 44, height: 44, borderRadius: 11, overflow: "hidden", backgroundColor: c.raised, borderWidth: 2, borderColor: c.card, alignItems: "center", justifyContent: "center" }}>
      {ad?.thumb ? <Image source={{ uri: ad.thumb }} accessibilityIgnoresInvertColors style={{ width: "100%", height: "100%" }} /> : <Icon name={ad?.format === "video" ? "play" : "image"} size={18} color={c.faint} />}
      {ad?.thumb && ad.format === "video" ? (
        <View style={{ position: "absolute", width: 20, height: 20, borderRadius: 10, backgroundColor: "rgba(0,0,0,0.45)", alignItems: "center", justifyContent: "center" }}>
          <Icon name="play" size={10} color="#FFFFFF" />
        </View>
      ) : null}
    </View>
  );
  return (
    <View style={{ width: 54, height: 54 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {/* The second one is drawn first: it stands behind. */}
      {many ? tile(shown[1], 1) : null}
      {tile(shown[0], 0)}
      <View style={{ position: "absolute", right: -2, bottom: -2, width: 14, height: 14, borderRadius: 7, backgroundColor: dot, borderWidth: 2.5, borderColor: c.card }} />
    </View>
  );
}

/** What wants a look, one line at the foot of the card: a problem first, a note last. */
function Alert({ a }: { a: Campaign }) {
  const { t, locale } = useI18n();
  const { c } = useTheme();
  const say: [tone: "danger" | "warn" | "accent", text: string] | null = a.rejection
    ? ["danger", [t("Reklama rad etildi"), a.rejection.title].filter(Boolean).join(": ")]
    : a.problem
      ? ["danger", a.problem]
      : a.accountStopped
        ? ["danger", t("Reklama hisobi to'xtatilgan")]
        : a.frozenSince
          ? ["warn", t("Ulanish uzilgan: raqamlar eski")]
          : a.quietDays
            ? ["warn", t("{n} kundan beri natija yo'q", { n: a.quietDays })]
            : a.learning
              ? ["accent", t("O'rganyapti: {h} / {all} soat. Hozir o'zgartirmagan ma'qul.", { h: a.learning.hours, all: a.learning.total })]
              : a.endsAt
                ? ["accent", t("Tugaydi: {at}", { at: formatDay(a.endsAt, locale) })]
                : null;
  if (!say) return null;
  const [tone, text] = say;
  const bg = { danger: c.dangerBg, warn: c.warnBg, accent: c.tint }[tone];
  return (
    <Row gap={10} style={{ backgroundColor: bg, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10 }}>
      <Icon name={tone === "accent" ? "clock" : "alert"} size={18} color={c[tone]} />
      <T size="sm" weight={600} tone={tone} lines={2} style={{ flex: 1 }}>
        {text}
      </T>
      <Icon name="right" size={16} color={c[tone]} />
    </Row>
  );
}

/** Three figures side by side, parted by hairlines, as the networks' own managers show them. */
function Figure({ label, value, first }: { label: string; value: string; first?: boolean }) {
  const { c } = useTheme();
  return (
    <View style={{ flex: 1, paddingLeft: first ? 0 : 10, marginLeft: first ? 0 : 10, borderLeftWidth: first ? 0 : StyleSheet.hairlineWidth, borderLeftColor: c.line }}>
      <T size="lg" weight={700} fit>
        {value}
      </T>
      {/* One line in every language and font size: a long word shrinks a little rather than push the card taller. */}
      <T size="xs" tone="muted" fit>
        {label}
      </T>
    </View>
  );
}
