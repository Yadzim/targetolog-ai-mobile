# 4-bosqich: Google, Telegram va Apple orqali kirish

> **Holat:** reja, kod yozilmagan · **Sana:** 2026-12-20
> **Tekshirilgan:** frontend `docs/api/openapi.json` (`/auth/social/*`, `/auth/handoff*`) va kabinetdagi oqim
> (`packages/api/src/live/bridges/auth.ts`, `apps/cabinet/src/pages/auth/`). Backend kodi bu kompyuterda yo'q:
> endpoint nomlari taklif, yakuniysini backend belgilaydi.

## 1. Nima kerak va nega

Ilovada hozir faqat email va parol bilan kiriladi. Google yoki Telegram orqali ochilgan akkauntda parol yo'q, shuning
uchun bunday mijoz ilovaga kira olmaydi: unga «Parolni unutdingizmi?» orqali parol qo'yish kerak bo'ladi.

**iOS uchun shart:** ilovada Google yoki Telegram bilan kirish bo'lsa, Apple qoidasi (App Review 4.8) **Sign in with Apple**
ni ham talab qiladi. Ilova iOS do'koniga Apple bilan kirishsiz chiqa olmaydi. Shuning uchun Apple ham shu bosqichda.

## 2. Saytda hozir qanday ishlaydi

1. Kabinet `POST /auth/social/{provider}/start` → `{ url }` oladi va brauzerni Google yoki Telegram sahifasiga yuboradi.
2. Provayder backend'ning callback'iga qaytaradi. Backend brauzerni uchta joydan biriga yuboradi:
   - eski akkaunt → `/accounts/handoff/<token>/` → `POST /auth/handoff/{token}` → token juftligi;
   - yangi akkaunt → `/accounts/social/<token>/` → telefon va rol formasi → `POST /auth/social/finish/{token}` → token juftligi;
   - xato → `/accounts/login/?social_error=…`.

Ilovaga brauzerdan qaytish yo'li yo'q: callback doim saytga tushadi.

## 3. Ilova uchun oqim

```text
Ilova                       Tizim brauzeri              Backend                       Google / Telegram
  │  verifier yaratadi           │                          │                                │
  │── start(client=app, challenge, redirect) ──────────────▶│                                │
  │◀───────────────────── { url } ──────────────────────────│                                │
  │── auth sessiyani ochadi ────▶│── url ──────────────────────────────────────────────────▶│
  │                              │◀──────────────────────── callback ────────────────────────│
  │                              │── callback ─────────────▶│ challenge'ni tokenga bog'laydi │
  │                              │◀── 302 targetologai://auth?handoff=… (yoki finish / error)│
  │◀── sessiya yopiladi, havola ─│                          │                                │
  │── handoff/{token} + verifier ──────────────────────────▶│ verifier ✓ → token juftligi    │
```

- **Brauzer:** `expo-web-browser` → `openAuthSessionAsync`. iOS'da bu `ASWebAuthenticationSession`, Android'da
  Custom Tab. Ilova ichida WebView ishlatilmaydi: Google WebView ichida kirishni bloklaydi.
- **PKCE (S256).** Ilova har kirishda tasodifiy `code_verifier` yaratadi va `start` ga faqat uning xeshini
  (`code_challenge`) beradi. Qaytgan tokenni faqat `code_verifier` ni biladigan ilova sarflay oladi. Android'da
  `targetologai://` sxemasini boshqa ilova ham ushlab olishi mumkin, PKCE shunda ham tokenni foydasiz qiladi.
- **Yangi akkaunt:** telefon, rol va (Telegram'dan kelganda) email formasi ilovada native chiziladi va
  `finish/{token}` ga `code_verifier` bilan yuboriladi. Saytdagi forma bilan bir xil maydonlar va xatolar
  (`phone_taken`, `email_in_use`).
- **Xato:** `targetologai://auth?error=<kod>` → kirish ekranida saytdagi `social_error` matnlari ko'rsatiladi.
- **Bekor qilindi:** foydalanuvchi brauzerni yopsa, ilova jim qoladi.

### Apple

Apple native: brauzer kerak emas.

1. Ilova `expo-apple-authentication` bilan Apple oynasini ochadi va `identityToken`, `authorizationCode`, birinchi
   kirishda ism oladi. So'rovga tasodifiy `nonce` qo'shiladi.
2. `POST /auth/apple` → eski akkaunt bo'lsa token juftligi, yangi bo'lsa `finish` tokeni (Google bilan bir xil forma).
3. Backend `identityToken` ni Apple kalitlari bilan tekshiradi (`iss`, `aud` = bundle id, `exp`, `nonce`) va
   `authorizationCode` ni Apple refresh tokeniga almashtirib saqlaydi.
4. Akkaunt o'chirilganda backend shu tokenni Apple'da bekor qiladi (Apple talabi).

Apple emailni yashirishi mumkin (`…@privaterelay.appleid.com`): akkaunt `sub` bo'yicha bog'lanadi, email bo'yicha emas.

## 4. Backend'dan kerak bo'ladiganlar

| № | O'zgarish | Tafsilot |
|---|---|---|
| B1 | `SocialStartIn` ga `client: "app"`, `code_challenge`, `code_challenge_method: "S256"`, `redirect_uri` | `redirect_uri` faqat ro'yxatdagisi: `targetologai://auth`. Boshqasi → 400 |
| B2 | Callback `client = app` bo'lsa ilovaga qaytaradi | `302 targetologai://auth?handoff=<t>` / `?finish=<t>` / `?error=<kod>`. Sayt uchun oqim o'zgarmaydi |
| B3 | `POST /auth/handoff/{token}` va `POST /auth/social/finish/{token}` `code_verifier` qabul qiladi | Token ilova oqimidan bo'lsa verifier majburiy va `S256(verifier) == challenge`; noto'g'ri → `invalid_verifier`. Token bir martalik, 5 daqiqa (hozirgidek) |
| B4 | `POST /auth/apple` | `identity_token`, `authorization_code`, `nonce`, `full_name?` → `TokenPair` yoki `{ finish_token }`. `GET /auth/social` ro'yxatiga `apple` qo'shiladi |
| B5 | Akkauntni o'chirishda Apple tokenini bekor qilish | `appleid.apple.com/auth/revoke`. Ilova ichidagi o'chirish so'rovi (3-bosqich) shu akkauntga ham ishlashi kerak |
| B6 | `account/social` (profilga usul ulash) ham B1–B3 ni qo'llaydi | Kirgan foydalanuvchi ilovadan Google'ni ulasa, qaytish ilovaga |

**Sozlamalar (backend yoki konsollarda):**

- Google Cloud: OAuth mijoz turi o'zgarmaydi (backend callback'i). Ilova faqat backend orqali boradi, o'z Google
  mijozi kerak emas.
