import { Redirect, usePathname } from "expo-router";
import { useBusiness } from "@/api/business";
import { useI18n } from "@/i18n";
import { AppTabs } from "@/ui/AppTabs";

export default function TabsLayout() {
  const { t } = useI18n();
  const { may } = useBusiness();
  const path = usePathname();
  return (
    <>
      <AppTabs
        tabs={[
          { name: "index", title: t("Asosiy"), icon: "dash", open: may.dashboard },
          { name: "ads", title: t("Reklama"), icon: "ads", open: may.ads },
          { name: "leads", title: t("Sotuv"), icon: "chart", open: may.crm || may.leads },
          { name: "more", title: t("Profil"), icon: "user", open: true },
        ]}
      />
      {/* A person working in someone else's business has no figures of their own: they start where their work is. */}
      {path === "/" && !may.dashboard ? <Redirect href={may.crm ? "/leads" : "/ads"} /> : null}
    </>
  );
}
