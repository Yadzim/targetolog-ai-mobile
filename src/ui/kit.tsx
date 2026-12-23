import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { ActivityIndicator, Animated, Easing, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type StyleProp, type TextStyle, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ApiError } from "@/api/client";
import { useI18n } from "@/i18n";
import { formatPhone, initials } from "@/lib/format";
import { Icon, type IconName } from "./Icon";
import { PEOPLE, R, TILE, useTheme, type Colors } from "./theme";

/* The few parts every screen is made of. A part used once lives in its screen. The rules behind them: theme.tsx. */

const SIZES = { xs: [13, 17], sm: [14, 19], md: [16, 21], lg: [18, 24], num: [20, 25], xl: [24, 30], title: [32, 38], hero: [40, 46] } as const;
export type Tone = "ink" | "muted" | "faint" | "accent" | "ok" | "warn" | "danger" | "ctaFg";

/** `fit` shrinks a figure that would not stand on its line: a sum is never cut short. */
export function T({ size = "md", tone = "ink", weight = 400, lines, fit, style, children, heading, selectable }: { size?: keyof typeof SIZES; tone?: Tone; weight?: 400 | 500 | 600 | 700; lines?: number; fit?: boolean; style?: StyleProp<TextStyle>; children: ReactNode; heading?: boolean; selectable?: boolean }) {
  const { c } = useTheme();
  const [fontSize, lineHeight] = SIZES[size];
  return (
    <Text numberOfLines={fit ? 1 : lines} adjustsFontSizeToFit={fit} minimumFontScale={fit ? 0.6 : undefined} selectable={selectable} accessibilityRole={heading ? "header" : undefined} maxFontSizeMultiplier={1.4} style={[{ color: c[tone], fontWeight: weight, fontSize, lineHeight }, style]}>
      {children}
    </Text>
  );
}

/** A figure that is read first: the number large, its currency small beside it. */
export function Amount({ text, size = "xl", tone }: { text: string; size?: "num" | "xl" | "title" | "hero"; tone?: Tone }) {
  const [, number = text, unit = ""] = /^(.*\d.*?)\s([A-Z]{3})$/.exec(text) ?? [];
  return (
    <T size={size} weight={700} tone={tone} fit>
      {number}
      {unit ? <Text style={{ fontSize: SIZES[size][0] * 0.55, fontWeight: "600" }}>{` ${unit}`}</Text> : null}
    </T>
  );
}

/** The hairline that parts the figures from what they are of. */
export const Rule = () => {
  const { c } = useTheme();
  return <View style={{ height: 1, backgroundColor: c.line }} />;
};

export const Row = ({ children, style, gap = 8 }: { children: ReactNode; style?: StyleProp<ViewStyle>; gap?: number }) => <View style={[{ flexDirection: "row", alignItems: "center", gap }, style]}>{children}</View>;

/* ---------------- surfaces ---------------- */

/** The room a button beside a card or a line takes on its right: the words inside keep this much free. */
export const ASIDE = 64;
export function Card({ children, style, onPress, label, aside }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; label?: string; aside?: ReactNode }) {
  const { c } = useTheme();
  const box: ViewStyle = { backgroundColor: c.card, borderRadius: R.card, padding: 18, gap: 10 };
  if (!onPress) return <View style={[box, style]}>{children}</View>;
  return (
    <View>
      <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [box, pressed && { backgroundColor: c.raised }, style]}>
        {children}
      </Pressable>
      {/* Beside the card, not inside it: a screen reader takes a pressable whole and would never reach a button within. */}
      {aside ? <View style={{ position: "absolute", top: 16, right: 16 }}>{aside}</View> : null}
    </View>
  );
}

/** What stands over a group, on the page itself. */
export function Head({ title, more }: { title: string; more?: () => void }) {
  const { t } = useI18n();
  return (
    <Row style={{ justifyContent: "space-between", paddingHorizontal: 8, paddingTop: 10 }}>
      <T size="lg" weight={700} heading style={{ flexShrink: 1 }}>
        {title}
      </T>
      {more ? (
        <Pressable accessibilityRole="button" accessibilityLabel={`${title}: ${t("Hammasi")}`} onPress={more} hitSlop={14}>
          <T size="sm" weight={600} tone="accent">
            {t("Hammasi")}
          </T>
        </Pressable>
      ) : null}
    </Row>
  );
}

