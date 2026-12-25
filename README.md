# Granohidrogen — landing sahifa (UZ / RU)

Sahifa bitta `index.html` fayl va `img/` papkadan iborat. Ikkalasini birga istalgan hostingga (Netlify, Vercel, GitHub Pages yoki oddiy hosting) yuklang.

Sahifa asosan telefon uchun qurilgan, chunki tashrif buyuruvchilar Instagram reklamasidan keladi. Forma faqat modal oynada ochiladi: telefonda pastdan chiqadi, pastga surib yopiladi.

## 1. Til
Sahifa o'zbek va rus tillarida ishlaydi. Tepadagi UZ / RU almashtirgich bilan tanlangan til eslab qolinadi.

Til quyidagi tartibda aniqlanadi:
1. Havoladagi `?lang=ru` yoki `?lang=uz` parametri.
2. Tashrif buyuruvchi oldin tanlagan til.
3. `CFG.defaultLang`.
4. Telefon tili: telefon rus tilida bo'lsa RU, aks holda UZ.

**Reklama uchun tavsiya:** rus tilidagi reklamaga `?lang=ru`, o'zbek tilidagisiga `?lang=uz` qo'shing. Masalan: `https://sayt.uz/?lang=ru&utm_source=instagram&utm_campaign=h2_ru`

Matnlar `index.html` ichida turadi:
- o'zbekcha matnlar HTML'ning o'zida;
- ruscha matnlar `const RU = {...}` obyektida;
- forma va interaktiv bloklar matnlari `const TX = { uz: {...}, ru: {...} }` obyektida.

## 2. Sozlamalar
`index.html` oxiridagi `CFG` blokini to'ldiring:

| Maydon | Vazifasi |
|---|---|
| `phone` | `+998907885955`. Sarlavhada, birinchi ekranda, pastki panelda va "Rahmat" ekranida qo'ng'iroq tugmasi bo'lib chiqadi |
| `telegram`, `instagram` | `t.me/grano_uz` va `@grano__uz` havolalari |
| `youtube` | YouTube kanal havolasi (`@doston.t.a`) |
| `videos` | Shorts va video sharhlar ro'yxati (3-bo'limga qarang) |
| `webhook` | Apps Script veb-ilovasi manzili. Lid shu yerdan amoCRM'ga tushadi (5-bo'lim) |
| `fbPixel` | Facebook/Instagram Pixel ID. Forma yuborilganda `Lead` hodisasi ketadi |
| `thanksUrl` | Ixtiyoriy: forma yuborilgandan keyin ochiladigan sahifa |
| `offerUntil` | Ixtiyoriy: aksiya tugash sanasi (`"2026-12-31"`). Shunda tepada "aksiya tugashiga N kun qoldi" yozuvi chiqadi |
| `defaultLang` | Ixtiyoriy: `"uz"` yoki `"ru"` |

Na `webhook`, na Telegram bot sozlanmagan bo'lsa, sahifa **namuna rejimida** ishlaydi: forma "Rahmat" deydi, lekin lid hech qayerga yuborilmaydi.

## 3. YouTube sharhlari (Shorts)
Videoni YouTube'da oching, **Ulashish → Havolani nusxalash** ni bosing va havolani `videos` ro'yxatiga qo'shing:

```js
videos: [
  { url: "https://youtube.com/shorts/XXXXXXXXXXX", kind: "review",  title: "Toshkentdagi oila", title_ru: "Семья из Ташкента" },
  { url: "https://youtube.com/shorts/YYYYYYYYYYY", kind: "blogger", title: "Bloger ismi" },
  { url: "https://youtu.be/ZZZZZZZZZZZ",           kind: "install", title: "O'rnatish jarayoni" },
]
```

`kind` videoning turini belgilaydi:
- `review` — mijoz sharhi;
- `blogger` — bloger bilan video;
- `install` — o'rnatish jarayoni.

Telefonda videolar Instagram'dagidek suriladigan karusel bo'lib ko'rinadi. Bosilganda video sahifaning o'zida ochiladi. Ro'yxat bo'sh bo'lsa, o'rniga YouTube kanalga olib boradigan kartochka turadi.

## 4. Forma — 4 qadam
1. Oilangizda necha kishi yashaydi?
2. Filtrni nima uchun o'ylayapsiz? (bir nechta javob tanlash mumkin)
3. Qayerda yashaysiz? (14 ta hudud)
4. Ism va telefon (+998 oldindan yozilgan, faqat 9 raqam kiritiladi)

