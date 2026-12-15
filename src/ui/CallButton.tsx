import { Linking } from "react-native";
import { useI18n } from "@/i18n";
import { Action, Button, useToast } from "./kit";

/** Calls from the phone itself: its own dialer opens with the number, so no call permission is asked for. */
export function CallButton({ phone, name, wide, before }: { phone: string; name: string; /** The first of the actions on a person's page. */ wide?: boolean; before?: () => void }) {
  const { t } = useI18n();
  const toast = useToast();
  const call = () => {
    before?.();
    Linking.openURL(`tel:${phone.replace(/[^\d+]/g, "")}`).catch(() => toast(t("Bu qurilmada qo'ng'iroq qilib bo'lmaydi."), "danger"));
  };
  const label = `${t("Qo'ng'iroq qilish")}: ${name}`;
  return wide ? <Action look="primary" icon="call" title={t("Qo'ng'iroq")} label={label} onPress={call} /> : <Button look="ok" icon="call" label={label} onPress={call} />;
}
