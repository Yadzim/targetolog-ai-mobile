# 4-bosqich: Google, Telegram va Apple orqali kirish

> **Holat:** reja, kod yozilmagan · **Sana:** 2026-12-20
> **Tekshirilgan:** backend `backend-main` (2026-12-20 arxivi) — `app/modules/accounts/services/social_login.py`,
> `routers/social.py`, `routers/auth.py`, `services/members.py`, `packages/telegramkit`; frontend
> `packages/api/src/live/bridges/auth.ts`, `apps/cabinet/src/pages/auth/`.

## 1. Nima kerak va nega

Ilovada hozir faqat email va parol bilan kiriladi. Google yoki Telegram orqali ochilgan akkauntda parol yo'q
(`User.has_password`), shuning uchun bunday mijoz ilovaga kira olmaydi.

**iOS uchun shart:** ilovada Google yoki Telegram bilan kirish bo'lsa, Apple qoidasi (App Review 4.8) **Sign in with Apple**
ni ham talab qiladi. Backendda Apple bilan kirish hali yo'q, shuning uchun u ham shu bosqichda.

## 2. Backendda hozir qanday ishlaydi

- **Ikkala provayder ham OpenID Connect**, bitta callback orqali: `GET /auth/social/{provider}/callback`.
  - Google — oddiy OIDC (`googlekit`).
  - **Telegram — bot emas, Telegram'ning o'z kirish sahifasi** (`telegramkit.login`, `oauth.telegram.org`), PKCE bilan:
    verifier `state` bilan keshda turadi. Telegram tasdiqlangan telefon raqamini beradi, emailni bermaydi.
- `start` tasodifiy `state` yaratadi va keshga yozadi (15 daqiqa): provayder, maqsad (kirish yoki ulash), `next`,
  referal, til, UTM, Telegram verifier.
