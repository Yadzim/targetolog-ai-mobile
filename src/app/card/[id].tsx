import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { RefreshControl, ScrollView, View } from "react-native";
import { useBusiness } from "@/api/business";
import { useCard, useCardPress, type CardPress, type CardView } from "@/api/queries";
import { useI18n, type Msg } from "@/i18n";
import { dueOf, formatMoment, formatMoney, minorMoney } from "@/lib/format";
import { dueChoices } from "@/lib/due";
import { CallButton } from "@/ui/CallButton";
import { Action, Badge, Button, Card, Contact, Fact, Failed, Field, Group, Head, Line, Notice, Option, Row, Sheet, Skeleton, T, useErrorText, usePage, useToast } from "@/ui/kit";
import { useTheme } from "@/ui/theme";

export default function CardScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { c } = useTheme();
  const page = usePage("inner");
  const q = useCard(id);
  const [pulled, setPulled] = useState(false);
  const pull = () => {
    setPulled(true);
    void q.refetch().finally(() => setPulled(false));
  };
  return (
    <ScrollView {...page.list} contentContainerStyle={[page.room, { gap: 14 }]} refreshControl={<RefreshControl refreshing={pulled} onRefresh={pull} tintColor={c.muted} colors={[c.cta]} progressBackgroundColor={c.card} />}>
      {q.data ? <Body v={q.data} /> : q.error ? <Failed error={q.error} retry={() => void q.refetch()} /> : <Skeleton rows={4} height={130} />}
    </ScrollView>
  );
}

type Ask = "win" | "lose" | "due" | "note" | "stage" | "assign" | null;

const EVENTS: Record<string, Msg> = {
  arrived: "Reklamadan keldi", returned: "Qayta murojaat qildi", assigned: "Menejerga berildi", taken: "Oldi", moved: "Bosqich almashdi",
  note: "Izoh", no_answer: "Javob bermadi", due_set: "Vazifa qo'yildi", due_done: "Vazifa bajarildi", qualified: "Sifatli bo'ldi",
  won: "Sotildi", lost: "Rad etildi", unqualified: "Sifatsiz deb belgilandi", reopened: "Qayta ochildi", sent_to_meta: "Meta'ga yuborildi",
  sent_to_google: "Google'ga yuborildi", google_refused: "Google qabul qilmadi", added: "Qo'lda qo'shildi", call: "Qo'ng'iroq",
};

