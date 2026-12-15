import { useState, type ReactNode } from "react";
import { RefreshControl, ScrollView, View } from "react-native";
import type { Period, Stats, useStats } from "@/api/queries";
import { useI18n } from "@/i18n";
import { formatDay, formatNumber, minorMoney } from "@/lib/format";
import { Bars } from "@/ui/Bars";
import { Amount, Badge, Card, Empty, Failed, Group, Head, Line, Person, Row, Rule, Segments, Skeleton, T, usePage } from "@/ui/kit";
import { useTheme } from "@/ui/theme";
import { changeWord, duration, shortMoney, usePeriods } from "@/ui/words";

/* What the CRM did with the leads of a period: the website's statistics, the figures that are read on the go. Every
   number is the backend's own; where it has none the reason stands there, never a nought. */


export function StatsView({ top, q, period, setPeriod }: { top: ReactNode; q: ReturnType<typeof useStats>; period: Period; setPeriod: (p: Period) => void }) {
  const { t } = useI18n();
  const { c } = useTheme();
  const page = usePage();
  const periods = usePeriods();
  const [pulled, setPulled] = useState(false);
  const s = q.data;
  const pull = () => {
    setPulled(true);
    void q.refetch().finally(() => setPulled(false));
  };
  return (
    <ScrollView {...page.list} contentContainerStyle={[page.room, { gap: 14 }]} refreshControl={<RefreshControl refreshing={pulled} onRefresh={pull} progressViewOffset={page.wheel} tintColor={c.muted} colors={[c.cta]} progressBackgroundColor={c.card} />}>
      {top}
      {s && s.state !== "on" ? (
        <Empty icon="chart" title={t("CRM ishlamayapti")} text={t("Statistika CRM yoqilgandan keyin yig'iladi. CRM targetolog.ai saytida yoqiladi.")} />
      ) : (
        <>
          <Segments items={periods} value={period} onChange={setPeriod} />
          {s ? <Body s={s} fading={q.isPlaceholderData} /> : q.error ? <Failed error={q.error} retry={() => void q.refetch()} /> : <Skeleton rows={3} height={170} />}
        </>
      )}
    </ScrollView>
  );
}

function Body({ s, fading }: { s: Stats; fading: boolean }) {
  const { t, locale } = useI18n();
  const n = (v: number) => formatNumber(v, locale);
  const sum = (minor: number) => shortMoney(t, minorMoney(minor, s.currency), locale);
  const managers = s.managers.filter(m => m.leads || m.won);
  const ads = [...s.ads].sort((a, b) => b.leads - a.leads).slice(0, 8);
  return (
    <View style={{ gap: 14, opacity: fading ? 0.5 : 1 }}>
      <Result s={s} />
      <Head title={t("Reklamadan sotuvgacha")} />
      <Path s={s} />
      <Head title={t("Sotuv qanday ketyapti")} />
      <Tiles s={s} />
      {s.daily.days.length > 1 ? <Daily s={s} /> : null}
      {s.funnel.length ? (
        <>
          <Head title={t("Lidlar qaysi bosqichgacha yetdi")} />
          <Card style={{ gap: 16 }}>
            {s.funnel.map(f => (
              <Share key={f.stage.id} name={f.stage.name} count={n(f.count)} pct={f.pct} colour={f.stage.color} />
            ))}
          </Card>
        </>
      ) : null}
      {ads.length ? (
        <>
          <Head title={t("Qaysi reklama sotdi")} />
          <Group>
            {ads.map((a, i) => (
              <Line key={a.id || a.name} first={i === 0} last={i === ads.length - 1} title={a.name || a.campaign_name || "—"} sub={t("{leads} lid, {won} sotuv", { leads: n(a.leads), won: n(a.won) })} right={sum(a.revenue_minor)} />
            ))}
          </Group>
        </>
      ) : null}
      {managers.length ? (
        <>
          <Head title={t("Menejerlar")} />
          <Group>
            {managers.map((m, i) => (
              <Line key={m.user.id} first={i === 0} last={i === managers.length - 1} left={<Person name={m.user.full_name || m.user.email} />} inset={76} title={m.user.full_name || m.user.email} sub={t("{leads} liddan {won} tasi sotildi", { leads: n(m.leads), won: n(m.won) })} right={sum(m.revenue_minor)} />
            ))}
          </Group>
        </>
      ) : null}
      {s.reasons.length ? (
        <>
          <Head title={t("Nega sotilmadi")} />
          <Card style={{ gap: 16 }}>
            {s.reasons.slice(0, 6).map(r => (
              <Share key={r.name} name={r.name} count={n(r.count)} pct={r.pct} />
            ))}
          </Card>
        </>
      ) : null}
    </View>
  );
}

