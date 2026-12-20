import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { Linking, View } from "react-native";
import { askDeletion, useDeletionDays } from "@/api/queries";
import { session } from "@/api/session";
import { useI18n } from "@/i18n";
import { Button, Field, Notice, Sheet, T, useErrorText } from "@/ui/kit";

/** Deleting the account from inside the app, as both stores require. It files the same request as the website's form:
    the team deletes everything within the days the backend names, and the code follows the request. */
export function DeleteAccount({ open, email, onClose }: { open: boolean; email: string; onClose: () => void }) {
  const { t } = useI18n();
  const say = useErrorText();
  const [reason, setReason] = useState("");
  const days = useDeletionDays(open).data?.deletion_sla_days ?? 30;
  const ask = useMutation({ mutationFn: () => askDeletion(email, reason.trim()) });
  const done = ask.data;
  const close = () => {
    onClose();
    // A filed request stays filed; the sheet opens on a fresh form next time.
    if (done) ask.reset();
  };
  return (
    <Sheet open={open} title={done ? t("So'rov qabul qilindi") : t("Hisob va ma'lumotlarni o'chirish")} onClose={close}>
      {done ? (
        <>
          <T>{t("Hisobingiz va undagi ma'lumotlar {n} kun ichida o'chiriladi.", { n: days })}</T>
          <View style={{ gap: 2 }}>
            <T size="sm" tone="muted">
              {t("Tasdiqlash kodi")}
            </T>
            <T size="xl" weight={700} selectable>
              {done.confirmation_code}
            </T>
          </View>
          <Button look="tint" icon="ext" title={t("Holatini ko'rish")} onPress={() => void Linking.openURL(done.url).catch(() => undefined)} />
          <Button look="danger" title={t("Chiqish")} onPress={() => (close(), void session.clear())} />
        </>
      ) : (
        <>
          <T tone="muted">{t("Hisob, bizneslar, ulangan reklama hisoblari sozlamalari, lidlar va statistika o'chiriladi. Buni qaytarib bo'lmaydi.")}</T>
          <T size="sm" tone="muted">
            {t("To'lov hujjatlari qonun talab qilgan muddat saqlanadi. So'rov {n} kun ichida bajariladi.", { n: days })}
          </T>
          {ask.error ? <Notice tone="danger" text={say(ask.error)} /> : null}
          <Field label={t("Sabab (ixtiyoriy)")} value={reason} onChangeText={setReason} maxLength={1000} multiline style={{ minHeight: 84, textAlignVertical: "top" }} />
          <Button look="danger" title={t("Hisobni o'chirish")} busy={ask.isPending} disabled={!email} onPress={() => ask.mutate()} />
        </>
      )}
    </Sheet>
  );
}