- `finish` doim **sayt yo'lini** qaytaradi, router uni `settings.site_url` ga qo'shib `302` qiladi:
  - eski akkaunt → `issue_handoff` → `/accounts/handoff/<token>/` (token 5 daqiqa, bir martalik, `redeem_handoff`
    o'chiradi);
  - yangi odam → `_hold` → `/accounts/social/<token>/` (30 daqiqa) → telefon va rol formasi → `complete`;
  - xato → `/accounts/login/?social_error=…` (`cancelled`, `expired`, `failed`, `unverified`, `blocked`, `unavailable`).
- **Akkauntlar qanday bog'lanadi** (`_sign_in`):
  - provayder id (`SocialIdentity.subject`) bo'yicha;
  - Google: Google tasdiqlagan email shu emailli akkauntga avtomatik bog'lanadi;
  - Telegram: bot chati kabinetdan ulangan akkauntga bog'lanadi;
  - boshqa hollarda — yangi akkaunt formasi. Kirgan foydalanuvchi Sozlamalardan ham ulay oladi (`intent = link`).
- `tokens.revoke_all(subject)` bor (parol almashganda ishlatiladi), lekin chiqish endpoint'i yo'q.

## 3. Ilova uchun oqim

```text
Ilova                       Tizim brauzeri              Backend                       Google / Telegram
  │  verifier yaratadi           │                          │                                │
  │── start(client=app, app_challenge) ────────────────────▶│ state'ga yozadi                │
  │◀───────────────────── { url } ──────────────────────────│                                │
  │── auth sessiyani ochadi ────▶│── url ──────────────────────────────────────────────────▶│
  │                              │◀──────────────────────── callback ────────────────────────│
  │                              │── callback ─────────────▶│ handoff tokenga challenge'ni   │
  │                              │                          │ bog'laydi                       │
  │                              │◀── 302 targetologai://auth?handoff=… (finish / error)     │
  │◀── sessiya yopiladi, havola ─│                          │                                │
  │── handoff/{token} + verifier ──────────────────────────▶│ S256(verifier) ✓ → tokenlar    │
```

- **Brauzer:** `expo-web-browser` → `openAuthSessionAsync`. iOS'da bu `ASWebAuthenticationSession`, Android'da Custom
  Tab. WebView ishlatilmaydi: Google WebView ichida kirishni bloklaydi.
- **Ikki PKCE bor, adashtirmaslik kerak.** Telegram'ning o'z PKCE'si (backend ↔ Telegram) o'zgarmaydi. Yangisi —
  ilova ↔ backend: ilova `app_verifier` yaratadi, `start` ga faqat `app_challenge = S256(app_verifier)` ni beradi.
  Qaytgan tokenni faqat `app_verifier` ni biladigan ilova sarflay oladi. Android'da `targetologai://` havolasini
  boshqa ilova ushlab olsa ham, token unga foyda bermaydi.
- **Yangi akkaunt:** telefon, rol va (Telegram'dan kelganda) email formasi ilovada native chiziladi va `finish/{token}`
  ga `app_verifier` bilan yuboriladi. Xatolar saytdagidek: `phone_taken`, `email_in_use`, `conflict` (email band, 409),
  `social_expired`.
- **Xato:** `targetologai://auth?error=<kod>` → kirish ekranida saytdagi `social_error` matnlari.
- **Bekor qilindi:** brauzer yopilsa, ilova jim qoladi.

### Apple

Apple native: brauzer kerak emas.

1. Ilova `expo-apple-authentication` bilan Apple oynasini ochadi: `identityToken`, `authorizationCode`, birinchi
   kirishda ism. So'rovga tasodifiy `nonce` qo'shiladi (token ichiga uning SHA-256 xeshi tushadi).
2. `POST /auth/social/apple/native` → eski akkaunt bo'lsa token juftligi, yangi bo'lsa `finish` tokeni (Google bilan bir
   xil forma). Bu so'rov brauzer orqali emas, ilovaning o'zidan: verifier kerak emas, `identityToken` ning o'zi dalil.
3. Backend `identityToken` ni Apple kalitlari bilan tekshiradi (`iss`, `aud` = `ai.targetolog.app`, `exp`, `nonce`) va
   `authorizationCode` ni Apple refresh tokeniga almashtirib saqlaydi.
4. Akkaunt o'chirilganda backend shu tokenni Apple'da bekor qiladi (Apple talabi).

## 4. Backend'dan kerak bo'ladigan o'zgarishlar

| № | Qayerda | O'zgarish |
|---|---|---|
| B1 | `SocialStartIn`, `social_login.start` | Yangi ixtiyoriy maydonlar: `client: "app"`, `app_challenge` (43 belgi, base64url). `client = app` bo'lsa `app_challenge` majburiy; ikkalasi ham `state` keshiga yoziladi. Sayt ularni yubormaydi — uning oqimi o'zgarmaydi |
| B2 | `routers/social.py` `callback` | `state` da `client = app` bo'lsa, `site_url + path` o'rniga `targetologai://auth?…` ga `302`: handoff yo'li → `?handoff=<t>`, finish yo'li → `?finish=<t>`, xato → `?error=<kod>`. Buning uchun `finish` yo'l emas, natija turi va tokenni qaytarishi kerak (hozir u tayyor yo'l satrini qaytaradi) |
| B3 | `issue_handoff` / `redeem_handoff`, `_hold` / `complete` | `app_challenge` handoff va pending yozuviga qo'shiladi. `POST /auth/handoff/{token}` va `POST /auth/social/finish/{token}` ixtiyoriy `app_verifier` qabul qiladi: yozuvda challenge bo'lsa, verifier majburiy va `S256(verifier) == challenge`, aks holda `invalid_verifier` (token sarflanmaydi). S256 hisobi `telegramkit.login.login_url` dagi bilan bir xil — o'sha funksiya umumiy joyga chiqariladi |
| B4 | `SocialProvider`, `social_login`, yangi `POST /auth/social/apple/native` | `APPLE = "apple"`. `identityToken` tekshiruvi (Apple JWKS), `nonce`. Bog'lash qoidasi Google'niki: Apple tasdiqlagan va yashirilmagan email (`…@privaterelay.appleid.com` emas) shu emailli akkauntga bog'lanadi; yashirilgan email — faqat `subject` bo'yicha yoki yangi akkaunt. `GET /auth/social` Apple'ni faqat iOS uchun sozlamasi bor bo'lsa ro'yxatga qo'shadi |
| B5 | `SocialIdentity`, akkaunt o'chirish | Apple refresh tokeni uchun shifrlangan ustun (migratsiya). O'chirishda `appleid.apple.com/auth/revoke`. Ilova ichidagi o'chirish so'rovi (`POST /public/data-deletion`) bajarilganda ham shu ishlaydi |
| B6 | `account/social/{provider}/start` (ulash) | B1–B3 bu yo'lga ham: kirgan foydalanuvchi ilovadan Google yoki Telegram'ni ulasa, qaytish ilovaga (`?linked=<provider>`) |

**Sozlamalar:**

- Google Cloud va Telegram: o'zgarmaydi — callback backendniki bo'lib qoladi, ilova o'z OAuth mijozini olmaydi.
- Apple Developer: App ID `ai.targetolog.app` da «Sign in with Apple» yoqiladi; backend uchun kalit (`.p8`), Team ID,
  Key ID (refresh tokenni olish va bekor qilish uchun). Kalit git'ga tushmaydi.

## 5. Ilovada qilinadigan ishlar

- [ ] `expo-web-browser`, `expo-apple-authentication`, `expo-crypto` (verifier va nonce). Yig'ilgandan keyin APK
      hajmi `CLAUDE.md` § Tezlik bo'yicha solishtiriladi.
- [ ] `app.json`: `scheme: "targetologai"` (bor), iOS `usesAppleSignIn: true`.
- [ ] `src/api/social.ts`: `start → openAuthSessionAsync → handoff / finish` zanjiri; verifier faqat xotirada turadi.
- [ ] Kirish ekrani: «Google», «Telegram» tugmalari (`GET /auth/social` ro'yxatiga qarab), iOS'da Apple tizim tugmasi
      (Apple dizayn talabi). Til tanlash tepada qoladi.
- [ ] Yangi akkaunt formasi: telefon (Telegram bergan raqam oldindan to'ldiriladi), rol, kerak bo'lsa email.
- [ ] Demo rejim: uchala tugma ham namuna akkauntga kiradi, brauzer ochilmaydi.
- [ ] Testlar: S256 (verifier → challenge), havolani ajratish (`handoff` / `finish` / `error` / boshqa), bekor qilish.

## 6. Ketma-ketlik

1. Backend B1–B3 → ilova Google va Telegram → Android'da sinov.
2. Backend B4–B5 → ilova Apple → iPhone'da sinov.
3. B6 (profilga ulash) — kirish ishlagandan so'ng.

Sayt o'zgarmaydi: `client` yuborilmagan so'rov avvalgidek ishlaydi. Eski ilova versiyalari ham buzilmaydi.

## 7. Sinov

- Google: eski akkaunt, email bo'yicha avtomatik bog'lanish, yangi akkaunt (forma), bekor qilish, muddati o'tgan
  `state`, tasdiqlanmagan email (`unverified`).
- Telegram: email so'raladigan holat, Telegram bergan telefon, telefon band (`phone_taken`).
- Apple: email yashirilgan, ikkinchi kirishda ism kelmaydi, akkaunt o'chirilganda Apple tokeni bekor qilinadi.
- Xavfsizlik: verifiersiz yoki noto'g'ri verifier bilan token sarflanmaydi; saytning handoff tokeni (challenge'siz)
  avvalgidek ishlaydi.

## 8. Taxminiy vaqt

| Ish | Kun |
|---|---|
| Backend B1–B3 (PKCE yordamchisi bor, `finish` natijasini qayta tuzish) | 2 |
| Ilova: Google va Telegram | 2 |
| Backend B4–B5 (Apple tekshiruvi, migratsiya, bekor qilish) | 2–3 |
| Ilova: Apple | 1 |
| Sinov (Android, iPhone) | 1–2 |
| **Jami** | **8–10** |

## 9. Savollarga javoblar (backend kodidan)

1. **Telegram qanday ishlaydi?** Bot orqali emas: Telegram'ning OpenID Connect kirish sahifasi (`telegramkit.login`,
   PKCE bilan), Google bilan bir xil callback orqali. Demak ilovaga qaytish ikkala provayder uchun bitta o'zgarish
   (B2) bilan hal bo'ladi.
2. **Apple bilan kirgan odam keyin saytga Google bilan kirsa, bitta akkaunt bo'ladimi?** Google qoidasi bo'yicha
   akkaunt tasdiqlangan email orqali topiladi (`user_by_email`). Apple emailni yashirmagan bo'lsa — ha, bitta akkaunt.
   Yashirgan bo'lsa (`privaterelay`), email mos kelmaydi va Google yangi akkaunt formasini ochadi; buni ulash
   Sozlamalardagi «ulash» oqimi (B6) hal qiladi.
3. **Maxsus sxema yetadimi yoki tasdiqlangan havola kerakmi?** Sxema yetadi. Backend allaqachon bir martalik, 5 daqiqalik
   handoff tokenini ishlatadi, B3 esa uni faqat so'ragan ilova sarflay oladigan qiladi (PKCE). Tasdiqlangan havola
   (`apple-app-site-association`, `assetlinks.json`) hozir backendda ham, saytda ham yo'q. Uni keyinroq qo'shsa
   bo'ladi, lekin bu bosqichga shart emas.

## 10. Yo'l-yo'lakay topilgan

- **Chiqish (6-bosqich) uchun backend tayyor yarmi:** `tokens.revoke_all` bor, faqat endpoint yo'q. U hamma
  qurilmadan chiqaradi; faqat shu telefondan chiqarish uchun refresh token'ga alohida id kerak bo'ladi.
