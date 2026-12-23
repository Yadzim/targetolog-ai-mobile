# targetolog.ai mobil — dizayn qoidalari

Bu hujjat tasdiqlangan dizaynni yozib qo'yadi. Yangi ekran yoki o'zgarish shu qoidalarga mos chiziladi; qoidaga
sig'maydigan narsa kerak bo'lsa, avval shu hujjat o'zgartiriladi, keyin kod.

Namuna ekranlar: Asosiy, Reklama, Sotuv (Statistika · CRM · Lidlar), Profil, Tarif — `npm run demo`.

## 1. Yo'nalish

- **One UI 9 va iOS 27 umumiy tili.** Yirik sarlavha tepada, boshqaruv bosh barmoq yetadigan pastda, katta radiusli
  kartalar, bir-biriga yopishgan qatorlar bitta yuzada, kapsula tugmalar.
- **Telefonga yuk tushmasin.** Ilovaning o'zida jonli blur, soya to'plami, gradient animatsiya yo'q. Yuzalar bir-biridan
  faqat **rangi** bilan ajraladi — chegara (border) va soya bilan emas. iOS'dagi shisha tab bar tizimniki, uni ilova
  chizmaydi.
- **Raqam birinchi.** Kartada eng katta narsa — son. Nom, izoh, yorliq undan kichik va xira.
- **Oddiy so'z.** Ko'rsatkich nomi yonida u nimani bildirishi yoziladi («Bitta sotuvga reklamada ketgan pul»).
  Qisqartma (ROAS, CAC) yolg'iz turmaydi.

## 2. Ranglar

Hamma rang `src/ui/theme.tsx` dagi tokenlardan: `const { c } = useTheme()`. Ekran faylida `#hex` yozilmaydi —
istisno: `Logo`, `LogoMark`, tarmoq logolari, `TILE` va `PEOPLE` (ikki mavzuda ham bir xil turadigan to'ldirishlar).

| Token | Nima uchun |
|---|---|
| `page` | sahifa foni. Qorong'ida to'liq qora — OLED ekran u piksellarni o'chiradi |
| `card` | karta, qator guruhi, sheet |
| `raised` | karta ichidagi maydon, bosilgan holat, oddiy tugma |
| `track`, `thumb` | Segments yo'lagi va tanlangan bo'lagi |
| `ink`, `muted`, `faint` | asosiy matn, ikkinchi darajali, eng xira (sana, o'q) |
| `line` | ingichka ajratuvchi chiziq |
| `cta`, `ctaFg` | asosiy amal tugmasi va undagi matn. Ekranda bittadan ko'p bo'lmaydi |
| `accent`, `tint` | havola, tanlangan narsa; `tint` — uning och foni |
| `chart` | grafik ustunlari |
| `ok`/`okBg`, `warn`/`warnBg`, `danger`/`dangerBg` | holat: yaxshi, e'tibor, xato. Faqat ma'nosi bor joyda |

Holat ranglari doim so'z yoki belgi bilan birga keladi — faqat rang bilan narsa aytilmaydi.

## 3. Shakl va o'lcham

- Radiuslar (`R`): karta `26`, boshqaruv `16`, kapsula `999`, sheet `34`. Burchaklar «continuous» ko'rinadi.
- Sahifa chetidan masofa — `16`. Kartalar orasi — `12–14`. Karta ichi — `14–18`.
- Bosiladigan narsa kamida **44×44**. Kichikroq chizilsa, `hitSlop` bilan to'ldiriladi.
- Ikonka chizig'i `2`, o'lchami matnga qarab `16–22`.

## 4. Matn

Shrift — telefonning o'zi (SF Pro, One UI Sans, Roboto). Alohida shrift yuklanmaydi: ilova tez ochiladi va foydalanuvchi
sozlagan o'lchamga ergashadi (`maxFontSizeMultiplier` bilan chegaralangan).

| `T size` | px | Qayerda |
|---|---|---|
| `hero` | 40 | sahifadagi bitta bosh raqam |
| `title` | 32 | sahifa sarlavhasi, katta son |
| `xl` | 24 | biznes nomi, karta sarlavhasi |
| `num` | 20 | kartadagi raqamlar (Reklama) |
| `lg` | 18 | bo'lim sarlavhasi (`Head`), qatordagi son |
| `md` | 16 | oddiy matn |
| `sm` | 14 | ikkinchi darajali matn, tugma |
| `xs` | 13 | yorliq, izoh |

Pul `Amount` bilan yoziladi: son katta, valyuta kichik («69,92 USD»). Million va undan katta summa qisqa:
`shortMoney` → «61,2 mln UZS». Sig'maydigan son kesilmaydi, kichrayadi (`fit`).

## 5. Komponentlar (`src/ui`)

Yangi narsa chizishdan oldin shu ro'yxatga qaraladi. Ikki joyda kerak bo'lgan narsa ekranda emas, `src/ui` da yoziladi.

| Komponent | Qachon |
|---|---|
| `BusinessHeader` | har tab tepasida: ilova belgisi (`LogoMark`), biznes nomi va almashtirish; ostida qisqa holat («Sarflangan: …») |
| `Segments` | 2–4 ko'rinish orasida tanlash (davr, Statistika/CRM/Lidlar) |
| `Chips` | ko'p filtr, yonga suriladi; soni bilan |
| `Pager` | tab ichidagi bo'limlar: surilganda keyingisiga o'tadi, `Segments` bilan birga |
| `Card` | alohida turadigan blok |
| `Group` + `Line` | bir-biriga tegishli qatorlar bitta yuzada; ajratuvchi chiziq matn ostidan boshlanadi |
| `Head` | bo'lim sarlavhasi (Profilda ishlatilmaydi — u yerda guruhlarning o'zi yetarli) |
| `Tile` | sozlamalar qatoridagi rangli kvadrat ikonka |
| `Person` | odam doirasi: ismdan rang, harflar |
| `Logo` | ilovaning o'z logosi (kirish sahifasi); mavzuga qarab to'q ko'k yoki oq |
| `LogoMark` | logoning qisqa «.ai» belgisi kvadratda; to'liq nom sig'maydigan joyda (`BusinessHeader`) |
| `NetworkLogo`, `Networks` | reklama tarmog'i qayerda tilga olinsa — logosi bilan |
| `Button` | `primary` (ekranda bitta), `plain`, `tint`, `ok`, `danger`; `small` — matn yonida |
| `Action` | odam sahifasidagi yonma-yon amallar (Qo'ng'iroq, Izoh, Vazifa) |
| `Badge` | qisqa holat yorlig'i |
| `Notice` | sahifadagi ogohlantirish |
| `Sheet` + `Option` | savol yoki tanlov pastdan chiqadigan oynada; qaytarib bo'lmaydigan amal shu yerda tasdiqlanadi |
| `Field`, `Search` | kiritish |
| `Bars` | kunlik grafik: bitta o'lchov, barmoq bosib turilsa kun o'qiladi |
| `Skeleton`, `Empty`, `Failed` | yuklanmoqda, bo'sh, xato |
| `toast` (`useToast`) | amal natijasi |

## 6. Sahifa turlari

- **Tab** (`usePage("tab")`): `BusinessHeader` (Profilda — `Title`) ro'yxat bilan birga suriladi. Pastda tab bar uchun
  joy qoldiriladi.
- **Bo'limli tab** (Sotuv): header qotib turadi, ostida `Pager`. Har bo'lim — `usePage("pane")`. Bo'lim faqat kerak
  bo'lganda chiziladi, ko'rinmayotgan bo'lim serverdan o'zi so'ramaydi.
- **Ichki sahifa** (`usePage("inner")`): reklama, lid, karta, biznes, tarif. Tepada tizim headeri va orqaga tugmasi.
  Ekranning istalgan joyidan o'ngga surilsa sahifa yopiladi (Telegram'dagidek). Android'da buni tizimning orqaga
  qaytish ishorasi qiladi. Shuning uchun ichki sahifada butun ekranni egallaydigan gorizontal surish qo'yilmaydi;
  kerak bo'lsa, u ekranning bir qismida turadi.