/** Lines that belong together, drawn as one surface. */
export const Group = ({ children }: { children: ReactNode }) => <View>{children}</View>;

/** One line of a group. It rounds its own corners, so a long list is one surface too without clipping anything. */
export function Line({ left, inset = 18, title, sub, right, opens, tone, first, last, label, selected, disabled, onPress, aside, children }: {
  left?: ReactNode; /** Where the hairline under the line starts: under the words, past the picture. */ inset?: number;
  title: string; sub?: string; right?: string; opens?: boolean; tone?: Tone; first?: boolean; last?: boolean; label?: string; selected?: boolean; disabled?: boolean;
  onPress?: () => void; aside?: ReactNode; children?: ReactNode;
}) {
  const { c } = useTheme();
  const corner: ViewStyle = { borderTopLeftRadius: first ? R.card : 0, borderTopRightRadius: first ? R.card : 0, borderBottomLeftRadius: last ? R.card : 0, borderBottomRightRadius: last ? R.card : 0 };
  return (
    <View>
      <Pressable
        accessible={!!onPress}
        accessibilityRole={onPress ? "button" : undefined}
        accessibilityLabel={label}
        accessibilityState={onPress ? { selected, disabled: !!disabled } : undefined}
        disabled={!onPress || disabled}
        onPress={onPress}
        style={({ pressed }) => [styles.line, corner, { backgroundColor: pressed ? c.raised : c.card, paddingRight: aside ? ASIDE + 8 : 18 }]}
      >
        {left}
        {/* Beside a plain value the name keeps its whole word and the value gives way. */}
        <View style={right && !sub ? { flexGrow: 1, flexShrink: 0, maxWidth: "60%" } : { flex: 1, gap: 2 }}>
          <T weight={sub || children ? 600 : 400} tone={disabled ? "muted" : (tone ?? "ink")} lines={2}>
            {title}
          </T>
          {sub ? (
            <T size="sm" tone="muted" lines={1}>
              {sub}
            </T>
          ) : null}
          {children}
        </View>
        {right ? (
          <T size={sub ? "sm" : "md"} weight={sub ? 600 : 400} tone={sub ? "ink" : "muted"} lines={1} style={sub ? { maxWidth: "48%" } : { flexShrink: 1, marginLeft: "auto" }}>
            {right}
          </T>
        ) : null}
        {selected ? <Icon name="check" size={20} color={c.accent} /> : opens && !disabled ? (
          <View style={{ flexShrink: 0 }}>
            <Icon name="right" size={16} color={c.faint} />
          </View>
        ) : null}
      </Pressable>
      {aside ? <View pointerEvents="box-none" style={{ position: "absolute", top: 0, bottom: 0, right: 16, justifyContent: "center" }}>{aside}</View> : null}
      {last ? null : <View pointerEvents="none" style={{ position: "absolute", left: inset, right: 18, bottom: 0, height: StyleSheet.hairlineWidth, backgroundColor: c.line }} />}
    </View>
  );
}

/** The coloured square a settings line wears on both phones. */
export function Tile({ icon, fill }: { icon: IconName; fill: keyof typeof TILE }) {
  return (
    <View style={{ width: 32, height: 32, borderRadius: 10, backgroundColor: TILE[fill], alignItems: "center", justifyContent: "center" }}>
      <Icon name={icon} size={18} color="#FFFFFF" />
    </View>
  );
}

export function Person({ name, size = 44, fresh }: { /** Empty for someone who left only a number. */ name: string; size?: number; fresh?: boolean }) {
  const { c, dark } = useTheme();
  const { t } = useI18n();
  let n = 0;
  for (const ch of name) n = (n * 31 + ch.charCodeAt(0)) % 997;
  const colours = PEOPLE[dark ? "dark" : "light"];
  const [bg, fg] = name ? (colours[n % colours.length] ?? colours[0]) : [c.raised, c.muted];
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: bg, alignItems: "center", justifyContent: "center" }}>
      {name ? <Text maxFontSizeMultiplier={1} style={{ color: fg, fontWeight: "600", fontSize: size * 0.36 }}>{initials(name)}</Text> : <Icon name="users" size={size * 0.46} color={fg} />}
      {fresh ? <View accessibilityLabel={t("Yangi")} style={{ position: "absolute", top: 0, right: 0, width: 12, height: 12, borderRadius: 6, backgroundColor: c.cta, borderWidth: 2, borderColor: c.card }} /> : null}
    </View>
  );
}

