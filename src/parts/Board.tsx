import { useInfiniteQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useRef, useState, type ReactNode } from "react";
import { FlatList, RefreshControl, ScrollView, View, useWindowDimensions, type GestureResponderEvent } from "react-native";
import { useBusiness } from "@/api/business";
import { readColumn, type Board, type Column, type CrmCard, type Flag, type useBoard } from "@/api/queries";
import { useI18n } from "@/i18n";
import { dueOf, formatMoment, formatPhone, minorMoney } from "@/lib/format";
import { CallButton } from "@/ui/CallButton";
import { ASIDE, Badge, Button, Card, Chips, Empty, Failed, Person, Row, Skeleton, T, usePage } from "@/ui/kit";
import { R, useTheme } from "@/ui/theme";
import { shortMoney } from "@/ui/words";

const runs = (b: Board) => !b.setup_needed && !b.no_pair && b.running !== false && !!b.columns?.length;
const GAP = 12;

/** The CRM as the board it is: its columns stand side by side, the next one always peeks in, and each scrolls alone. */
export function BoardView({ top, board, q, flag, setFlag, step }: { top: ReactNode; board: ReturnType<typeof useBoard>; q: string; flag: Flag; setFlag: (f: Flag) => void; /** Goes to the pane beside the board. */ step?: (by: -1 | 1) => void }) {
  const { t } = useI18n();
  const page = usePage("pane");
  // The board scrolls sideways itself, so the panes never see a swipe on it. One that starts at its first or last column
  // and keeps going is the reader leaving the board: it goes to the pane on that side.
  const edge = useRef({ x: 0, from: 0, max: 0 });
  const begin = (e: GestureResponderEvent) => {
    edge.current.x = e.nativeEvent.pageX;
  };
  const end = (e: GestureResponderEvent) => {
    const { x, from, max } = edge.current;
    const moved = e.nativeEvent.pageX - x;
    if (moved < -60 && from >= max - 2) step?.(1);
    else if (moved > 60 && from <= 2) step?.(-1);
  };
  const { width } = useWindowDimensions();
  const d = board.data;
  const ready = !!d && runs(d);
  const wide = Math.min(340, Math.round(width * 0.82));
  const every: { key: Flag; label: string; count?: number; alert?: boolean }[] = [
    { key: "", label: t("Hammasi") },
    { key: "untaken", label: t("Olinmagan"), count: d?.untaken ?? 0, alert: true },
    { key: "late", label: t("Muddati o'tgan"), count: d?.late ?? 0, alert: true },
    { key: "tasks", label: t("Bugungi vazifalar"), count: d?.tasks ?? 0 },
    { key: "today", label: t("Bugun kelgan"), count: d?.today ?? 0 },
  ];
  // A filter that would find nothing is not offered, so what needs a hand is seen at once.
  const flags = every.filter(x => !x.key || x.key === flag || (x.count ?? 0) > 0);
  return (
    <View style={{ flex: 1, gap: 14 }}>
      <View style={{ paddingHorizontal: 16, gap: 14 }}>
        {top}
        {ready && flags.length > 1 ? <Chips items={flags} value={flag} onChange={setFlag} /> : null}
      </View>
      {ready ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentInsetAdjustmentBehavior="never"
          decelerationRate="fast"
          snapToInterval={wide + GAP}
          style={{ flex: 1, opacity: board.isPlaceholderData ? 0.5 : 1 }}
          contentContainerStyle={{ gap: GAP, paddingHorizontal: 16, paddingBottom: page.room.paddingBottom }}
          nestedScrollEnabled
          onScrollBeginDrag={e => {
            const n = e.nativeEvent;
            edge.current.from = n.contentOffset.x;
            edge.current.max = Math.max(0, n.contentSize.width - n.layoutMeasurement.width);
          }}
          onTouchStart={begin}
          onTouchEnd={end}
        >
          {d.columns?.map(col => (
            // A new search is a new column: what was opened under the old one does not belong here.
            <ColumnView key={`${col.stage.id}|${q}|${flag}`} col={col} width={wide} currency={d.currency ?? ""} q={q} flag={flag} refresh={board.refetch} />
          ))}
        </ScrollView>
      ) : (
        <View style={{ paddingHorizontal: 16 }}>
          {d ? (
            <Empty icon="users" title={t("CRM hozir ochiq emas")} text={t("CRM targetolog.ai saytida sozlanadi va yoqiladi.")} />
          ) : board.error ? (
            <Failed error={board.error} retry={() => void board.refetch()} />
          ) : (
            <Skeleton rows={3} height={110} />
          )}
        </View>
      )}
    </View>
  );
}

