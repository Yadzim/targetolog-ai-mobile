# targetolog.ai mobil — bosqichlar

Ilova WebView emas, alohida native ilova (Expo / React Native). Frontend repodagi `docs/MOBILE-APP-PLAN.md` eskirgan
(u Capacitor uchun yozilgan); bu fayl uning o'rnini bosadi. Dizayn — [DESIGN.md](DESIGN.md), kod — [../CLAUDE.md](../CLAUDE.md).

## Tayyor

- **1. Asos.** Kirish (email va parol), Asosiy, Reklama (to'xtatish, yoqish), Sotuv (Statistika, CRM doskasi, Lidlar),
  lid va CRM kartasi (qo'ng'iroq, izoh, vazifa, sotildi, rad etildi), Profil (biznes, tarif, til, mavzu).
- **2. Dizayn.** One UI 9 / iOS 27 uslubi, ikki mavzu, uch til, demo rejim, Android APK ~13 MB.

## Hozirgi: 3. Do'konga tayyorlik (backendsiz qismi)

- [x] Ilovada narx, tarif ro'yxati, to'lov kartasi va to'lovga havola yo'q (App Store 3.1.1, Google Play to'lov
      siyosati). Tarif holati ko'rinadi. Android'da «saytda uzaytiriladi» degan havolasiz jumla, iOS'da hech narsa.
- [x] Hisobni ilova ichidan o'chirish so'rovi (Apple 5.1.1(v), Google Play talabi): `POST /public/data-deletion`,
      tasdiqlash kodi va holat sahifasi.
- [ ] Release imzo kaliti (Play App Signing; yuklash kaliti git'ga tushmaydi) — egasi yaratadi.
- [ ] Do'kon sahifasi: matn (uz, ru, en), skrinshotlar, Data safety, maxfiylik siyosati, sinov akkaunti.

## Keyingilari

| Bosqich | Nima | Backend'dan kerak |
|---|---|---|
| 4. Ijtimoiy kirish ([AUTH-PLAN.md](AUTH-PLAN.md)) | Google, Telegram va (iOS uchun shart) Apple orqali kirish: tizim brauzeri → ilovaga qaytish | ilovaga qaytish manzili va PKCE, `POST /auth/apple`, Apple tokenini bekor qilish |
| 5. Push | Yangi lid, rad etilgan reklama, yordam javobi; qulflangan ekranda shaxsiy ma'lumot yo'q | qurilma qo'shish/o'chirish, FCM/APNs yuborish, kanal bo'yicha sozlama |
| 6. Chiqish va sessiya | Chiqishda refresh token serverda bekor qilinadi | logout endpoint |
| 7. Android chiqarish | Yopiq sinov (12 tester, 14 kun), 5% → 25% → 100% | minimal ilova versiyasi («Yangilang» ekrani) |
| 8. iOS chiqarish | TestFlight, App Review uchun sinov akkaunti | — (Apple bilan kirish 4-bosqichda) |

Ilova chiqqach backend ilova o'qiydigan maydonni birdan olib tashlamasligi kerak: eski versiyalar telefonda oylab qoladi.

## Ilovaga kirmaydi (hozircha)

Reklama yaratish va tahrirlash (saytda), ilova ichida obuna sotish, UTeL telefoni, oflayn tahrirlash, vidjetlar,
planshet dizayni.
