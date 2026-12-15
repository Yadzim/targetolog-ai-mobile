import type { IconName } from "./Icon";

/** One tab, as both bars are told of it. */
export interface TabSpec {
  name: "index" | "ads" | "leads" | "more";
  title: string;
  icon: IconName;
  /** A person without the right does not see the tab at all. */
  open: boolean;
}