/** Who a person's page is about, as the phone's own contact card opens. `title` is what stands for a missing name. */
export function Contact({ name, title, phone, when, children }: { name: string; title: string; phone?: string | null; when: string; children?: ReactNode }) {
  return (
    <View style={{ alignItems: "center", gap: 12, paddingBottom: 6 }}>
      <Person name={name} size={84} />
      <View style={{ gap: 2 }}>
        <T size="xl" weight={700} heading style={{ textAlign: "center" }}>
          {title}
        </T>
        {phone ? (
          <T tone="muted" selectable style={{ textAlign: "center" }}>
            {formatPhone(phone)}
          </T>
        ) : null}
      </View>
      <Row gap={6} style={{ flexWrap: "wrap", justifyContent: "center" }}>
        {children}
        <T size="xs" tone="muted">
          {when}
        </T>
      </Row>
    </View>
  );
}

/* ---------------- controls ---------------- */

type Look = "primary" | "plain" | "tint" | "ok" | "danger";
const lookOf = (c: Colors, look: Look) =>
  ({
    primary: [c.cta, c.ctaFg],
    plain: [c.raised, c.ink],
    tint: [c.tint, c.accent],
    ok: [c.okBg, c.ok],
    danger: [c.dangerBg, c.danger],
  })[look] as [string, string];

export function Button({ title, onPress, look = "plain", icon, busy, disabled, style, label, small }: { /** A button beside a line of text, not one under a form. */ small?: boolean; title?: string; onPress: () => void; look?: Look; icon?: IconName; busy?: boolean; disabled?: boolean; style?: StyleProp<ViewStyle>; label?: string }) {
  const { c } = useTheme();
  const [bg, fg] = lookOf(c, look);
  const off = disabled || busy;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label ?? title}
      accessibilityState={{ disabled: !!off, busy: !!busy }}
      disabled={off}
      onPress={onPress}
      style={({ pressed }) => [styles.button, { backgroundColor: bg, opacity: disabled ? 0.45 : pressed ? 0.7 : 1 }, title ? { minHeight: small ? 36 : 50, paddingHorizontal: small ? 12 : 14, gap: small ? 6 : 8 } : { width: 46, height: 46 }, style]}
      hitSlop={small ? 6 : undefined}
    >
      {busy ? <ActivityIndicator color={fg} /> : icon ? <Icon name={icon} size={small ? 16 : 20} color={fg} /> : null}
      {title && !busy ? (
        <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} maxFontSizeMultiplier={1.3} style={{ color: fg, fontWeight: "600", fontSize: small ? 14 : 16, flexShrink: 1 }}>
          {title}
        </Text>
      ) : null}
    </Pressable>
  );
}

/** One of the few things to do with a person, side by side as the phone's own contact card has them. */
export function Action({ title, icon, look = "plain", busy, disabled, label, onPress }: { title: string; icon: IconName; look?: "primary" | "plain"; busy?: boolean; disabled?: boolean; label?: string; onPress: () => void }) {
  const { c } = useTheme();
  const main = look === "primary";
  const fg = main ? c.ctaFg : c.accent;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label ?? title}
      accessibilityState={{ disabled: !!(disabled || busy), busy: !!busy }}
      disabled={disabled || busy}
      onPress={onPress}
      style={({ pressed }) => ({ flex: 1, minHeight: 72, borderRadius: 22, paddingHorizontal: 4, paddingVertical: 10, gap: 6, alignItems: "center", justifyContent: "center", backgroundColor: main ? c.cta : c.card, opacity: disabled ? 0.45 : pressed ? 0.7 : 1 })}
    >
      {busy ? <ActivityIndicator color={fg} /> : <Icon name={icon} size={22} color={fg} />}
      <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} maxFontSizeMultiplier={1.2} style={{ color: main ? c.ctaFg : c.ink, fontWeight: "500", fontSize: 13 }}>
        {title}
      </Text>
    </Pressable>
  );
}