const cell = (s: Stats, key: string) => (s.sales?.state === "on" ? s.sales.totals[key]?.value : null) ?? null;

/** The period in one look: what came in, and the sentence that says what the advertising was worth. */
function Result({ s }: { s: Stats }) {
  const { t, locale } = useI18n();
  const money = (minor: number) => shortMoney(t, minorMoney(minor, s.sales?.currency ?? s.currency), locale);
  const spend = cell(s, "spend");
  const roas = cell(s, "roas");
  // «so'm» reads as a word; any other currency stays its code.
  const unit = (s.sales?.currency ?? s.currency) === "UZS" ? t("so'm") : (s.sales?.currency ?? s.currency);
  return (
    <Card style={{ gap: 12 }}>
      <Row style={{ justifyContent: "space-between", minHeight: 24 }}>
        <T size="sm" weight={500} tone="muted">
          {t("Sotuvdan tushgan pul")}
        </T>
        <Change pct={s.totals.revenue_delta_pct} />
      </Row>
      <Amount size="hero" text={shortMoney(t, minorMoney(s.totals.revenue_minor, s.currency), locale)} />
      {spend !== null ? (
        <>
          <Rule />
          <T>
            {t("Reklamaga {spend} sarflandi.", { spend: money(spend) })}{" "}
            {roas !== null ? (
              <T weight={700} tone={roas >= 1 ? "ok" : "danger"}>
                {t("Har 1 {unit} reklama {n} {unit} sotuv olib keldi.", { unit, n: formatNumber(roas, locale, roas < 10 ? 1 : 0) })}
              </T>
            ) : null}
          </T>
        </>
      ) : null}
      {s.totals.revenue_delta_pct ? (
        <T size="xs" tone="muted">
          {t("Foiz: oldingi shuncha kunga nisbatan.")}
        </T>
      ) : null}
    </Card>
  );
}

/** Each step a lead goes through, with how many made it there. */
function Path({ s }: { s: Stats }) {
  const { t, locale } = useI18n();
  const { c } = useTheme();
  const T_ = s.totals;
  const n = (v: number) => formatNumber(v, locale);
  const share = (part: number, of: number) => (of ? Math.round((part / of) * 100) : 0);
  const steps = [
    { value: n(T_.leads), label: t("lid keldi"), note: T_.leads_delta_pct ? t("oldingiga nisbatan {pct}", { pct: changeWord(T_.leads_delta_pct) }) : "" },
    { value: n(T_.qualified), label: t("sifatli lid"), note: t("har 100 liddan {n} tasi", { n: share(T_.qualified, T_.leads) }) },
    { value: n(T_.won), label: t("sotildi"), note: t("har 100 liddan {n} tasi", { n: share(T_.won, T_.leads) }) },
    { value: n(T_.lost), label: t("rad etildi"), note: T_.open ? t("{n} tasi hali ishlanmoqda", { n: n(T_.open) }) : "" },
  ];
  return (
    <Card style={{ gap: 0, paddingVertical: 8 }}>
      {steps.map((x, i) => (
        <Row key={x.label} gap={14} style={{ paddingVertical: 10, alignItems: "flex-start" }}>
          <View style={{ alignItems: "center", width: 12, alignSelf: "stretch" }}>
            <View style={{ width: 12, height: 12, borderRadius: 6, marginTop: 8, backgroundColor: i === 2 ? c.ok : i === 3 ? c.faint : c.chart }} />
            {i < steps.length - 1 ? <View style={{ flex: 1, width: 2, marginBottom: -22, marginTop: 4, backgroundColor: c.line }} /> : null}
          </View>
          <View style={{ flex: 1 }}>
            <Row gap={8} style={{ alignItems: "baseline" }}>
              <T size="xl" weight={700}>
                {x.value}
              </T>
              <T weight={500}>{x.label}</T>
            </Row>
            {x.note ? (
              <T size="sm" tone="muted">
                {x.note}
              </T>
            ) : null}
          </View>
        </Row>
      ))}
    </Card>
  );
}

function Change({ pct }: { pct: number | null }) {
  return pct ? <Badge tone={pct > 0 ? "ok" : "danger"} text={changeWord(pct)} /> : null;
}