- Telegram: bot domeni `targetolog.ai` o'zgarmaydi.
- Apple Developer: App ID'da «Sign in with Apple» yoqiladi; Services ID kerak emas (native kirish).

## 5. Ilovada qilinadigan ishlar

- [ ] `expo-web-browser`, `expo-apple-authentication`, `expo-crypto` (verifier va nonce uchun). Hajmi APK'da ~0,5 MB
      atrofida — yig'ilgandan keyin `CLAUDE.md` § Tezlik bo'yicha solishtiriladi.
- [ ] `app.json`: `scheme: "targetologai"` (bor), iOS `usesAppleSignIn: true`.
- [ ] `src/api/social.ts`: `start → openAuthSessionAsync → handoff/finish` zanjiri, verifier faqat xotirada turadi.
- [ ] Kirish ekrani: «Google», «Telegram» tugmalari (`GET /auth/social` ro'yxatiga qarab), iOS'da Apple tugmasi
      tizimning o'z tugmasi bilan (Apple dizayn talabi). Til tanlash tepada qoladi.
- [ ] Yangi akkaunt formasi: telefon (`+998` niqobi), rol, kerak bo'lsa email; maydon xatolari maydon ostida.
- [ ] Demo rejim: uchala tugma ham namuna akkauntga kiradi, brauzer ochilmaydi.
- [ ] Testlar: PKCE (verifier → challenge), havolani ajratish (`handoff` / `finish` / `error` / boshqa), bekor qilish.

## 6. Ketma-ketlik

1. Backend B1–B3 (Google va Telegram) → ilova Google/Telegram → Android'da sinov.
2. Backend B4–B5 (Apple) → ilova Apple → iPhone'da sinov.
3. B6 (profilga ulash) — keyinroq, kirish ishlagandan so'ng.

Sayt (kabinet) o'zgarmaydi: `client` berilmagan so'rov avvalgidek ishlaydi. Eski ilova versiyalari ham buzilmaydi.

## 7. Sinov

- Google: eski akkaunt, yangi akkaunt (forma), bekor qilish, noto'g'ri `state`, muddati o'tgan token.
- Telegram: email so'raladigan holat, telefon band (`phone_taken`).
- Apple: email yashirilgan, ikkinchi kirishda ism kelmaydi, akkauntni o'chirishda Apple tokeni bekor qilinadi.
- Xavfsizlik: boshqa ilova havolani ushlab olsa ham `code_verifier` siz token ishlamasligi; `redirect_uri`
  ro'yxatdan tashqari bo'lsa 400.

## 8. Taxminiy vaqt

| Ish | Kun |
|---|---|
| Backend B1–B3 | 2–3 |
| Ilova: Google va Telegram | 2 |
| Backend B4–B5 | 2–3 |
| Ilova: Apple | 1 |
| Sinov (Android, iPhone) | 1–2 |
| **Jami** | **8–11** |

## 9. Ochiq savollar

1. Telegram kirishi hozir qaysi usulda (oauth.telegram.org sahifasi yoki bot)? Bot orqali bo'lsa, qaytish havolasi
   bot xabaridan ilovaga keladi va B2 boshqacha bo'ladi.
2. Apple bilan kirgan akkaunt keyin saytda Google bilan kirsa, bitta akkauntga birlashadimi? Taklif: faqat email
   tasdiqlangan va bir xil bo'lsa.
3. `redirect_uri` uchun maxsus sxema yetarlimi yoki tasdiqlangan havola (`https://targetolog.ai/app/auth`, Universal
   Link / App Link) kerakmi? Tasdiqlangan havolani boshqa ilova ushlay olmaydi, lekin sayt domenida
   `apple-app-site-association` va `assetlinks.json` fayllari qo'yilishi kerak. PKCE ikkalasida ham bor.