function Body({ v }: { v: CardView }) {
  const { t, locale } = useI18n();
  const { profile, may } = useBusiness();
  const act = useCardPress(v.card.id);
  const toast = useToast();
  const say = useErrorText();
  const [ask, setAsk] = useState<Ask>(null);
  const card = v.card;
  const lead = card.lead;
  const stage = v.stages.find(s => s.id === card.stage_id);
  const due = dueOf(card.due_at, card.closed_at);
  const name = lead.full_name || t("Ism ko'rsatilmagan");
  const run = (a: CardPress, done: string) => {
    act.mutate(a, {
      onSuccess: () => {
        setAsk(null);
        toast(done);
      },
      onError: e => toast(say(e), "danger"),
    });
  };
  const busy = (op: CardPress["op"]) => act.isPending && act.variables?.op === op;
  // A sale and a refusal are asked for with their amount and reason, never by just moving the card there.
  const places = v.stages.filter(s => (s.kind !== "won" && s.kind !== "lost") || s.id === card.stage_id);
  const closed = stage?.kind === "won" || stage?.kind === "lost";

  return (
    <>
      <Contact name={lead.full_name ?? ""} title={name} phone={lead.phone_e164} when={t("Keldi: {at}", { at: formatMoment(lead.submitted_at, locale) })}>
        {stage ? <Badge tone={stage.kind === "won" ? "ok" : stage.kind === "lost" ? "danger" : "accent"} text={stage.name} /> : null}
        {card.qualified_at ? <Badge tone="ok" text={t("Sifatli")} /> : null}
        {card.returned ? <Badge tone="accent" text={t("Qayta keldi")} /> : null}
        {card.won_amount_minor !== null ? <Badge tone="ok" text={t("Sotuv: {sum}", { sum: formatMoney(minorMoney(card.won_amount_minor, card.currency), locale) })} /> : card.lost_reason_name ? <Badge text={t("Sabab: {why}", { why: card.lost_reason_name })} /> : null}
      </Contact>
      {lead.phone_e164 || (v.can_work && v.can_move) ? (
        <Row gap={10}>
          {lead.phone_e164 ? <CallButton wide phone={lead.phone_e164} name={name} /> : null}
          {v.can_work && v.can_move ? (
            <>
              <Action title={t("Izoh")} icon="pencil" disabled={act.isPending} onPress={() => setAsk("note")} />
              <Action title={t("Vazifa")} icon="clock" disabled={act.isPending} onPress={() => setAsk("due")} />
            </>
          ) : null}
        </Row>
      ) : null}

      {due && card.due_at ? (
        <Notice tone={due === "late" ? "danger" : "warn"} text={[due === "late" ? t("Muddati o'tdi: {at}", { at: formatMoment(card.due_at, locale) }) : t("Vazifa: {at}", { at: formatMoment(card.due_at, locale) }), card.due_note].filter(Boolean).join("\n")}>
          {v.can_work && v.can_move ? <Button title={t("Bajarildi")} icon="check" busy={busy("due/done")} disabled={act.isPending} onPress={() => run({ op: "due/done" }, t("Vazifa bajarildi"))} /> : null}
        </Notice>
      ) : null}

      {v.can_work ? (
        <>
          <Head title={t("Natija")} />
          <Card>
            {stage?.kind === "new" && !card.assignee ? <Button look="primary" title={t("O'zimga olish")} busy={busy("take")} disabled={act.isPending} onPress={() => run({ op: "take" }, t("Lid sizda"))} /> : null}
            {/* A manager works a card only once it is theirs: until it is taken, no call result is offered. */}
            {v.can_move && !closed ? <Button title={card.attempts ? `${t("Javob bermadi")} · ${card.attempts}` : t("Javob bermadi")} icon="calloff" busy={busy("no-answer")} disabled={act.isPending} onPress={() => run({ op: "no-answer" }, t("Yozib qo'yildi"))} /> : null}
            <Row>
              {stage?.kind !== "lost" ? <Button look="danger" title={t("Rad etildi")} disabled={act.isPending} onPress={() => setAsk("lose")} style={{ flex: 1 }} /> : null}
              {stage?.kind !== "won" ? <Button look="ok" title={t("Sotildi")} disabled={act.isPending} onPress={() => setAsk("win")} style={{ flex: 1 }} /> : null}
            </Row>
          </Card>
        </>
      ) : null}

      <Group>
        <Line first title={t("Bosqich")} right={stage?.name ?? "—"} opens disabled={!(v.can_work || v.can_move) || act.isPending} onPress={() => setAsk("stage")} />
        <Line last title={t("Menejer")} right={card.assignee?.full_name || t("Hech kimda emas")} opens disabled={!may.owner || act.isPending} onPress={() => setAsk("assign")} />
      </Group>

      {v.answers.length || lead.email || lead.city ? (
        <>
          <Head title={t("Ariza")} />
          <Card>
            {lead.email ? <Fact label={t("Email")} value={lead.email} /> : null}
            {lead.city ? <Fact label={t("Shahar")} value={lead.city} /> : null}
            {v.answers.map(a => (
              <Fact key={a.key} label={a.label || a.key} value={a.values.join(", ")} />
            ))}
          </Card>
        </>
      ) : null}
      <Head title={t("Qaysi reklamadan")} />
      <Card>
        <Fact label={t("Reklama")} value={lead.manual ? t("Qo'lda qo'shildi") : v.source?.name || lead.ad_title || "—"} />
        {v.source?.campaign_name || lead.campaign_name ? <Fact label={t("Kampaniya")} value={v.source?.campaign_name || lead.campaign_name || ""} /> : null}
      </Card>

      <Head title={t("Tarix")} />
      <Card>
        {v.history.length ? (
          v.history.map((h, i) => (
            <View key={`${h.created_at}${i}`} style={{ gap: 2, paddingVertical: 4 }}>
              <T size="sm" weight={500}>
                {t(EVENTS[h.kind] ?? "Izoh")}
                {h.call ? ` · ${h.call.answered ? t("{n} soniya", { n: h.call.talk_seconds }) : t("javobsiz")}` : ""}
              </T>
              {/* A call's own text is a technical line («out answered 60»): it is said above in words. */}
              {h.text && h.kind !== "call" ? <T size="sm">{h.text}</T> : null}
              <T size="xs" tone="muted">
                {[formatMoment(h.created_at, locale), h.actor?.full_name].filter(Boolean).join(" · ")}
              </T>
            </View>
          ))
        ) : (
          <T size="sm" tone="muted">
            {t("Hali hech narsa yozilmagan.")}
          </T>
        )}
      </Card>

      <Sheet open={ask === "win"} title={t("Sotildi")} onClose={() => setAsk(null)}>
        <WinForm currency={v.currency} busy={busy("win")} send={(amount, note) => run({ op: "win", amount, note }, t("Sotuv yozildi"))} />
      </Sheet>
      <Sheet open={ask === "lose"} title={t("Nega rad etildi?")} onClose={() => setAsk(null)}>
        <LoseForm reasons={v.reasons} busy={busy("lose")} send={(reason, note) => run({ op: "lose", reason, note }, t("Yozib qo'yildi"))} />
      </Sheet>
      <Sheet open={ask === "due"} title={t("Qachon bog'lanasiz?")} onClose={() => setAsk(null)}>
        <DueForm busy={busy("due")} send={(at, note) => run({ op: "due", due: at.toISOString(), note }, t("Vazifa qo'yildi"))} />
      </Sheet>
      <Sheet open={ask === "note"} title={t("Izoh")} onClose={() => setAsk(null)}>
        <NoteForm busy={busy("note")} send={text => run({ op: "note", text }, t("Izoh yozildi"))} />
      </Sheet>
      <Sheet open={ask === "stage"} title={t("Bosqich")} onClose={() => setAsk(null)}>
        {places.map(s => (
          <Option key={s.id} label={s.name} dot={s.color} on={s.id === card.stage_id} disabled={act.isPending} onPress={() => (s.id === card.stage_id ? setAsk(null) : run({ op: "move", to: s.id }, t("Bosqich almashdi")))} />
        ))}
      </Sheet>
      <Sheet open={ask === "assign"} title={t("Menejer")} onClose={() => setAsk(null)}>
        <Option label={t("Hech kimda emas")} on={!card.assignee} disabled={act.isPending} onPress={() => run({ op: "assign", assignee: "" }, t("Yozib qo'yildi"))} />
        <Option label={t("Men")} on={card.assignee?.id === profile.id} disabled={act.isPending} onPress={() => run({ op: "assign", assignee: profile.id }, t("Lid sizda"))} />
        {v.members
          .filter(m => m.is_active && m.user)
          .map(m => (
            <Option key={m.id} label={m.user?.full_name ?? ""} note={m.seated ? undefined : t("CRM'da joyi yo'q")} on={card.assignee?.id === m.user?.id} disabled={act.isPending || !m.seated} onPress={() => run({ op: "assign", assignee: m.user?.id ?? "" }, t("Menejerga berildi"))} />
          ))}
      </Sheet>
    </>
  );
}

