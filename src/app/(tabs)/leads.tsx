import { useEffect, useState } from "react";
import { View } from "react-native";
import { useBusiness } from "@/api/business";
import { useBoard, useStats, type Flag, type Period } from "@/api/queries";
import { useI18n } from "@/i18n";
import { BoardView } from "@/parts/Board";
import { LeadList } from "@/parts/LeadList";
import { StatsView } from "@/parts/Stats";
import { BusinessHeader } from "@/ui/BusinessHeader";
import { Page, Search, Segments } from "@/ui/kit";

type Mode = "stats" | "crm" | "all";

/** Typing asks the server once the fingers rest, not on every letter. */
function useSettled(v: string): string {
  const [settled, set] = useState(v);
  useEffect(() => {
    const timer = setTimeout(() => set(v.trim()), 350);
    return () => clearTimeout(timer);
  }, [v]);
  return settled;
}

/** «Sotuv»: what came of the leads first, then the board they are worked on, then every one of them. */
export default function Sales() {
  const { t } = useI18n();
  const { may } = useBusiness();
  const [picked, setPicked] = useState<Mode | null>(null);
  const [period, setPeriod] = useState<Period>("month");
  const [typed, setTyped] = useState("");
  const q = useSettled(typed);
  const [flag, setFlag] = useState<Flag>("");
  const stats = useStats(period, may.crm);
  // Without a running CRM there is nothing to count yet: an owner starts on the leads themselves.
  const start: Mode = !may.crm || (may.leads && stats.data && stats.data.state !== "on") ? "all" : "stats";
  const mode = picked ?? start;
  const board = useBoard(q, flag, may.crm && mode === "crm");
  const items: { key: Mode; label: string }[] = [
    ...(may.crm ? [{ key: "stats" as const, label: t("Statistika") }, { key: "crm" as const, label: t("CRM") }] : []),
    ...(may.leads ? [{ key: "all" as const, label: t("Lidlar") }] : []),
  ];
  const top = (
    <View style={{ gap: 14 }}>
      <BusinessHeader sub={t("Sotuv")} />
      {items.length > 1 ? <Segments items={items} value={mode} onChange={setPicked} /> : null}
      {mode === "stats" ? null : <Search value={typed} onChange={setTyped} placeholder={t("Ism yoki telefon")} />}
    </View>
  );
  return <Page>{mode === "stats" ? <StatsView top={top} q={stats} period={period} setPeriod={setPeriod} /> : mode === "crm" ? <BoardView top={top} board={board} q={q} flag={flag} setFlag={setFlag} /> : <LeadList top={top} q={q} />}</Page>;
}
