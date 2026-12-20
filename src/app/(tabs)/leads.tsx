import { useEffect, useState, type ReactNode } from "react";
import { Platform, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useBusiness } from "@/api/business";
import { useBoard, useStats, type Flag, type Period } from "@/api/queries";
import { useI18n } from "@/i18n";
import { BoardView } from "@/parts/Board";
import { LeadList } from "@/parts/LeadList";
import { StatsView } from "@/parts/Stats";
import { BusinessHeader } from "@/ui/BusinessHeader";
import { Page, Search, Segments } from "@/ui/kit";
import { Pager } from "@/ui/Pager";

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

/** «Sotuv»: what came of the leads first, then the board they are worked on, then every one of them. The header stays
    put and the three panes swipe under it. */
export default function Sales() {
  const { t } = useI18n();
  const { top } = useSafeAreaInsets();
  const { may } = useBusiness();
  const [picked, setPicked] = useState<Mode | null>(null);
  const [period, setPeriod] = useState<Period>("month");
  const [typed, setTyped] = useState("");
  const q = useSettled(typed);
  const [flag, setFlag] = useState<Flag>("");
  const [boardSeen, setBoardSeen] = useState(false);
  const stats = useStats(period, may.crm);
  const items: { key: Mode; label: string }[] = [
    ...(may.crm ? [{ key: "stats" as const, label: t("Statistika") }, { key: "crm" as const, label: t("CRM") }] : []),
    ...(may.leads ? [{ key: "all" as const, label: t("Lidlar") }] : []),
  ];
  // Without a running CRM there is nothing to count yet: an owner starts on the leads themselves.
  const start: Mode = !may.crm || (may.leads && stats.data && stats.data.state !== "on") ? "all" : "stats";
  const mode = picked ?? start;
  // The board is asked for once its pane is first drawn, and kept fresh only while it is in view.
  const board = useBoard(q, flag, may.crm && boardSeen, mode === "crm");
  const search = <Search value={typed} onChange={setTyped} placeholder={t("Ism yoki telefon")} />;
  return (
    <Page>
      <View style={{ flex: 1, paddingTop: top + (Platform.OS === "ios" ? 12 : 20), gap: 14 }}>
        <View style={{ paddingHorizontal: 16, gap: 14 }}>
          <BusinessHeader sub={t("Sotuv")} />
          {items.length > 1 ? <Segments items={items} value={mode} onChange={setPicked} /> : null}
        </View>
        <Pager
          keys={items.map(x => x.key)}
          value={mode}
          onChange={setPicked}
          render={(k, inView, step) => {
            if (k === "stats") return <StatsView q={stats} period={period} setPeriod={setPeriod} />;
            if (k === "crm") return <BoardPane step={step} board={board} seen={setBoardSeen} search={search} q={q} flag={flag} setFlag={setFlag} />;
            return <LeadList top={search} q={q} live={inView} />;
          }}
        />
      </View>
    </Page>
  );
}

/** Says once that the board's pane is drawn, so the board is asked for no sooner. */
function BoardPane({ seen, search, ...rest }: Omit<Parameters<typeof BoardView>[0], "top"> & { seen: (yes: true) => void; search: ReactNode }) {
  useEffect(() => {
    seen(true);
  }, [seen]);
  return <BoardView top={search} {...rest} />;
}
