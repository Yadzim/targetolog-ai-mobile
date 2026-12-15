import { translate } from "@/i18n";
import { en } from "@/i18n/en";
import { ru } from "@/i18n/ru";
import { dueChoices } from "./due";
import { dueOf, formatDay, formatMoment, formatMoney, formatNumber, formatPhone, minorMoney } from "./format";

jest.mock("@react-native-async-storage/async-storage", () => require("@react-native-async-storage/async-storage/jest/async-storage-mock"));

test("numbers and money", () => {
  expect(formatNumber(1234567, "uz")).toBe("1 234 567");
  expect(formatNumber(-1234.5, "en", 1)).toBe("−1,234.5");
  expect(formatMoney({ minor: 3323, currency: "USD", exponent: 2 }, "uz")).toBe("33,23 USD");
  expect(formatMoney(minorMoney(120_000_000, "UZS"), "ru")).toBe("1 200 000 UZS");
  expect(formatMoney(minorMoney(500, "JPY"), "en")).toBe("500 JPY");
});

test("dates and phones", () => {
  const now = new Date(2026, 11, 13, 12);
  expect(formatMoment(new Date(2026, 11, 13, 9, 5), "uz", now)).toBe("09:05");
  expect(formatMoment(new Date(2026, 9, 14, 9, 5), "uz", now)).toBe("14 oktabr, 09:05");
  expect(formatDay("2025-01-02", "ru", now)).toBe("2 января 2025");
  expect(formatDay("", "uz", now)).toBe("—");
  expect(formatPhone("+998901234567")).toBe("+998 90 123 45 67");
  expect(formatPhone("+77011234567")).toBe("+77011234567");
});

test("what is due", () => {
  const now = new Date(2026, 11, 13, 12);
  expect(dueOf(new Date(2026, 11, 13, 11).toISOString(), null, now)).toBe("late");
  expect(dueOf(new Date(2026, 11, 13, 18).toISOString(), null, now)).toBe("today");
  expect(dueOf(new Date(2026, 11, 14, 8).toISOString(), null, now)).toBe("later");
  expect(dueOf(new Date(2026, 11, 13, 11).toISOString(), now.toISOString(), now)).toBeNull();
  expect(dueChoices(now).map(x => x.word)).toContain("Bugun kechqurun");
  expect(dueChoices(new Date(2026, 11, 13, 19)).map(x => x.word)).not.toContain("Bugun kechqurun");
});

test("every translation keeps the source's blanks", () => {
  const blanks = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();
  for (const k of Object.keys(ru) as (keyof typeof ru)[]) {
    expect([k, blanks(ru[k])]).toEqual([k, blanks(k)]);
    expect([k, blanks(en[k])]).toEqual([k, blanks(k)]);
  }
  expect(translate("ru", "{n} kun", { n: 7 })).toBe("7 дней");
});
