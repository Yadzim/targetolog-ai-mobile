import { useState } from "react";
import { View } from "react-native";
import { useBusiness } from "@/api/business";
import { useCampaignSwitch, type Campaign } from "@/api/queries";
import { useI18n } from "@/i18n";
import { Button, Sheet, T, useErrorText, useToast } from "./kit";
import { useTheme } from "./theme";

/** Stops or starts one campaign. It moves real money, so it is always asked first, and "done" is said only once the
    network itself has answered. */
export function SwitchAd({ a, locked, onCard }: { a: Pick<Campaign, "id" | "name" | "status" | "network" | "controls" | "rejection" | "frozenSince" | "dailyBudget">; locked: boolean; onCard?: boolean }) {
  const { t } = useI18n();
  const { c } = useTheme();
  const { mayEditAds } = useBusiness();
  const [open, setOpen] = useState(false);
  const toast = useToast();
  const say = useErrorText();
  const flip = useCampaignSwitch();
  const action = a.status === "paused" ? "resume" : "pause";
  const can = !locked && mayEditAds(a.network.id) && !a.controls.watched && !a.rejection && !a.frozenSince && (action === "pause" ? a.controls.canPause : a.controls.canResume);
  if (!can && !flip.isPending) return null;
  const word = action === "pause" ? t("To'xtatish") : t("Yoqish");
  const go = () => {
    setOpen(false);
    flip.mutate(
      { id: a.id, action },
      { onSuccess: () => toast(action === "pause" ? t("Reklama to'xtatildi") : t("Reklama yoqildi")), onError: e => toast(say(e), "danger") },
    );
  };
  const early = action === "pause" && a.controls.learning;
  return (
    <View>
      {/* On the page itself the plain fill would not be seen: there it takes the card's. On a card it is small, beside the name. */}
      <Button look={action === "pause" ? "plain" : "primary"} title={word} label={`${word}: ${a.name}`} icon={action === "pause" ? "pause" : "play"} busy={flip.isPending} onPress={() => setOpen(true)} small={onCard} style={action === "pause" && !onCard ? { backgroundColor: c.card } : undefined} />
      <Sheet open={open} title={early ? t("Reklamaga hali tegmang") : action === "pause" ? t("Reklamani to'xtatasizmi?") : t("Reklamani yoqasizmi?")} onClose={() => setOpen(false)}>
        <T weight={600}>{a.name}</T>
        <T tone="muted">
          {early
            ? t("{net} yangi reklamani o'rganyapti. Hozir to'xtatsangiz, o'rganish noldan boshlanadi va pul qaytadan sarflanadi. Yana {n} soat kuting.", { net: a.network.name, n: a.controls.earlyHours })
            : action === "pause"
              ? t("Ko'rsatish to'xtaydi va pul sarflanmaydi. Istagan payt qayta yoqasiz.")
              : t("Reklama yana ko'rsatiladi va kunlik byudjet sarflana boshlaydi.")}
        </T>
        {early ? <Button look="primary" title={t("Kutish")} onPress={() => setOpen(false)} /> : null}
        <Button look={early ? "plain" : action === "pause" ? "danger" : "primary"} title={early ? t("Baribir to'xtatish") : word} onPress={go} />
      </Sheet>
    </View>
  );
}
