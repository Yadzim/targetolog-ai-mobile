import { useMutation } from "@tanstack/react-query";
import { useRef, useState, type ComponentRef } from "react";
import { Image, KeyboardAvoidingView, Pressable, ScrollView, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ApiError } from "@/api/client";
import { askReset, login } from "@/api/queries";
import { session } from "@/api/session";
import { LOCALES, useI18n } from "@/i18n";
import { Icon } from "@/ui/Icon";
import { Button, Card, Field, Notice, Option, Row, Sheet, T, useErrorText } from "@/ui/kit";
import { useTheme } from "@/ui/theme";

export default function Login() {
  const { t } = useI18n();
  const { c } = useTheme();
  const { top, bottom } = useSafeAreaInsets();
  const say = useErrorText();
  const [forgot, setForgot] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const passwordField = useRef<ComponentRef<typeof TextInput>>(null);
  const [shown, setShown] = useState(false);
  const [missing, setMissing] = useState<{ email?: string; password?: string }>({});
  const enter = useMutation({ mutationFn: async (word: string) => session.set(await login(email.trim(), word)) });
  const reset = useMutation({ mutationFn: () => askReset(email.trim()) });

  // The keyboard's own key can arrive before the last letters have reached the state: it brings the text with it.
  const submit = (word = password) => {
    const bad = { ...(/^\S+@\S+\.\S+$/.test(email.trim()) ? {} : { email: t("Email manzilini yozing.") }), ...(forgot || word ? {} : { password: t("Parolni yozing.") }) };
    setMissing(bad);
    if (Object.keys(bad).length) return;
    if (forgot) reset.mutate();
    else enter.mutate(word);
  };
  const turn = () => {
    setForgot(!forgot);
    setMissing({});
    enter.reset();
    reset.reset();
  };
  const error = forgot ? reset.error : enter.error;
  const wrong = !forgot && error instanceof ApiError && (error.status === 400 || error.status === 401);

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: c.page }}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, padding: 20, paddingTop: top + 12, paddingBottom: bottom + 20, gap: 18, maxWidth: 480, width: "100%", alignSelf: "center" }}>
        <Row style={{ justifyContent: "flex-end" }}>
          <LanguagePicker />
        </Row>
        {/* The rest stands in the middle of what is left under the language. */}
        <View style={{ flexGrow: 1, justifyContent: "center", gap: 18 }}>
        <View style={{ alignItems: "center", gap: 14, paddingBottom: 6 }}>
          <Image source={require("../../assets/splash.png")} style={{ width: 72, height: 72 }} accessibilityIgnoresInvertColors />
          <View style={{ gap: 6 }}>
            <T size="title" weight={700} heading style={{ textAlign: "center" }}>
              {forgot ? t("Parolni tiklash") : "targetolog.ai"}
            </T>
            <T tone="muted" style={{ textAlign: "center" }}>
              {forgot ? t("Emailingizga yangi parol qo'yish havolasini yuboramiz.") : t("Reklama va lidlaringiz telefoningizda.")}
            </T>
          </View>
        </View>
        {error ? <Notice tone="danger" text={wrong ? t("Email yoki parol noto'g'ri.") : say(error)} /> : null}
        {forgot && reset.data ? <Notice tone="accent" text={reset.data.message || t("Havola yuborildi. Emailingizni tekshiring.")} /> : null}
        <Card style={{ gap: 14 }}>
          <Field label={t("Email")} value={email} onChangeText={x => (setEmail(x), setMissing(m => ({ ...m, email: undefined })))} error={missing.email} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" textContentType="username" returnKeyType={forgot ? "send" : "next"} submitBehavior={forgot ? "blurAndSubmit" : "submit"} onSubmitEditing={forgot ? () => submit() : () => passwordField.current?.focus()} />
          {forgot ? null : (
            <View style={{ gap: 4 }}>
              <Field ref={passwordField} label={t("Parol")} value={password} onChangeText={x => (setPassword(x), setMissing(m => ({ ...m, password: undefined })))} error={missing.password} secureTextEntry={!shown} autoCapitalize="none" autoCorrect={false} autoComplete="current-password" textContentType="password" returnKeyType="go" onSubmitEditing={e => submit(e.nativeEvent.text)} />
              <Row style={{ justifyContent: "space-between" }}>
                <Link text={shown ? t("Parolni yashirish") : t("Parolni ko'rsatish")} onPress={() => setShown(!shown)} />
                <Link text={t("Parolni unutdingizmi?")} onPress={turn} />
              </Row>
            </View>
          )}
          <Button look="primary" title={forgot ? t("Havola yuborish") : t("Kirish")} busy={enter.isPending || reset.isPending} onPress={() => submit()} />
        </Card>
        {forgot ? (
          <Link text={t("Kirishga qaytish")} onPress={turn} />
        ) : (
          <T size="sm" tone="muted" style={{ textAlign: "center", paddingHorizontal: 12 }}>
            {t("Google yoki Telegram bilan ochilgan hisobda parol bo'lmasligi mumkin: «Parolni unutdingizmi?» orqali yangisini qo'ying.")}
          </T>
        )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Link({ text, onPress }: { text: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={{ minHeight: 44, justifyContent: "center", alignItems: "center" }}>
      <T size="sm" weight={500} tone="accent">
        {text}
      </T>
    </Pressable>
  );
}

/** The language in the corner, as a sign-in page keeps it: one tap opens the three, the page reads on in the one picked. */
function LanguagePicker() {
  const { t, locale, setLocale } = useI18n();
  const { c } = useTheme();
  const [open, setOpen] = useState(false);
  const name = LOCALES.find(([k]) => k === locale)?.[1] ?? "";
  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel={`${t("Til")}: ${name}`} onPress={() => setOpen(true)} hitSlop={6} style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 6, height: 38, paddingLeft: 12, paddingRight: 10, borderRadius: 19, backgroundColor: pressed ? c.raised : c.card })}>
        <Icon name="globe" size={18} color={c.muted} />
        <T size="sm" weight={600}>
          {name}
        </T>
        <Icon name="down" size={16} color={c.muted} />
      </Pressable>
      <Sheet open={open} title={t("Til")} onClose={() => setOpen(false)}>
        {LOCALES.map(([k, label]) => (
          <Option key={k} label={label} on={k === locale} onPress={() => (setLocale(k), setOpen(false))} />
        ))}
      </Sheet>
    </>
  );
}
