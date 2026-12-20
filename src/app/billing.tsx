import { useState } from "react";
import { Platform, RefreshControl, ScrollView, View } from "react-native";
import { useBilling, type Billing } from "@/api/queries";
import { useI18n } from "@/i18n";
import { formatNumber } from "@/lib/format";
import { PlanFace } from "@/parts/PlanFace";
import { planState } from "@/parts/plan";
import { Card, Failed, Notice, Row, Rule, Skeleton, T, usePage } from "@/ui/kit";
import { useTheme } from "@/ui/theme";

/* The plan as it stands: which one, how long it runs, what of it is used. Nothing here is sold, priced or linked to
   a payment: neither store lets an app point to a purchase made outside it (App Store 3.1.1, Google Play's payments
   policy). The plan is bought on the website; coming back, the screen reads it again on its own. */

/** Android may say where the plan is renewed, without a link; iOS may not say it at all. */
const SAYS_WHERE = Platform.OS === "android";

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
      {q.data ? <Body b={q.data} /> : q.error ? <Failed error={q.error} retry={() => void q.refetch()} /> : <Skeleton rows={2} height={150} />}
    </ScrollView>
  );
}

function Body({ b }: { b: Billing }) {
  const { t } = useI18n();
  const s = planState(b);
  const current = b.plans.subscription?.plan;
  const runs = s.state === "active" || s.state === "ending";
  return (
    <>
      <Card style={{ gap: 14 }}>
        <PlanFace b={b} />
        {current && runs ? (
          <>
            <Rule />
            <Row gap={12}>
              <Meter label={t("Sahifalar")} used={b.plans.page_slots.used} all={b.plans.page_slots.allowed} />
              <Meter label={t("Reklamalar")} used={b.plans.adsets_running} all={current.max_adsets} />
              <Meter label={t("AI, bugun")} used={b.plans.chat.used} all={b.plans.chat.limit} />
            </Row>
          </>
        ) : null}
      </Card>
      {b.status.frozen ? <Notice text={[t("Obuna muzlatilgan: hozir faqat ko'rish mumkin."), b.status.frozen.reason].filter(Boolean).join(" ")} /> : null}
      {!runs && !b.status.frozen ? <Notice tone="accent" text={t("Obuna faol emas: ma'lumotlarni ko'rish mumkin.")} /> : null}
      {SAYS_WHERE ? (
        <T size="sm" tone="muted" style={{ textAlign: "center", paddingHorizontal: 12 }}>
          {t("Tarif targetolog.ai saytida uzaytiriladi.")}
        </T>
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
