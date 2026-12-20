import { useRouter } from "expo-router";
import { useState, type ReactNode } from "react";
import { FlatList, RefreshControl, View } from "react-native";
import { useLeads, type Lead } from "@/api/queries";
import { useI18n } from "@/i18n";
import { formatMoment, formatPhone } from "@/lib/format";
import { CallButton } from "@/ui/CallButton";
import { Badge, Button, Empty, Failed, Line, Person, Row, Skeleton, usePage } from "@/ui/kit";
import { useTheme } from "@/ui/theme";

/** Every lead the adverts brought, newest first. */
export function LeadList({ top, q, live }: { top: ReactNode; q: string; live: boolean }) {
  const { t } = useI18n();
  const { c } = useTheme();
  const page = usePage("pane");
  const x = useLeads(q, true, live);
  const [pulled, setPulled] = useState(false);
  const rows = x.data?.pages.flatMap(p => p.rows) ?? [];
  const seen = new Set<string>();
  const leads = rows.filter(l => (seen.has(l.id) ? false : (seen.add(l.id), true)));
  const pull = () => {
    setPulled(true);
    void x.refetch().finally(() => setPulled(false));
  };
  return (
    <FlatList
      {...page.list}
      data={leads}
      keyExtractor={l => l.id}
      renderItem={({ item, index }) => <LeadRow l={item} first={index === 0} last={index === leads.length - 1} />}
      style={{ opacity: x.isPlaceholderData ? 0.5 : 1 }}
      contentContainerStyle={page.room}
      ListHeaderComponent={<View style={{ gap: 14, paddingBottom: 14 }}>{top}</View>}
      refreshControl={<RefreshControl refreshing={pulled} onRefresh={pull} progressViewOffset={page.wheel} tintColor={c.muted} colors={[c.cta]} progressBackgroundColor={c.card} />}
      onEndReachedThreshold={0.6}
      onEndReached={() => x.hasNextPage && !x.isFetching && void x.fetchNextPage()}
      ListEmptyComponent={
        x.data ? (
          <Empty icon="inbox2" title={q ? t("Hech narsa topilmadi") : t("Lidlar hali yo'q")} text={q ? t("Ism yoki telefonning bir qismini yozib ko'ring.") : t("Reklamadan kelgan arizalar shu yerda chiqadi.")} />
        ) : x.error ? (
          <Failed error={x.error} retry={() => void x.refetch()} />
        ) : (
          <Skeleton rows={6} height={84} />
        )
      }
      ListFooterComponent={x.isFetchingNextPage ? <View style={{ paddingTop: 12 }}><Skeleton rows={1} /></View> : x.isFetchNextPageError ? <Button look="tint" style={{ marginTop: 14 }} title={t("Qayta urinish")} icon="refresh" onPress={() => void x.fetchNextPage()} /> : undefined}
    />
  );
}

function LeadRow({ l, first, last }: { l: Lead; first: boolean; last: boolean }) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const name = l.full_name || (l.phone_e164 ? formatPhone(l.phone_e164) : t("Ism ko'rsatilmagan"));
  return (
    <Line
      first={first}
      last={last}
      left={<Person name={l.full_name ?? ""} fresh={l.is_new} />}
      inset={76}
      title={name}
      sub={[formatMoment(l.submitted_at, locale), l.source?.name].filter(Boolean).join(" · ")}
      label={name}
      onPress={() => router.push({ pathname: "/lead/[id]", params: { id: l.id } })}
      aside={l.phone_e164 ? <CallButton phone={l.phone_e164} name={name} /> : null}
    >
      {l.place || l.is_test ? (
        <Row gap={6} style={{ flexWrap: "wrap", paddingTop: 4 }}>
          {l.place ? <Badge text={[l.place.stage_name, l.place.assignee].filter(Boolean).join(" · ")} /> : null}
          {l.is_test ? <Badge tone="warn" text={t("Sinov")} /> : null}
        </Row>
      ) : null}
    </Line>
  );
}