Yuborilgandan keyin "Rahmat" ekrani chiqadi: "Tez orada menejerimiz siz bilan bog'lanadi. Kutishni istamasangiz, hoziroq qo'ng'iroq qiling", ostida esa +998 90 788 59 55 raqamiga qo'ng'iroq tugmasi.

Har bir lid quyidagi maydonlar bilan yuboriladi:
`time, name, phone, region, family, goal, lang, form, page, source, utm_source, utm_medium, utm_campaign, utm_content, utm_term, fbclid`

- Javoblar mijoz qaysi tilda to'ldirganidan qat'i nazar **o'zbekcha** yuboriladi, shunda jadvalda bir xil ko'rinadi.
- `lang` (`uz` yoki `ru`) menejerga mijoz bilan qaysi tilda gaplashishni bildiradi.
- `form` — forma qaysi tugmadan ochilgani: `hero`, `header`, `mbar`, `final`, `exit` va boshqalar.

## 5. Lidlarni amoCRM'ga tushirish
Sayt statik (GitHub Pages), shuning uchun amoCRM tokenini sahifa kodiga qo'yib bo'lmaydi: uni har kim ko'ra oladi. Shuning uchun oraliq ko'prik ishlatiladi:

**Sayt → Google Apps Script → amoCRM**

Token faqat skript sozlamalarida yashirin turadi. Har bir lid avval Google jadvalga zaxira sifatida yoziladi, keyin amoCRM'ga yuboriladi. amoCRM ishlamay qolsa ham, ariza yo'qolmaydi.

### 5.1. amoCRM'da token olish
1. amoCRM → chap menyuda **amoМаркет** → yuqori o'ng burchakdagi **⋯** → **Создать интеграцию** → **Внешняя интеграция**.
2. Nomini yozing, masalan `Sayt Grano Hydrogen`. Barcha ruxsatlarga belgi qo'ying va saqlang.
3. Integratsiyani oching → **Ключи и доступы** → **Долгосрочный токен** → muddatni tanlang (maksimal) → **Сгенерировать**. Tokenni nusxalang. Uni hech kimga, hech qanday chatga yubormang.
4. amoCRM manzilingizni eslab qoling, masalan `grano.amocrm.ru`.