/** The figures a seller watches, each with the sentence that says what it is. */
function Tiles({ s }: { s: Stats }) {
  const { t, locale } = useI18n();
  const T_ = s.totals;
  const sales = s.sales?.state === "on" ? s.sales : null;
  const money = (minor: number | null, cur = s.currency) => (minor === null ? "–" : shortMoney(t, minorMoney(minor, cur), locale));
  const was = (key: string) => {
    const now = cell(s, key);
    const before = sales?.earlier?.[key]?.value;
    return now !== null && before ? Math.round(((now - before) / Math.abs(before)) * 100) : 0;
  };
  const tiles = [
    ...(sales ? [{ key: "cac", label: t("Bitta mijoz narxi"), value: money(cell(s, "cac"), sales.currency), note: t("Bitta sotuvga reklamada ketgan pul"), pct: was("cac"), lowerBetter: true }] : []),
    { key: "avg", label: t("O'rtacha chek"), value: money(T_.avg_deal_minor), note: t("Bitta sotuv o'rtacha"), pct: sales ? was("avg_deal") : 0, lowerBetter: false },
    { key: "time", label: t("Sotuv muddati"), value: cell(s, "deal_time") === null ? "–" : duration(t, cell(s, "deal_time") ?? 0), note: t("Lid kelgandan sotilguncha"), pct: sales ? was("deal_time") : 0, lowerBetter: true },
    { key: "first", label: t("Birinchi javob"), value: T_.first_response_min === null ? "–" : duration(t, T_.first_response_min), note: t("Lid kelgandan menejer olguncha"), pct: 0, lowerBetter: true },
    ...(!sales ? [{ key: "open", label: t("Doskada ochiq"), value: formatNumber(T_.open, locale), note: T_.late ? t("Muddati o'tgan: {n}", { n: T_.late }) : t("Hali yopilmagan lidlar"), pct: 0, lowerBetter: false }] : []),
  ];
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
      {tiles.map(x => (
        <Card key={x.key} style={{ flexGrow: 1, flexBasis: "46%", gap: 4, padding: 16 }}>
          <T size="xs" weight={600} tone="muted" lines={1}>
            {x.label}
          </T>
          <Amount size="num" text={x.value} />
          <T size="xs" tone="muted" lines={2}>
            {x.note}
          </T>
          {/* A cost or a wait that falls is good news; an average deal that grows is. */}
          {x.pct ? <Badge tone={x.pct > 0 !== x.lowerBetter ? "ok" : "danger"} text={changeWord(x.pct)} /> : null}
        </Card>
      ))}
    </View>
  );
}

/** Leads and sales are two sizes of number: one at a time, as on the dashboard. */
function Daily({ s }: { s: Stats }) {
  const { t, locale } = useI18n();
  const [shown, setShown] = useState<"leads" | "won">("leads");
  const [at, setAt] = useState<number | null>(null);
  const values = s.daily[shown];
  const word = shown === "leads" ? t("Lidlar") : t("Sotildi");
  const held = at !== null && at < values.length ? at : null;
  const day = (i: number) => formatDay(s.daily.days[i] ?? "", locale);
  const total = values.reduce((a, b) => a + b, 0);
  return (
    <Card style={{ gap: 16 }}>
      <View>
        <T size="sm" weight={500} tone={held === null ? "muted" : "accent"}>
          {held === null ? t("{word}, kuniga", { word }) : day(held)}
        </T>
        <Amount size="title" text={formatNumber(held === null ? total : (values[held] ?? 0), locale)} />
      </View>
      <Bars values={values} label={day} say={v => formatNumber(v, locale)} at={held} onRead={setAt} summary={t("{word}, kuniga", { word })} />
      <Segments items={[{ key: "leads", label: t("Lidlar") }, { key: "won", label: t("Sotildi") }]} value={shown} onChange={setShown} />
    </Card>
  );
}

function Share({ name, count, pct, colour }: { name: string; count: string; pct: number; colour?: string | null }) {
  const { c } = useTheme();
  return (
    <View style={{ gap: 7 }}>
      <Row style={{ justifyContent: "space-between" }}>
        <T size="sm" weight={500} lines={1} style={{ flex: 1 }}>
          {name}
        </T>
        <T size="sm" weight={700}>
          {count}
        </T>
        <T size="sm" tone="muted" style={{ minWidth: 44, textAlign: "right" }}>
          {Math.round(pct)}%
        </T>
      </Row>
      <View style={{ height: 8, borderRadius: 4, backgroundColor: c.raised, overflow: "hidden" }}>
        <View style={{ width: `${Math.max(0, Math.min(100, pct))}%`, height: 8, borderRadius: 4, backgroundColor: colour || c.chart }} />
      </View>
    </View>
  );
}