/** Two to four views of the same thing. The thumb slides on the phone's own side, not in script. */
export function Segments<K extends string>({ items, value, onChange }: { items: { key: K; label: string }[]; value: K; onChange: (k: K) => void }) {
  const { c } = useTheme();
  const [width, setWidth] = useState(0);
  const at = Math.max(0, items.findIndex(i => i.key === value));
  const step = width ? (width - 6) / items.length : 0;
  const [x] = useState(() => new Animated.Value(0));
  const placed = useRef(0);
  useEffect(() => {
    if (!step) return;
    // The first place, and a new width, are taken at once; only a choice slides.
    if (placed.current !== step) x.setValue(at * step);
    else Animated.timing(x, { toValue: at * step, duration: 180, useNativeDriver: true }).start();
    placed.current = step;
  }, [at, step, x]);
  return (
    <View accessibilityRole="tablist" onLayout={e => setWidth(e.nativeEvent.layout.width)} style={{ flexDirection: "row", height: 44, borderRadius: 22, backgroundColor: c.track, padding: 3 }}>
      {step ? <Animated.View style={{ position: "absolute", top: 3, left: 3, height: 38, width: step, borderRadius: 19, backgroundColor: c.thumb, transform: [{ translateX: x }] }} /> : null}
      {items.map(i => (
        <Pressable key={i.key} accessibilityRole="tab" accessibilityState={{ selected: i.key === value }} onPress={() => onChange(i.key)} style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 6 }}>
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} maxFontSizeMultiplier={1.2} style={{ color: i.key === value ? c.ink : c.muted, fontWeight: i.key === value ? "600" : "500", fontSize: 14 }}>
            {i.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

/** A filter out of many. The row scrolls sideways when the words are long. */
export function Chips<K extends string>({ items, value, onChange, inset }: { items: { key: K; label: string; count?: number; dot?: string; alert?: boolean }[]; value: K; onChange: (k: K) => void; /** Inside a card: the row keeps to the card instead of running to the screen's edges. */ inset?: boolean }) {
  const { c } = useTheme();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, marginHorizontal: inset ? 0 : -16 }} contentContainerStyle={{ gap: 8, paddingHorizontal: inset ? 0 : 16 }} accessibilityRole="tablist">
      {items.map(i => {
        const on = i.key === value;
        return (
          <Pressable
            key={i.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(i.key)}
            // The chip is drawn 38 high; the finger still gets its 44.
            hitSlop={{ top: 3, bottom: 3 }}
            style={[styles.chip, { backgroundColor: on ? c.ink : inset ? c.raised : c.card }]}
          >
            {i.dot ? <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: i.dot }} /> : null}
            <T size="sm" weight={600} style={on ? { color: c.page } : undefined}>
              {i.label}
            </T>
            {i.count !== undefined ? (
              <T size="sm" weight={500} tone={i.alert && i.count > 0 ? "danger" : "muted"} style={on ? { color: c.page, opacity: 0.75 } : undefined}>
                {i.count}
              </T>
            ) : null}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export function Badge({ text, tone = "muted" }: { text: string; tone?: "ok" | "warn" | "danger" | "muted" | "accent" }) {
  const { c } = useTheme();
  const bg = { ok: c.okBg, warn: c.warnBg, danger: c.dangerBg, muted: c.raised, accent: c.tint }[tone];
  return (
    <View style={{ backgroundColor: bg, borderRadius: R.pill, paddingHorizontal: 10, paddingVertical: 3, alignSelf: "flex-start", flexShrink: 1 }}>
      <T size="xs" weight={600} tone={tone} lines={1}>
        {text}
      </T>
    </View>
  );
}

export function Notice({ text, tone = "warn", icon = "alert", children }: { text: string; icon?: IconName; tone?: "warn" | "danger" | "accent"; children?: ReactNode }) {
  const { c } = useTheme();
  const bg = { warn: c.warnBg, danger: c.dangerBg, accent: c.tint }[tone];
  return (
    <View accessibilityRole="alert" style={{ backgroundColor: bg, borderRadius: R.card, padding: 16, gap: 12 }}>
      <Row gap={10} style={{ alignItems: "flex-start" }}>
        <Icon name={icon} size={20} color={c[tone]} />
        <T size="sm" weight={500} style={{ flex: 1 }}>
          {text}
        </T>
      </Row>
      {children}
    </View>
  );
}

export function Field({ label, error, ...p }: ComponentProps<typeof TextInput> & { label: string; error?: string | null }) {
  const { c } = useTheme();
  return (
    <View style={{ gap: 6 }}>
      <T size="sm" weight={500} tone="muted" style={{ paddingLeft: 4 }}>
        {label}
      </T>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={c.faint}
        selectionColor={c.cta}
        {...p}
        // The border is always there, unseen until something is wrong: nothing jumps when it shows.
        style={[{ minHeight: 52, borderWidth: 1.5, borderRadius: R.ctl, borderColor: error ? c.danger : c.raised, backgroundColor: c.raised, color: c.ink, paddingHorizontal: 14, paddingVertical: 12, fontSize: 17 }, p.style]}
      />
      {error ? (
        <T size="sm" tone="danger" style={{ paddingLeft: 4 }}>
          {error}
        </T>
      ) : null}
    </View>
  );
}

export function Search({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  const { c } = useTheme();
  const { t } = useI18n();
  return (
    <Row style={{ backgroundColor: c.card, borderRadius: 24, paddingLeft: 16, height: 48 }}>
      <Icon name="search" size={20} color={c.faint} />
      <TextInput accessibilityLabel={placeholder} placeholder={placeholder} placeholderTextColor={c.faint} selectionColor={c.cta} value={value} onChangeText={onChange} autoCorrect={false} autoCapitalize="none" returnKeyType="search" style={{ flex: 1, height: 48, color: c.ink, fontSize: 16, paddingVertical: 0, minWidth: 0 }} />
      {value ? (
        <Pressable accessibilityRole="button" accessibilityLabel={t("Tozalash")} onPress={() => onChange("")} style={{ width: 48, height: 48, alignItems: "center", justifyContent: "center" }}>
          <Icon name="x" size={18} color={c.muted} />
        </Pressable>
      ) : null}
    </Row>
  );
}

/* ---------------- the states of a screen ---------------- */

export function Skeleton({ rows = 4, height = 84 }: { rows?: number; height?: number }) {
  const { c } = useTheme();
  const [pulse] = useState(() => new Animated.Value(1));
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([Animated.timing(pulse, { toValue: 0.5, duration: 700, useNativeDriver: true }), Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true })]));
    loop.start();
    return () => loop.stop();
  }, [pulse]);
  const { t } = useI18n();
  return (
    <View accessible accessibilityLabel={t("Yuklanmoqda")} style={{ gap: 12 }}>
      {Array.from({ length: rows }, (_, i) => (
        <Animated.View key={i} style={{ height, borderRadius: R.card, backgroundColor: c.track, opacity: pulse }} />
      ))}
    </View>
  );
}