/* Each form lives inside its sheet and starts empty every time the sheet opens. */

function WinForm({ currency, busy, send }: { currency: string; busy: boolean; send: (amount: string, note: string) => void }) {
  const { t } = useI18n();
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [bad, setBad] = useState(false);
  const go = () => {
    if (!/\d/.test(amount) || !/^[\d\s.,]+$/.test(amount.trim())) return setBad(true);
    send(amount.trim(), note.trim());
  };
  return (
    <>
      <Field label={`${t("Sotuv summasi")}, ${currency}`} value={amount} onChangeText={x => (setAmount(x), setBad(false))} keyboardType="decimal-pad" autoFocus error={bad ? t("Sotuv summasini kiriting.") : null} />
      <Field label={t("Izoh (ixtiyoriy)")} value={note} onChangeText={setNote} maxLength={300} />
      <Button look="primary" title={t("Saqlash")} busy={busy} onPress={go} />
    </>
  );
}

function LoseForm({ reasons, busy, send }: { reasons: CardView["reasons"]; busy: boolean; send: (reason: string, note: string) => void }) {
  const { t } = useI18n();
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  return (
    <>
      <View>
        {reasons.map(r => (
          <Option key={r.id} label={r.name} on={r.id === reason} onPress={() => setReason(r.id)} />
        ))}
      </View>
      <Field label={t("Izoh (ixtiyoriy)")} value={note} onChangeText={setNote} maxLength={300} />
      <Button look="danger" title={t("Rad etildi")} busy={busy} disabled={!reason} onPress={() => send(reason, note.trim())} />
    </>
  );
}

function DueForm({ busy, send }: { busy: boolean; send: (at: Date, note: string) => void }) {
  const { t, locale } = useI18n();
  const [choices] = useState(() => dueChoices(new Date()));
  const [at, setAt] = useState<Date | null>(null);
  const [note, setNote] = useState("");
  return (
    <>
      <View>
        {choices.map(x => (
          <Option key={x.word} label={t(x.word, { n: x.n ?? 0 })} note={formatMoment(x.at, locale)} on={x.at === at} onPress={() => setAt(x.at)} />
        ))}
      </View>
      <Field label={t("Izoh (ixtiyoriy)")} value={note} onChangeText={setNote} maxLength={300} />
      <Button look="primary" title={t("Saqlash")} busy={busy} disabled={!at} onPress={() => at && send(at, note.trim())} />
    </>
  );
}

function NoteForm({ busy, send }: { busy: boolean; send: (text: string) => void }) {
  const { t } = useI18n();
  const [text, setText] = useState("");
  return (
    <>
      <Field label={t("Nima gaplashildi?")} value={text} onChangeText={setText} multiline autoFocus maxLength={2000} style={{ minHeight: 96, textAlignVertical: "top" }} />
      <Button look="primary" title={t("Saqlash")} busy={busy} disabled={!text.trim()} onPress={() => send(text.trim())} />
    </>
  );
}
