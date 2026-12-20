import { ScrollView, View } from "react-native";
import { useBusiness } from "@/api/business";
import { useBusinessDetail, type BusinessDetail } from "@/api/queries";
import { useI18n } from "@/i18n";
import { formatPhone } from "@/lib/format";
import { NetworkMark } from "@/ui/BusinessHeader";
import { Card, Empty, Fact, Failed, Group, Head, Line, Skeleton, T, usePage } from "@/ui/kit";
import { networkOf } from "@/ui/words";

/** What the business on screen has told about itself, and where it advertises. It is edited on the website. */
export default function BusinessScreen() {
  const page = usePage("inner");
  const { business } = useBusiness();
  const q = useBusinessDetail(business?.id ?? "");
  return (
    <ScrollView {...page.list} contentContainerStyle={[page.room, { gap: 14 }]}>
      {q.data ? <Body b={q.data} /> : q.error ? <Failed error={q.error} retry={() => void q.refetch()} /> : <Skeleton rows={3} height={140} />}
    </ScrollView>
  );
}

function Body({ b }: { b: BusinessDetail }) {
  const { t } = useI18n();
  const p = b.profile;
  const facts: [string, string][] = [
    [t("Soha"), p.category_label || b.category_label],
    [t("Shahar"), p.city || b.city],
    [t("Telefon"), p.contact_phone ? formatPhone(p.contact_phone) : ""],
    [t("Sayt"), p.website.replace(/^https?:\/\//, "").replace(/\/$/, "")],
    [t("Ishlaydigan hududlar"), (p.regions ?? []).map(r => r.name).join(", ")],
    [t("Xodimlar"), b.members_count ? String(b.members_count) : ""],
  ];
  const known = facts.filter(([, v]) => v);
  return (
    <>
      <View style={{ paddingHorizontal: 8, paddingBottom: 4 }}>
        <T size="title" weight={700} heading>
          {b.name}
        </T>
      </View>
      <Card style={{ gap: 14 }}>
        {known.length ? known.map(([k, v]) => <Fact key={k} label={k} value={v} />) : <T tone="muted">{t("Ma'lumotlar hali to'ldirilmagan.")}</T>}
      </Card>
      {p.offer_text ? (
        <>
          <Head title={t("Taklif")} />
          <Card>
            <T selectable>{p.offer_text}</T>
          </Card>
        </>
      ) : null}
      <Head title={t("Reklama tarmoqlari")} />
      {b.networks.length ? (
        <Group>
          {b.networks.map((n, i) => (
            <Line
              key={`${n.provider}${i}`}
              first={i === 0}
              last={i === b.networks.length - 1}
              left={<NetworkMark id={n.provider} size={36} />}
              inset={68}
              title={networkOf(n.provider).name}
              sub={[n.page?.name, n.ad_account?.name, n.ad_account?.currency].filter(Boolean).join(" · ") || undefined}
            />
          ))}
        </Group>
      ) : (
        <Empty icon="ads" title={t("Reklama tarmog'i ulanmagan")} text={t("Hisobni targetolog.ai saytida ulang, ko'rsatkichlar shu yerda chiqadi.")} />
      )}
      <T size="xs" tone="muted" style={{ textAlign: "center", paddingTop: 4 }}>
        {t("Ma'lumotlar targetolog.ai saytida o'zgartiriladi.")}
      </T>
    </>
  );
}