export function Empty({ icon, title, text, children }: { icon: IconName; title: string; text?: string; children?: ReactNode }) {
  const { c } = useTheme();
  return (
    <View style={{ alignItems: "center", paddingVertical: 48, paddingHorizontal: 24, gap: 10 }}>
      <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: c.track, alignItems: "center", justifyContent: "center" }}>
        <Icon name={icon} size={28} color={c.muted} />
      </View>
      <T size="lg" weight={600} style={{ textAlign: "center" }}>
        {title}
      </T>
      {text ? (
        <T tone="muted" style={{ textAlign: "center" }}>
          {text}
        </T>
      ) : null}
      {children}
    </View>
  );
}

/** The sentence for a failed call: the backend's own, else what to do about it. */
export function useErrorText() {
  const { t } = useI18n();
  return useCallback(
    (e: unknown): string => {
      if (!(e instanceof ApiError)) return t("Nimadir xato ketdi. Qayta urinib ko'ring.");
      if (e.status === 0) return t("Internet yo'q yoki server javob bermadi. Qayta urinib ko'ring.");
      if (e.message) return e.message;
      if (e.code === "unconfirmed") return t("Reklama tarmog'i hali tasdiqlamadi. Birozdan keyin reklama holatini tekshiring.");
      if (e.code === "crm_seat") return t("CRM'da sizga joy ajratilmagan. Egasiga ayting.");
      if (e.code === "crm_password") return t("Avval targetolog.ai saytida CRM parolingizni almashtiring.");
      if (e.code === "crm_off" || e.code === "crm_soon") return t("CRM hozir o'chirilgan.");
      if (e.code === "crm_no_pair" || e.code === "crm_closed" || e.status === 403) return t("Bu bo'limga ruxsatingiz yo'q.");
      return t("Nimadir xato ketdi. Qayta urinib ko'ring.");
    },
    [t],
  );
}
export function Failed({ error, retry }: { error: unknown; retry: () => void }) {
  const { t } = useI18n();
  const say = useErrorText();
  return (
    <Empty icon="alert" title={t("Ochilmadi")} text={say(error)}>
      <Button look="tint" title={t("Qayta urinish")} icon="refresh" onPress={retry} style={{ marginTop: 6, paddingHorizontal: 22 }} />
    </Empty>
  );
}

