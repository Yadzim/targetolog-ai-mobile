import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { RefreshControl, ScrollView, View } from "react-native";
import { useBusiness } from "@/api/business";
import { useNumbers, useSyncNumbers, type Numbers, type Period } from "@/api/queries";
import { useI18n } from "@/i18n";
import { formatDay, formatMoment, formatMoney, formatNumber, type Money } from "@/lib/format";
import { Bars } from "@/ui/Bars";
import { BusinessHeader } from "@/ui/BusinessHeader";
import { Badge, Card, Empty, Failed, Group, Head, Line, Notice, Page, Person, Row, Segments, Skeleton, T, useErrorText, usePage, useToast } from "@/ui/kit";
import { useTheme } from "@/ui/theme";
import { resultWord, usePeriods } from "@/ui/words";

export default function Home() {
  const { t, locale } = useI18n();
  const { c } = useTheme();
  const page = usePage();
  const { business } = useBusiness();
  const [period, setPeriod] = useState<Period>("month");
  const periods = usePeriods();
  const q = useNumbers(period);
  const sync = useSyncNumbers();
  const toast = useToast();
  const say = useErrorText();
  const d = q.data;

  // The figures went cold while the app was closed: read them from the network once per business.
  const asked = useRef<string | null>(null);
  const { mutate } = sync;
  useEffect(() => {
    const id = business?.id ?? "";
    if (!d?.auto_refresh || q.isPlaceholderData || asked.current === id) return;
    asked.current = id;
    mutate({ since: d.since, onOpen: true });
  }, [d, q.isPlaceholderData, business?.id, mutate]);

  const pull = () => {
    if (!d?.ad_account) return void q.refetch();
    sync.mutate({ since: d.since, onOpen: false }, { onError: e => toast(say(e), "danger") });
  };
  const at = d?.synced_at ? t("Yangilangan: {at}", { at: formatMoment(d.synced_at, locale) }) : undefined;
  return (
    <Page>
      <ScrollView {...page.list} contentContainerStyle={[page.room, { gap: 14 }]} refreshControl={<RefreshControl refreshing={sync.isPending || (q.isRefetching && !q.isPlaceholderData && !d)} onRefresh={pull} progressViewOffset={page.wheel} tintColor={c.muted} colors={[c.cta]} progressBackgroundColor={c.card} />}>
        <BusinessHeader sub={sync.isPending ? t("Yangilanmoqda…") : at} />
        <Segments items={periods} value={period} onChange={setPeriod} />
        {d ? <Figures d={d} fading={q.isPlaceholderData} /> : q.error ? <Failed error={q.error} retry={() => void q.refetch()} /> : <Skeleton rows={3} height={150} />}
      </ScrollView>
    </Page>
  );
}

function Figures({ d, fading }: { d: Numbers; fading: boolean }) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const { may } = useBusiness();
  const p = d.dashboard.period;
  const currency = d.dashboard.currency || d.ad_account?.currency || d.page.currency || "USD";
  const exponent = d.dashboard.exponent ?? 2;
  const sum = (minor: number): Money => ({ minor, currency, exponent });
  const money = (minor: number | null | undefined) => (minor === null || minor === undefined ? "—" : formatMoney(sum(minor), locale));

  if (!d.ad_account)
    return (
      <Empty icon="ads" title={t("Reklama hisobi ulanmagan")} text={t("Hisobni targetolog.ai saytida ulang, ko'rsatkichlar shu yerda chiqadi.")} />
    );
  const outcomes = p.outcomes.filter(o => (o.results ?? 0) > 0 || o.spend_minor > 0);
  return (
    <View style={{ gap: 14, opacity: fading ? 0.5 : 1 }}>
      {d.disconnected ? <Notice tone="danger" text={t("Reklama tarmog'i bilan aloqa uzilgan. Raqamlar eski: hisobni saytda qayta ulang.")} /> : null}
      {d.stopped_accounts?.map(a => (
        <Notice key={a.external_id} tone="danger" text={[t("{name}: reklama hisobi to'xtatilgan.", { name: a.name }), a.cause].filter(Boolean).join(" ")} />
      ))}
      <Hero d={d} sum={sum} />
      {outcomes.length ? (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
          {outcomes.map(o => (
            <Card key={o.kind} style={{ flexGrow: 1, flexBasis: "46%", gap: 6 }}>
              <Row style={{ justifyContent: "space-between", minHeight: 24 }}>
                <T size="sm" weight={500} tone="muted" lines={1} style={{ flexShrink: 1 }}>
                  {resultWord(t, o.kind)}
                </T>
                {o.delta_pct ? (
                  // On a narrow phone the word gives way, never the number.
                  <View style={{ flexShrink: 0 }}>
                    <Badge tone={o.is_good ? "ok" : "danger"} text={change(o.delta_pct)} />
                  </View>
                ) : null}
              </Row>
              <T size="title" weight={700} fit>
                {o.results === null || o.results === undefined ? "—" : formatNumber(o.results, locale)}
              </T>
              <View>
                <T size="md" weight={600} fit>
                  {o.cost_minor ? money(o.cost_minor) : "—"}
                </T>
                <T size="xs" tone="muted" lines={1}>
                  {t("bittasining narxi")}
                </T>
              </View>
            </Card>
          ))}
        </View>
      ) : (
        <Empty icon="dash" title={t("Bu davrda natija yo'q")} text={t("Boshqa davrni tanlang yoki reklamani ishga tushiring.")} />
      )}
      {p.campaigns.length ? (
        <>
          <Head title={t("Kampaniyalar")} more={may.ads ? () => router.navigate("/ads") : undefined} />
          <Group>
            {p.campaigns.slice(0, 5).map((r, i, all) => (
              <Line key={`${r.name}${i}`} first={i === 0} last={i === all.length - 1} title={r.name} sub={`${resultWord(t, r.kind ?? "lead")}: ${formatNumber(r.results || r.leads, locale)}${r.result_cost_minor ? ` · ${money(r.result_cost_minor)}` : ""}`} right={money(r.spend_minor)} />
            ))}
          </Group>
        </>
      ) : null}
      {d.dashboard.leads.length ? (
        <>
          <Head title={t("Oxirgi lidlar")} more={() => router.navigate("/leads")} />
          <Group>
            {d.dashboard.leads.slice(0, 5).map((l, i, all) => (
              <Line key={l.pk} first={i === 0} last={i === all.length - 1} left={<Person name={l.name} />} inset={76} title={l.name || t("Ism ko'rsatilmagan")} sub={[formatMoment(l.when, locale), l.campaign || l.city].filter(Boolean).join(" · ")} opens onPress={() => router.push({ pathname: "/lead/[id]", params: { id: l.pk } })} />
            ))}
          </Group>
        </>
      ) : null}
    </View>
  );
}