### 5.2. Google Apps Script
1. https://script.google.com → **Новый проект**.
2. Oynadagi kodni o'chirib, [`amocrm/Code.gs`](https://raw.githubusercontent.com/Elmun-Technologies/grano/main/amocrm/Code.gs) dagi hamma kodni qo'ying.
3. Eng tepadagi `TOKEN` qatoridagi `BU_YERGA_TOKENNI_QOYING` o'rniga amoCRM tokenini qo'ying (qo'shtirnoqlar qolsin). Saqlang.
4. Tepadagi ro'yxatdan `testLead` ni tanlab **Выполнить** ni bosing, Google so'ragan ruxsatlarni bering. amoCRM → Сделки → **Неразобранное** da "Grano Hydrogen — Test Grano" chiqishi kerak.
5. **Начать развертывание → Новое развертывание** → ⚙ **Веб-приложение** → "Запуск от имени: **Я**", "Доступ: **Все**" → **Начать развертывание**. Chiqqan havolani `index.html` dagi `CFG.webhook` ga qo'ying.

Kodni keyin o'zgartirsangiz: **Начать развертывание → Управление развертываниями → ✏ → Версия: Новая версия**. Havola o'zgarmaydi.

### 5.3. amoCRM'da lid qanday ko'rinadi
- **Неразобранное** bo'limiga tushadi. Nomi: `Grano Hydrogen | Sayt — Ism (Hudud)`.
- Teglar: `target` (reklamadan kelgan bo'lsa), `Sayt`, `Grano Hydrogen`, `UZ`/`RU`, joylashuv (masalan `Instagram_Reels`).
- Bitim maydonlari avtomatik to'ldiriladi (nomi bo'yicha topiladi): **Viloyat**, **Manba**, **Mahsulot**, **Manzil**. Mos qiymat topilmasa, maydon bo'sh qoladi, lid baribir tushadi.
- Izohda: ISBOT (Toshkent vaqti), manba kanali, ism, telefon, hudud, oila, maqsad, til, bosilgan tugma, ko'rgan videolari, saytda o'tkazgan vaqti, barcha reklama parametrlari (utm_*, utm_id, adset_id, ad_id, placement, fbclid), sahifa, to'liq URL, qayerdan o'tgani va qurilma (masalan `Mobil (iPhone, Instagram)`).
- Bir xil raqamdan 2 daqiqa ichida qayta yuborilgan ariza takror ochilmaydi.
- amoCRM javob bermasa, skript 3 marta urinadi; baribir o'tmasa, lid skript egasining Gmail'iga xat bo'lib keladi.

### 5.4. Reklamada "URL parametrlari"
Facebook Ads Manager → reklama (Ad) darajasi → **Отслеживание / Tracking → Параметры URL / URL parameters** maydoniga:

```
utm_source=facebook&utm_medium=paid_social&utm_campaign={{campaign.name}}&utm_content={{ad.name}}&utm_term={{adset.name}}&utm_id={{campaign.id}}&adset_id={{adset.id}}&ad_id={{ad.id}}&placement={{placement}}
```

Shunda har bir lidda qaysi kampaniya, guruh, reklama va joylashuvdan kelgani ko'rinadi.

### 5.5. Facebook Pixel va Conversions API
- Pixel: **Grano Elite Pixel** (`1867616334392002`), `CFG.fbPixel`da. Hodisalar: PageView, Lead (eventID bilan), Contact (telefon/Telegram), FormOpen, QuizStart, QuizStep, VideoOpen.
- Conversions API: Apps Script har bir lidni Facebook'ga serverdan ham `Lead` qilib yuboradi (telefon, ism, shahar SHA-256 bilan shifrlangan; fbp/fbc; pixel bilan bir xil `event_id` — ikki marta sanalmaydi).
- Yoqish: Events Manager → Grano Elite Pixel → Настройки → Conversions API → **Сгенерировать маркер доступа**, uni `Code.gs`dagi `CAPI_TOKEN` qatoriga qo'ying va yangi versiyani deploy qiling.
- Tekshirish: Events Manager → **Тестовые события**dagi kodni `TEST_EVENT_CODE`ga qo'yib, `testCapi` ni ishga tushiring. Ishlagach kodni bo'sh qoldiring.

### 5.6. Telegram guruhga lidlar
Apps Script har bir lidni Telegram guruhga ham yuboradi (amoCRM ishlasa ham, ishlamasa ham). Xabar telefonda scroll qilmasdan o'qiladigan qisqa ko'rinishda: ism, telefon, maqsad, oila va hudud. Manba, UTM, havolalar va boshqa texnik ma'lumotlar faqat amoCRM izohida qoladi. amoCRM'ga tushmasa, xabar oxirida ⚠️ belgisi chiqadi. Bot tokeni saytda emas, faqat Apps Script'da saqlanadi.

1. Telegram'da **@BotFather** → `/newbot` → nom bering → bergan tokenni nusxalang.
2. Telegram guruh yarating (yoki borini oling), botni guruhga **a'zo qilib qo'shing**, guruhga `/start@bot_nomi` yozing.
3. Apps Script → ⚙ Настройки проекта → Свойства скрипта → `TG_TOKEN` = bot tokeni.
4. Muharrirda `tgSetup` ni tanlab **Выполнить**: guruh ID'sini topib `TG_CHAT`ga o'zi saqlaydi va guruhga "✅" xabar yuboradi.
5. Kod yangilangan bo'lsa: **Развертывание → Управление развертываниями → ✏️ → Версия: Новая версия → Развернуть** (URL o'zgarmaydi).
6. `testTelegram` — guruhga sinov lid keladi.

Ikkalasi (amoCRM va Telegram) ham ishlamasa, lid Apps Script egasining emailiga keladi.

Emailga tushib qolgan lidlarni guruhga yuborish: muharrirda `resendFromGmail` → **Выполнить** (oxirgi 7 kun; har bir xat bir marta yuboriladi, TEST lidlar o'tkaziladi).

## 7. Rasmlar va shrift
Barcha rasmlar `img/` papkasida, Grano materiallaridan olingan. Har bir rasmning yengil WebP nusxasi bor, brauzer o'zi mosini tanlaydi:
- `product.webp` / `product.png` — fonsiz mahsulot rasmi, birinchi ekranda;
- `install.webp`, `install-480.webp` / `install.jpg` — o'rnatilgan filtr;
- `cert1-3-s.webp` (telefon uchun), `cert1-3.webp`, `cert1-3.jpg` (kattalashtirilganda) — sertifikatlar;
- `hero.jpg` — havola ulashilganda chiqadigan rasm.

Shrift (Onest) `fonts/` papkasida, saytning o'zidan yuklanadi va faqat kerakli harflar (lotin, kirill, H₂ va strelkalar) bilan qisqartirilgan. Google Fonts'ga so'rov ketmaydi.

Rasmni almashtirsangiz, WebP nusxasini ham yangilang, aks holda brauzer eski WebP'ni ko'rsatadi.