/* ---------------- sheet ---------------- */

/** A question over the page. It floats clear of the edges, near the thumb, as both phones ask theirs. */
export function Sheet({ open, title, onClose, children }: { open: boolean; title: string; onClose: () => void; children: ReactNode }) {
  const { c } = useTheme();
  const { t } = useI18n();
  const { bottom } = useSafeAreaInsets();
  const [rise] = useState(() => new Animated.Value(60));
  useEffect(() => {
    if (open) rise.setValue(60);
  }, [open, rise]);
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose} onShow={() => Animated.timing(rise, { toValue: 0, duration: 200, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start()} statusBarTranslucent navigationBarTranslucent>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1, justifyContent: "flex-end" }}>
        <Pressable accessibilityRole="button" accessibilityLabel={t("Yopish")} onPress={onClose} style={[StyleSheet.absoluteFill, { backgroundColor: c.scrim }]} />
        <Animated.View style={{ backgroundColor: c.card, borderRadius: R.sheet, margin: 8, marginBottom: Platform.OS === "ios" ? 8 : bottom + 8, maxHeight: "85%", transform: [{ translateY: rise }] }}>
          <Row style={{ paddingLeft: 22, paddingRight: 12, paddingTop: 12 }}>
            <T size="lg" weight={700} heading style={{ flex: 1 }}>
              {title}
            </T>
            <Pressable accessibilityRole="button" accessibilityLabel={t("Yopish")} onPress={onClose} style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}>
              <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: c.raised, alignItems: "center", justifyContent: "center" }}>
                <Icon name="x" size={16} color={c.muted} />
              </View>
            </Pressable>
          </Row>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, paddingTop: 8, gap: 14 }}>
            {children}
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/** One of a list to pick from, inside a sheet. */
export function Option({ label, note, children, on, dot, disabled, onPress }: { label: string; note?: string; children?: ReactNode; on?: boolean; dot?: string; disabled?: boolean; onPress: () => void }) {
  const { c } = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: !!on, disabled: !!disabled }} disabled={disabled} onPress={onPress} style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 12, minHeight: 52, paddingHorizontal: 14, marginHorizontal: -8, borderRadius: R.ctl, backgroundColor: on ? c.tint : pressed ? c.raised : "transparent", opacity: disabled ? 0.45 : 1 })}>
      {dot ? <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: dot }} /> : null}
      <View style={{ flex: 1, paddingVertical: 7 }}>
        <T weight={on ? 600 : 500}>{label}</T>
        {note ? (
          <T size="sm" tone="muted">
            {note}
          </T>
        ) : null}
        {children}
      </View>
      {on ? <Icon name="check" size={20} color={c.accent} /> : null}
    </Pressable>
  );
}

/* ---------------- toast ---------------- */