function ColumnView({ col, width, currency, q, flag, refresh }: { col: Column; width: number; currency: string; q: string; flag: Flag; refresh: () => Promise<unknown> }) {
  const { t, locale } = useI18n();
  const { c, dark } = useTheme();
  const { business } = useBusiness();
  const [pulled, setPulled] = useState(false);
  const id = col.stage.id;
  // The board carries the top of every column; the rest of one comes only when asked for.
  const more = useInfiniteQuery({
    queryKey: ["crm", business?.id ?? "", "column", id, q, flag],
    queryFn: ({ pageParam }) => readColumn(id, pageParam, q, flag),
    initialPageParam: col.next_start ?? 0,
    getNextPageParam: last => (last.hidden > 0 ? last.next_start : undefined),
    enabled: false,
  });
  const extra = more.data?.pages ?? [];
  const seen = new Set<string>();
  // A card that moved up between two reads would otherwise be listed twice.
  const cards = [...col.cards, ...extra.flatMap(p => p.cards)].filter(x => (seen.has(x.id) ? false : (seen.add(x.id), true)));
  const left = extra.length ? (extra.at(-1)?.hidden ?? 0) : (col.hidden ?? 0);
  const colour = /^#[0-9a-f]{6}$/i.test(col.stage.color ?? "") ? (col.stage.color as string) : c.faint;
  // The column wears a breath of its own colour, so it is known by sight while swiping.
  const wash = colour.startsWith("#") && colour.length === 7 ? colour + (dark ? "26" : "1A") : c.track;
  const pull = () => {
    setPulled(true);
    void refresh().finally(() => setPulled(false));
  };
  return (
    <View style={{ width, borderRadius: R.card, backgroundColor: wash, overflow: "hidden" }}>
      <View style={{ height: 4, backgroundColor: colour }} />
      <Row gap={10} style={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: 10 }}>
        <View style={{ flex: 1 }}>
          <T weight={700} lines={1} heading>
            {col.stage.name}
          </T>
          {col.stage.kind === "won" && col.won_minor ? (
            <T size="xs" weight={600} tone="ok">
              {shortMoney(t, minorMoney(col.won_minor, currency || (col.cards[0]?.currency ?? "")), locale)}
            </T>
          ) : null}
        </View>
        <View style={{ minWidth: 30, height: 30, borderRadius: 15, paddingHorizontal: 9, backgroundColor: c.card, alignItems: "center", justifyContent: "center" }}>
          <T size="sm" weight={700}>
            {col.total}
          </T>
        </View>
      </Row>
      <FlatList
        data={cards}
        keyExtractor={x => x.id}
        renderItem={({ item }) => <BoardCard card={item} />}
        nestedScrollEnabled
        contentInsetAdjustmentBehavior="never"
        initialNumToRender={6}
        windowSize={5}
        contentContainerStyle={{ paddingHorizontal: 10, paddingBottom: 12, gap: 8 }}
        refreshControl={<RefreshControl refreshing={pulled} onRefresh={pull} tintColor={c.muted} colors={[c.cta]} progressBackgroundColor={c.card} />}
        ListEmptyComponent={
          <T size="sm" tone="muted" style={{ textAlign: "center", paddingVertical: 28 }}>
            {t("Bu yerda lid yo'q")}
          </T>
        }
        ListFooterComponent={left > 0 ? <Button title={t("Yana {n} ta", { n: left })} busy={more.isFetching} onPress={() => void (extra.length ? more.fetchNextPage() : more.refetch())} style={{ backgroundColor: c.card }} /> : undefined}
      />
    </View>
  );
}

function BoardCard({ card }: { card: CrmCard }) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const l = card.lead;
  const due = dueOf(card.due_at, card.closed_at);
  const name = l.full_name || (l.phone_e164 ? formatPhone(l.phone_e164) : t("Ism ko'rsatilmagan"));
  const open = () => router.push({ pathname: "/card/[id]", params: { id: card.id } });
  return (
    // Calling opens the card too: coming back from the call, what it came to is written there.
    <Card onPress={open} label={name} style={{ borderRadius: 20, padding: 14, gap: 8 }} aside={l.phone_e164 ? <CallButton phone={l.phone_e164} name={name} before={open} /> : null}>
      <Row gap={12} style={{ paddingRight: l.phone_e164 ? ASIDE - 8 : 0, minHeight: 48 }}>
        <Person name={l.full_name ?? ""} size={38} />
        <View style={{ flex: 1 }}>
          <T size="sm" weight={600} lines={2}>
            {name}
          </T>
          <T size="xs" tone="muted" lines={1}>
            {formatMoment(l.submitted_at, locale)}
          </T>
        </View>
      </Row>
      {l.ad_title ? (
        <T size="xs" tone="muted" lines={1}>
          {l.ad_title}
        </T>
      ) : null}
      {card.won_amount_minor !== null ? <T weight={700}>{shortMoney(t, minorMoney(card.won_amount_minor, card.currency), locale)}</T> : null}
      {card.last_note ? (
        <T size="sm" lines={2}>
          {card.last_note}
        </T>
      ) : null}
      {due || card.assignee || card.returned || card.attempts ? (
        <Row gap={6} style={{ flexWrap: "wrap" }}>
          {due && card.due_at ? <Badge tone={due === "late" ? "danger" : due === "today" ? "warn" : "muted"} text={due === "late" ? t("Muddati o'tdi: {at}", { at: formatMoment(card.due_at, locale) }) : t("Vazifa: {at}", { at: formatMoment(card.due_at, locale) })} /> : null}
          {card.returned ? <Badge tone="accent" text={t("Qayta keldi")} /> : null}
          {card.attempts ? <Badge text={t("Javobsiz: {n}", { n: card.attempts })} /> : null}
          {card.assignee ? <Badge text={card.assignee.full_name} /> : null}
        </Row>
      ) : null}
    </Card>
  );
}