const change = (pct: number) => `${pct > 0 ? "+" : "−"}${Math.abs(pct)}%`;

const COUNTS = new Set(["count", "results", "result", "leads"]);
/** The page's one big figure with its days under it. Spend and results are two measures on two scales: one at a time,
    never both on one axis. */
function Hero({ d, sum }: { d: Numbers; sum: (minor: number) => Money }) {
  const { t, locale } = useI18n();
  const [shown, setShown] = useState<"spend" | "count">("spend");
  const [at, setAt] = useState<number | null>(null);
  const p = d.dashboard.period;
  const view = p.views?.[0];
  const counts = (view?.series ?? p.series).find(s => COUNTS.has(s.key))?.points.map(x => x.value ?? 0) ?? [];
  const spend = p.day_spend ?? [];
  const kind = view?.kind ?? "lead";
  const word = resultWord(t, kind);
  const both = spend.length > 1 && counts.length > 1;
  const key = both ? shown : "spend";
  const values = key === "spend" ? spend : counts;
  const say = (v: number) => (key === "spend" ? formatMoney(sum(v), locale) : formatNumber(v, locale));
  const total = key === "spend" ? (p.spend_minor ?? 0) : (p.outcomes.find(o => o.kind === kind)?.results ?? counts.reduce((a, b) => a + b, 0));
  // More spending is neither good nor bad by itself: its change wears no colour. The result's own is on its tile.
  const delta = key === "spend" ? p.kpis.find(k => k.key === "spend")?.delta_pct : null;
  const day = (i: number) => {
    const x = new Date(`${d.filters.since}T00:00:00`);
    x.setDate(x.getDate() + i);
    return formatDay(x, locale);
  };
  const held = at !== null && at < values.length ? at : null;
  return (
    <Card style={{ gap: 16 }}>
      <View style={{ gap: 2 }}>
        <Row style={{ justifyContent: "space-between", minHeight: 24 }}>
          <T size="sm" weight={500} tone={held === null ? "muted" : "accent"}>
            {held !== null ? day(held) : key === "spend" ? t("Sarflangan") : word}
          </T>
          {held === null && delta ? <Badge text={change(delta)} /> : null}
        </Row>
        <T size="hero" weight={700} fit>
          {say(held !== null ? (values[held] ?? 0) : total)}
        </T>
      </View>
      {values.length > 1 ? <Bars values={values} label={day} say={say} at={held} onRead={setAt} summary={key === "spend" ? t("Sarflangan, kuniga") : t("{word}, kuniga", { word })} /> : null}
      {both ? (
        <Segments
          items={[
            { key: "spend", label: t("Sarflangan") },
            { key: "count", label: word },
          ]}
          value={key}
          onChange={setShown}
        />
      ) : null}
    </Card>
  );
}