- **Bo'limlar surilishi.** `Pager` dagi bo'lim o'zi yonga suriladigan bo'lsa (CRM doskasi), uning chetidan o'tgan
  surish keyingi bo'limga o'tkazadi (`step`).

Android'da pastki menyu — ilovaning o'zi chizadigan ixcham suzuvchi kapsula (One UI 9), balandligi 56 (`BAR`): ichidagi tugma 44 bo'lib qoladi. iOS'da — tizimning tab bari.

## 7. Har ekranning to'rt holati

Har ekran chiziladi: **yuklanmoqda** (`Skeleton`, joy sakramaydi), **bo'sh** (`Empty` — nima qilish kerakligini
aytadi), **xato** (`Failed` — qayta urinish bilan), **to'la**. Yangi ma'lumot kelayotganda eski ma'lumot xiralashib
turadi, ekran bo'shab qolmaydi; boshqa biznesga o'tilganda esa eskisi ko'rsatilmaydi (`keepWithin`). Demo (`src/demo`) har holatni ko'rsata olishi kerak.

## 8. Amallar

- Bosilganda darhol javob: tugma kutish holatiga o'tadi va ikkinchi bosishni qabul qilmaydi.
- Pul yoki reklamaga ta'sir qiladigan amal (to'xtatish, yoqish) avval `Sheet` da so'raladi. «Bajarildi» tarmoq
  javob bergandan keyin aytiladi.
- Natija `toast` bilan yoki joyida ko'rinadi. Forma xatosi maydon ostida.
- Saytda qilinadigan narsa (reklama yaratish, tahrirlash) ilovada tugma bilan saytni ochadi.
- **To'lov bundan mustasno.** Ilovada narx, tarif ro'yxati, chegirma, to'lov kartasi va to'lovga olib boradigan
  havola yoki tugma bo'lmaydi (App Store 3.1.1, Google Play to'lov siyosati). Tarif holati ko'rinadi; Android'da
  «saytda uzaytiriladi» degan havolasiz jumla bo'lishi mumkin, iOS'da u ham yo'q.

## 9. Harakat

Faqat `transform` va `opacity`, native driver bilan, `150–220 ms`. Doimiy aylanib turadigan animatsiya yo'q (`Skeleton`
pulsi bundan mustasno). Sahifa almashinuvi — tizimniki.

## 10. Kirish imkoniyati

Ikonka-tugmada `accessibilityLabel`. Bosiladigan karta ichiga ikkinchi tugma qo'yilmaydi — tugma kartaning yonida
(`aside`) yoki ostida turadi, aks holda ekran o'quvchi unga yetmaydi. Ikki mavzu ham tekshiriladi, 320 px kenglikda
gorizontal toshib chiqish bo'lmaydi.

## 11. Matnlar

Manba — o'zbekcha jumla, u kalit ham: `t("Lidlar")`. Har yangi jumla `src/i18n/ru.ts` va `en.ts` ga yoziladi, aks holda
tip tekshiruvi o'tmaydi. Son, pul, sana — `src/lib/format.ts` orqali.

## 12. Tekshirish

O'zgargan har ekran simulyatorda yorug' va qorong'i mavzuda ochib ko'riladi; kod tekshiruvlari o'tishi yetarli emas.
