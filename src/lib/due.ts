import type { Msg } from "@/i18n";

/** When to come back to a lead, in one tap. Times already behind are not offered. */
export function dueChoices(now: Date): { word: Msg; n?: number; at: Date }[] {
  const on = (days: number, hour: number) => {
    const d = new Date(now);
    d.setDate(d.getDate() + days);
    d.setHours(hour, 0, 0, 0);
    return d;
  };
  const inHours = (h: number) => new Date(now.getTime() + h * 3_600_000);
  return [
    { word: "{n} soatdan keyin" as const, n: 1, at: inHours(1) },
    { word: "Bugun kechqurun" as const, at: on(0, 18) },
    { word: "Ertaga ertalab" as const, at: on(1, 10) },
    { word: "Ertaga tushdan keyin" as const, at: on(1, 15) },
    { word: "{n} kundan keyin" as const, n: 3, at: on(3, 10) },
    { word: "Bir haftadan keyin" as const, at: on(7, 10) },
  ]
    .filter(x => x.at > now)
    .sort((a, b) => a.at.getTime() - b.at.getTime());
}
