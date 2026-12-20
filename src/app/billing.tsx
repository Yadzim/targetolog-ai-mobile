import { useState } from "react";
import { Linking, RefreshControl, ScrollView, View } from "react-native";
import { useBilling, type Billing } from "@/api/queries";
import { useI18n } from "@/i18n";
import { formatDay, formatMoney, formatNumber } from "@/lib/format";
import { PlanFace } from "@/parts/PlanFace";
import { planState, shown, sold } from "@/parts/plan";
import { Icon } from "@/ui/Icon";
import { Amount, Badge, Button, Card, Failed, Group, Head, Line, Notice, Row, Rule, Skeleton, T, Tile, useErrorText, usePage, useToast } from "@/ui/kit";
import { useTheme } from "@/ui/theme";

const SITE = "https://targetolog.ai/app/billing/";

/** The plan, the card it renews from, the prices and the receipts. Paying itself is done on the website. */
export default function BillingScreen() {
  const { c } = useTheme();
  const page = usePage("inner");
  const q = useBilling();
  const [pulled, setPulled] = useState(false);
  const pull = () => {
    setPulled(true);
    void q.refetch().finally(() => setPulled(false));
  };
  return (
    <ScrollView {...page.list} contentContainerStyle={[page.room, { gap: 14 }]} refreshControl={<RefreshControl refreshing={pulled} onRefresh={pull} tintColor={c.muted} colors={[c.cta]} progressBackgroundColor={c.card} />}>
      {q.data ? <Body b={q.data} /> : q.error ? <Failed error={q.error} retry={() => void q.refetch()} /> : <Skeleton rows={4} height={150} />}
    </ScrollView>
  );
}

function Body({ b }: { b: Billing }) {
  const { t, locale } = useI18n();
  const toast = useToast();
  const say = useErrorText();
  const s = planState(b);
  const pay = () => void Linking.openURL(SITE).catch(e => toast(say(e), "danger"));
  const plans = sold(b);
  const bills = b.plans.recent_bills.filter(x => x.status !== "pending" && x.status !== "held");
  const card = b.card?.available ? b.card : null;
  const current = b.plans.subscription?.plan;
  const offer = b.plans.sales_offer;
  return (
    <>
      <Card style={{ gap: 14 }}>
        <PlanFace b={b} />
        {current ? (
          <>
            <Rule />
            <Row gap={12}>
              <Meter label={t("Sahifalar")} used={b.plans.page_slots.used} all={b.plans.page_slots.allowed} />
              <Meter label={t("Reklamalar")} used={b.plans.adsets_running} all={current.max_adsets} />
              <Meter label={t("AI, bugun")} used={b.plans.chat.used} all={b.plans.chat.limit} />
            </Row>
          </>
        ) : null}
        <Button look="primary" icon="ext" title={s.state === "active" || s.state === "ending" ? t("Tarifni uzaytirish") : t("Tarif tanlash")} onPress={pay} />
        <T size="xs" tone="muted" style={{ textAlign: "center" }}>
          {t("To'lov targetolog.ai saytida qilinadi.")}
        </T>
      </Card>
      {b.status.frozen ? <Notice text={[t("Obuna muzlatilgan: hozir faqat ko'rish mumkin."), b.status.frozen.reason].filter(Boolean).join(" ")} /> : null}
      {offer ? <Notice tone="accent" icon="card" text={t("{n}% chegirma: {at} gacha.", { n: offer.percent, at: formatDay(offer.ends_at, locale) })} /> : null}

      {card ? (
        <>
          <Head title={t("To'lov kartasi")} />
          <Group>
            <Line first last left={<Tile icon="card" fill="blue" />} title={card.card ? `${card.card.ps.toUpperCase()} ·· ${card.card.pan.slice(-4)}` : t("Karta ulanmagan")} sub={card.card ? (card.autopay ? (card.next_charge_at ? t("Keyingi to'lov: {at}", { at: formatDay(card.next_charge_at, locale) }) : t("Obuna avtomatik uzaytiriladi")) : t("Avtomatik uzaytirish o'chiq")) : t("Saytda ulasangiz, tarif o'zi uzaytiriladi")} />
          </Group>
        </>
      ) : null}

      {plans.length ? <Head title={t("Tariflar")} /> : null}
      {plans.map(p => {
        const mine = p.code === current?.code;
        return (
          <Card key={p.id} style={{ gap: 12 }}>
            <Row style={{ justifyContent: "space-between" }}>
              <T weight={700} size="lg" style={{ flex: 1 }}>
                {p.name}
              </T>
              {mine ? <Badge tone="ok" text={t("Sizning tarifingiz")} /> : p.code === b.plans.featured ? <Badge tone="accent" text={t("Tavsiya")} /> : null}
            </Row>
            <View>
              <Amount text={formatMoney(shown(p.price * 100, p.currency, b), locale)} />
              <T size="xs" tone="muted">
                {p.is_one_time ? t("bir marta, {n} kun", { n: p.period_days }) : t("{n} kun uchun", { n: p.period_days })}
              </T>
            </View>
            {p.highlights.length ? <Rule /> : null}
            {p.highlights.map(x => (
              <Check key={x} text={x} />
            ))}
          </Card>
        );
      })}

      {bills.length ? (
        <>
          <Head title={t("To'lovlar tarixi")} />
          <Group>
            {bills.map((x, i) => (
              <Line
                key={x.number}
                first={i === 0}
                last={i === bills.length - 1}
                title={x.kind === "pages" ? t("Qo'shimcha sahifa: {n}", { n: x.pages }) : x.kind === "seats" ? t("CRM menejerlari: {n}", { n: x.seats ?? 0 }) : (x.plan?.name ?? t("Tarif"))}
                sub={[formatDay(x.paid_at ?? x.created_at, locale), x.status === "paid" ? t("To'langan") : t("Bekor qilingan")].join(" · ")}
                right={formatMoney(shown(x.amount_minor, x.currency, b, x.usd_rate), locale)}
              />
            ))}
          </Group>
        </>
      ) : null}
    </>
  );
}

function Meter({ label, used, all }: { label: string; used: number; all: number }) {
  const { locale } = useI18n();
  return (
    <View style={{ flex: 1 }}>
      <T size="lg" weight={700} fit>
        {all > 0 ? `${formatNumber(used, locale)} / ${formatNumber(all, locale)}` : formatNumber(used, locale)}
      </T>
      <T size="xs" tone="muted" lines={1}>
        {label}
      </T>
    </View>
  );
}

function Check({ text }: { text: string }) {
  const { c } = useTheme();
  return (
    <Row gap={10} style={{ alignItems: "flex-start" }}>
      <Icon name="check" size={18} color={c.ok} />
      <T size="sm" style={{ flex: 1 }}>
        {text}
      </T>
    </Row>
  );
}