const ToastCtx = createContext<(text: string, tone?: "ok" | "danger") => void>(() => undefined);
export const useToast = () => useContext(ToastCtx);
export function ToastProvider({ children }: { children: ReactNode }) {
  const { c } = useTheme();
  const { bottom } = useSafeAreaInsets();
  const [said, setSaid] = useState<{ text: string; tone: "ok" | "danger" } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const say = useCallback((text: string, tone: "ok" | "danger" = "ok") => {
    if (timer.current) clearTimeout(timer.current);
    setSaid({ text, tone });
    // A refusal is read, a confirmation only noticed.
    timer.current = setTimeout(() => setSaid(null), tone === "danger" ? 6000 : 2500);
  }, []);
  return (
    <ToastCtx.Provider value={useMemo(() => say, [say])}>
      {children}
      {said ? (
        <View pointerEvents="none" style={{ position: "absolute", left: 16, right: 16, bottom: bottom + BAR + 24, alignItems: "center" }}>
          <View accessibilityRole="alert" accessibilityLiveRegion="polite" style={{ backgroundColor: c.ink, borderRadius: 24, paddingHorizontal: 18, paddingVertical: 13, maxWidth: 480, flexDirection: "row", gap: 8, alignItems: "center" }}>
            <Icon name={said.tone === "ok" ? "check" : "alert"} size={18} color={c.page} />
            <Text style={{ color: c.page, fontWeight: "600", fontSize: 14, lineHeight: 20, flexShrink: 1 }}>{said.text}</Text>
          </View>
        </View>
      ) : null}
    </ToastCtx.Provider>
  );
}

/* ---------------- page ---------------- */

/** How high the app's own bar stands on Android: less, and a tab inside its padding and border is under 44 to press.
    iOS draws its bar itself and tells the list about it. */
export const BAR = 56;
const ios = Platform.OS === "ios";

/** Where a list stands: a tab of its own (its title scrolls with it), a page opened over the tabs (the phone's header
    above it, no bar below), or a pane of a tab whose header stays put above it. */
export type Place = "tab" | "inner" | "pane";

/** What a list needs to run under the status bar and the tab bar, and still stop clear of both. */
export function usePage(place: Place = "tab") {
  const { top, bottom } = useSafeAreaInsets();
  // In a pane iOS has already counted its tab bar into the safe area; the Android bar is this app's own.
  const end = place === "inner" ? bottom + 24 : place === "pane" ? (ios ? bottom + 16 : bottom + BAR + 36) : ios ? 24 : bottom + BAR + 36;
  return {
    list: { contentInsetAdjustmentBehavior: place === "pane" ? ("never" as const) : ("automatic" as const), keyboardShouldPersistTaps: "handled" as const, keyboardDismissMode: "on-drag" as const },
    room: { paddingHorizontal: 16, paddingTop: place === "inner" ? 8 : place === "pane" ? 2 : ios ? 12 : top + 20, paddingBottom: ios && place === "tab" ? 24 : end },
    /** Where the pull-to-refresh wheel comes out on Android. */
    wheel: ios || place !== "tab" ? undefined : top + 8,
  };
}

/** A tab. Its title is the top of its list and leaves with it: nothing is measured or moved while the finger scrolls. */
export function Page({ children }: { children: ReactNode }) {
  const { c } = useTheme();
  const { top } = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: c.page }}>
      {children}
      <View pointerEvents="none" style={{ position: "absolute", top: 0, left: 0, right: 0, height: top, backgroundColor: c.page }} />
    </View>
  );
}

export function Title({ title, sub }: { title: string; sub?: string }) {
  return (
    <View style={{ paddingHorizontal: 8, paddingBottom: 6, gap: 2 }}>
      <T size="title" weight={700} heading lines={2}>
        {title}
      </T>
      {sub ? (
        <T size="sm" tone="muted" lines={1}>
          {sub}
        </T>
      ) : null}
    </View>
  );
}

/** A label with its value, as the lead's and the advert's facts are listed. */
export function Fact({ label, value }: { label: string; value: string }) {
  return (
    <Row gap={12} style={{ alignItems: "flex-start", justifyContent: "space-between" }}>
      <T size="sm" tone="muted" style={{ flexShrink: 1, maxWidth: "45%" }}>
        {label}
      </T>
      <T size="sm" style={{ flex: 1, textAlign: "right" }} selectable>
        {value}
      </T>
    </Row>
  );
}

const styles = StyleSheet.create({
  button: { borderRadius: R.pill, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  chip: { height: 38, borderRadius: 19, paddingHorizontal: 15, flexDirection: "row", alignItems: "center", gap: 7 },
  line: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 58, paddingLeft: 18, paddingVertical: 10 },
});
