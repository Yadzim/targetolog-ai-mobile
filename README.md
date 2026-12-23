# targetolog.ai — mobil ilova

Reklama va lidlarni telefondan kuzatish uchun alohida ilova (Expo / React Native, WebView yo'q).
Backend bilan to'g'ridan-to'g'ri gaplashadi: `https://api.targetolog.ai`.

Kod yozish qoidalari — [CLAUDE.md](CLAUDE.md), dizayn — [docs/DESIGN.md](docs/DESIGN.md).

## Ishga tushirish

```bash
npm install
npm run demo       # namuna ma'lumot bilan, backendsiz (istalgan email, parol: demo)
npm start          # haqiqiy API bilan
npm run check      # lint + tiplar + testlar — har o'zgarishdan keyin
npm run api:types  # frontend repodagi docs/api/openapi.json dan src/api/schema.ts ni yangilaydi
```

`react-test-renderer` faqat testlar uchun: biznes almashganda va sahifadan chiqilganda so'rov hook'lari qanday ishlashini
komponentsiz tekshirib bo'lmaydi. Ilovaga kirmaydi.

## Android APK (lokal)

JDK 17 va Android SDK kerak. `android/` papkasi generatsiya qilinadi, git'ga qo'shilmaydi.

```bash
npx expo prebuild --platform android
cd android && ./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a
```

Demo APK uchun buyruq oldiga `EXPO_PUBLIC_DEMO=1` qo'yiladi. APK ~12,5 MB: hajm sozlamalari `app.json` da
(`expo-build-properties`, `plugins/android-locales.js`), ishlatilmaydigan native kutubxonalar `package.json` → `expo.autolinking.exclude` da. Hozircha release APK debug kalit bilan imzolanadi:
sinash uchun yetadi, Google Play uchun alohida kalit kerak.

## iOS simulyator

Xcode va CocoaPods kerak. Xcode tanlanmagan bo'lsa, buyruq oldiga
`DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer` qo'yiladi.

```bash
EXPO_PUBLIC_DEMO=1 npx expo run:ios --configuration Release
```

Simulyatorda telefon ilovasi yo'q: «Qo'ng'iroq qilish» u yerda hech narsa ochmaydi, haqiqiy iPhone'da tekshiriladi.

## Tuzilma

| Joy | Nima |
|---|---|
| `src/app` | ekranlar (expo-router): kirish, Asosiy, Reklama, Sotuv, Profil, kampaniya, lid, CRM kartasi, biznes, tarif |
| `src/parts` | Sotuv bo'limlari (Statistika, CRM doskasi, Lidlar) va tarif bo'laklari |
| `src/api` | so'rovlar, sessiya (refresh token — SecureStore), biznes tanlash, API tiplari |
| `src/ui` | mavzu ranglari va umumiy komponentlar — qoidalari [docs/DESIGN.md](docs/DESIGN.md) da |
| `src/i18n` | o'zbekcha matn — kalit; `ru.ts` va `en.ts` da tarjima yetishmasa, tip tekshiruvi o'tmaydi |
| `src/demo` | namuna biznes; oddiy build'ga kirmaydi |
| `plugins` | Android loyihasini sozlaydigan expo plaginlari |

## Birinchi versiyada yo'q

- Reklama yaratish va ro'yxatdan o'tish — saytda.
- Google / Telegram / Apple bilan kirish, yangi lid haqida push — backendda endpoint kerak. Bosqichlar: [docs/PLAN.md](docs/PLAN.md).
