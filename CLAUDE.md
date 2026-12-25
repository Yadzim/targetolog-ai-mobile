# targetolog.ai mobil — kod yozish qoidalari

Ilova nima va qanday ishga tushadi — [README.md](README.md). Qanday ko'rinadi — [docs/DESIGN.md](docs/DESIGN.md): har yangi
ekran va o'zgarish shu qoidalarga mos bo'ladi. Bu fayl — kod qanday yoziladi.

Talab: senior darajadagi toza kod, va **tezlik birinchi o'rinda**. Ikki yechimdan telefonga yengili tanlanadi; sekinroq
yo'l faqat nega kerakligi izohda yozilgan bo'lsa olinadi.

## Buyruqlar

```bash
npm run demo        # backendsiz, namuna ma'lumot bilan (parol: demo)
npm run check       # lint (0 ogohlantirish) + tiplar + testlar — har o'zgarishdan keyin
npm run api:types -- ../../frontend/targetolog-ai-frontend/docs/api/openapi.json   # API tiplari
```

## Tuzilma

| Joy | Nima | Qoida |
|---|---|---|
| `src/app` | ekranlar (expo-router) | fayl faqat ekranni eksport qiladi; yordamchisi `src/parts` yoki `src/ui` da |
| `src/parts` | bitta ekranning katta bo'laklari (Statistika, CRM doskasi, lidlar ro'yxati, tarif) | |
| `src/ui` | dizayn tokenlari, umumiy komponentlar | `src/api` dan import qilmaydi, `SwitchAd`/`BusinessHeader` kabi ma'lumotli bo'laklardan tashqari |
| `src/api` | so'rovlar, sessiya, biznes tanlash, tiplar (`schema.ts` — generatsiya) | ekran `fetch` chaqirmaydi, faqat shu hook'lar |
| `src/i18n` | o'zbekcha — kalit, `ru.ts`/`en.ts` — tarjima | |
| `plugins` | Android loyihasini sozlaydigan expo plaginlari | `app.json` hal qila olmagan narsagina |
| `src/demo` | namuna backend | javob shakli haqiqiy backend bilan bir xil |

## Kod uslubi

- TypeScript strict; `any` va `as unknown as` yo'q (demo ma'lumotdan tashqari). Backend shakli `S<"Schema">` dan
  olinadi; schemada yo'q javob uchun tip `queries.ts` da qo'lda yoziladi va izohda qayerdan olingani aytiladi.
- Komponent bitta ishni qiladi. 200 qatordan oshgan ekran bo'laklarga bo'linadi.
- Izoh inglizcha va **nega** shundayligini aytadi, nima qilinayotganini emas.
- Effect tanasi doim jingalak qavsda. Effect ichida `setState` yo'q — holat render paytida hisoblanadi.
- Hamma rang `useTheme().c` dan, o'lcham `R`, `SIZES` va `docs/DESIGN.md` dagi qiymatlardan.
- Matn faqat `t("…")` orqali; yangi jumla uchala tilga yoziladi.
- Har o'zgarish uchun mavjud komponentdan foydalaniladi; ikkinchi marta kerak bo'lgan narsa `src/ui` ga chiqariladi.

## Tezlik

- **Ro'yxat** — `FlatList`, `ScrollView` ichida `map` emas (o'nta qatordan ko'p bo'lsa). `keyExtractor` barqaror id.
- **Qayta chizish.** Ro'yxat qatoriga yangi obyekt yoki funksiya har renderda berilmaydi, agar u qatorni qayta
  chizdirsa. Og'ir hisob `useMemo` da, faqat o'lchab ko'rilgandan keyin.
- **So'rovlar.** Har kalit biznes bo'yicha ajralgan (`useScope`). Ko'rinmayotgan ekran o'zi so'ramaydi:
  `enabled` va `refetchInterval` ko'rinish holatiga bog'langan (`Pager` → `inView`). Davr almashganda eski javob
  turadi, boshqa biznesnikidan tashqari (`keepWithin`). So'rov kalitidagi biznes nomidan yuboriladi (`scope`). O'zgarmaydigan narsa (reklama rasmlari) `staleTime` bilan saqlanadi.
- **Chizish.** Grafik — bitta `Path`, ustun boshiga element emas. Ikonka SVG'si bir marta o'qiladi va keshlanadi.
  Rasm `Image` bilan, kerakli o'lchamda.
- **Animatsiya** — faqat `transform`/`opacity`, `useNativeDriver: true`. JS'da har kadr hisoblanadigan animatsiya
  yo'q. Surish va varaqlash — tizimning `ScrollView` (`pagingEnabled`), qo'shimcha kutubxona emas.
- **Kutubxona.** Yangi paket faqat mavjud vosita yetmasa qo'shiladi va README da sababi yoziladi. Blur, Lottie,
  og'ir grafik kutubxonalari ishlatilmaydi.
- **Ilova hajmi.** Android APK hozir ~12,5 MB (faqat arm64). Release'da R8 va resurs qisqartirish yoqilgan,
  `.so` fayllar siqilgan (`app.json` → `expo-build-properties`). JS ishlatmaydigan native kutubxona `package.json` →
  `expo.autolinking.exclude` ga yoziladi (hozir reanimated, worklets, gesture-handler — expo-router olib keladi,
  ilova ishlatmaydi). Harakatli GIF uchun kutubxona yo'q (`gifEnabled`), bir kadrli GIF chiqadi, oddiy WebP'ni Android o'zi ochadi (`webpEnabled` shuning
  uchun o'chirilgan). Tizim matnlari faqat uz, ru, en (`plugins/android-locales.js`): ilovaga til qo'shilsa, u yerga ham
  yoziladi. JS siqilmaydi (`enableBundleCompression`): 1,4 MB tejaydi, lekin har ochilishda qayta yoyiladi. Yangi
  paketdan keyin APK hajmi solishtiriladi.
- **Ishga tushish.** Shrift yuklanmaydi; birinchi ekrangacha faqat sessiya, til va mavzu o'qiladi.

## Ma'lumot va xatolar

- Ilova hech narsa sotmaydi va sotuvga yo'naltirmaydi: narx, tarif ro'yxati, to'lov havolasi yo'q (`docs/DESIGN.md` § 8).
  Bosqichlar va do'kon talablari — [docs/PLAN.md](docs/PLAN.md).

- Live rejimda namuna ma'lumot hech qachon ko'rsatilmaydi.
- `ApiError` — bitta xato turi; ekran uni `useErrorText` bilan so'zga aylantiradi.
- Pulga ta'sir qiladigan amal tarmoq tasdiqlagandan keyingina «bajarildi» deydi (`press` → `pollUntil`).
- Backend sxemasi o'zgarsa: `api:types`, keyin `src/demo` ham shu commit'da yangilanadi.

## Tekshirish

1. `npm run check` — xatosiz, ogohlantirishsiz.
2. O'zgargan ekran simulyatorda (iOS) yoki brauzerda (`npm run web`) yorug' va qorong'i mavzuda, 320 px kenglikda
   ko'riladi.
3. Android uchun: `EXPO_PUBLIC_DEMO=1` bilan release APK yig'iladi (README).

## Git

- Commit: `feat(scope): …`, `fix(scope): …`, `chore(scope): …`; sarlavha foydalanuvchi ko'radigan natijani, body —
  nega ekanini aytadi.
- Commit va push faqat so'ralganda. `dist/`, `ios/`, `android/` git'ga qo'shilmaydi.
