import { useLocalSearchParams } from "expo-router";
import { ScrollView } from "react-native";
import { useBusiness } from "@/api/business";
import { useAddToCrm, useLead, useVerdict, type LeadDetail } from "@/api/queries";
import { useI18n } from "@/i18n";
import { formatMoment } from "@/lib/format";
import { CallButton } from "@/ui/CallButton";
import { Action, Badge, Button, Card, Contact, Fact, Failed, Head, Row, Skeleton, usePage, useErrorText, useToast } from "@/ui/kit";

/** A lead as the advert brought it. One that stands on the CRM board is worked there; here it is read, marked, called. */
export default function LeadScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const page = usePage("inner");
  const q = useLead(id);
  return <ScrollView {...page.list} contentContainerStyle={[page.room, { gap: 14 }]}>{q.data ? <Body l={q.data} /> : q.error ? <Failed error={q.error} retry={() => void q.refetch()} /> : <Skeleton rows={3} height={140} />}</ScrollView>;
}

function Body({ l }: { l: LeadDetail }) {
  const { t, locale } = useI18n();
  const { may } = useBusiness();
  const toast = useToast();
  const say = useErrorText();
  const mark = useVerdict(l.id);
  const add = useAddToCrm(l.id);
  const name = l.full_name || t("Ism ko'rsatilmagan");
  const verdict = l.verdict ?? "";
  const set = (v: string) => mark.mutate(v === verdict ? "" : v, { onError: e => toast(say(e), "danger") });
  const setting = mark.isPending ? mark.variables : null;
  return (
    <>
      <Contact name={l.full_name ?? ""} title={name} phone={l.phone_e164} when={t("Keldi: {at}", { at: formatMoment(l.submitted_at, locale) })}>
        {l.place ? <Badge tone="accent" text={[l.place.stage_name, l.place.assignee].filter(Boolean).join(" · ")} /> : null}
        {l.is_test ? <Badge tone="warn" text={t("Sinov")} /> : null}
      </Contact>
      <Row gap={10}>
        {l.phone_e164 ? <CallButton wide phone={l.phone_e164} name={name} /> : null}
        {!l.place && may.crm && !l.is_test ? <Action title={t("CRM'ga qo'shish")} icon="plus" busy={add.isPending} onPress={() => add.mutate(undefined, { onSuccess: () => toast(t("CRM'ga qo'shildi")), onError: e => toast(say(e), "danger") })} /> : null}
      </Row>
      <Head title={t("Lid sifati")} />
      <Card>
        <Row>
          <Button title={t("Sifatli")} icon={verdict === "qualified" ? "check" : undefined} look={verdict === "qualified" ? "ok" : "plain"} busy={setting === "qualified"} disabled={mark.isPending} onPress={() => set("qualified")} style={{ flex: 1 }} />
          <Button title={t("Sifatsiz")} icon={verdict === "unqualified" ? "check" : undefined} look={verdict === "unqualified" ? "danger" : "plain"} busy={setting === "unqualified"} disabled={mark.isPending} onPress={() => set("unqualified")} style={{ flex: 1 }} />
        </Row>
      </Card>
      {l.answer_rows.length || l.email || l.city ? (
        <>
          <Head title={t("Ariza")} />
          <Card>
            {l.email ? <Fact label={t("Email")} value={l.email} /> : null}
            {l.city ? <Fact label={t("Shahar")} value={l.city} /> : null}
            {l.answer_rows.map(a => (
              <Fact key={a.key} label={a.label || a.key} value={a.values.join(", ")} />
            ))}
          </Card>
        </>
      ) : null}
      <Head title={t("Qaysi reklamadan")} />
      <Card>
        <Fact label={t("Reklama")} value={l.is_organic ? t("Reklamasiz keldi") : l.source?.name || l.ad_external_id || "—"} />
        {l.source?.adset_name ? <Fact label={t("Auditoriya")} value={l.source.adset_name} /> : null}
        {l.source?.campaign_name ? <Fact label={t("Kampaniya")} value={l.source.campaign_name} /> : null}
        {l.form ? <Fact label={t("Forma")} value={l.form} /> : null}
      </Card>
    </>
  );
}
