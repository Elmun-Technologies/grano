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
| `tgBotToken` + `tgChatId` | Ishlatmang: token sahifada ochiq ko'rinadi. Telegram'ni Apps Script orqali ulang (6-bo'lim) |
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

### 5.2. Google Apps Script'ni sozlash
1. https://script.google.com da yangi loyiha oching (yoki Google Sheet ichidan **Kengaytmalar → Apps Script**). Alohida loyihada birinchi lid kelganda Drive'ingizda `Grano lidlar` jadvali o'zi yaratiladi.
2. Ochilgan oynadagi kodni to'liq o'chiring va o'rniga [`amocrm/Code.gs`](amocrm/Code.gs) faylidagi kodni qo'ying. **Saqlash** ni bosing.
3. Chapda **⚙ Project Settings** → pastda **Script properties** → **Add script property**. Quyidagilarni qo'shing:

| Property | Qiymat |
|---|---|
| `AMO_DOMAIN` | `grano.amocrm.ru` (o'zingizniki) |
| `AMO_TOKEN` | 5.1-qadamdagi token |
| `AMO_PIPELINE_ID` | ixtiyoriy: qaysi voronkaga tushsin |
| `AMO_STATUS_ID` | ixtiyoriy: voronkaning qaysi bosqichiga tushsin |
| `AMO_USER_ID` | ixtiyoriy: mas'ul menejer ID'si |
| `TG_BOT_TOKEN`, `TG_CHAT_ID` | ixtiyoriy: har bir lid Telegram guruhga ham tushadi (6-bo'lim) |

4. Voronka va bosqich ID'larini bilish uchun: tepada funksiyalar ro'yxatidan `showPipelines` ni tanlab **Run** ni bosing. Birinchi marta Google ruxsat so'raydi: **Review permissions** → akkauntingiz → **Advanced** → **Go to … (unsafe)** → **Allow**. ID'lar pastdagi **Execution log** oynasida chiqadi.
5. Tekshirish: `testLead` ni tanlab **Run** ni bosing. amoCRM'da "Grano Hydrogen — Test Grano" bitimi paydo bo'lishi, jadvalning `Lidlar` varag'ida esa `OK #…` yozuvi chiqishi kerak. Keyin test bitimini o'chirib yuboring.
6. **Deploy → New deployment** → ⚙ belgisidan **Web app** ni tanlang:
   - **Execute as:** `Me`
   - **Who has access:** `Anyone`
   - **Deploy** ni bosing va chiqqan **Web app URL**'ni (`https://script.google.com/macros/s/…/exec`) nusxalang.
7. Shu URL'ni `index.html` dagi `CFG.webhook` ga qo'ying. Shundan keyin saytdagi har bir ariza amoCRM'ga tushadi.

Skript kodini keyinroq o'zgartirsangiz: **Deploy → Manage deployments → ✏ → Version: New version → Deploy**. Shunda URL o'zgarmaydi.

### 5.3. amoCRM'da lid qanday ko'rinadi
- **Bitim:** `Grano Hydrogen — <Ism>`, teglar: `Sayt`, `Grano Hydrogen`, `UZ`/`RU` va reklama manbasi (masalan `instagram`).
- **Kontakt:** ism va telefon. Shu raqamli kontakt amoCRM'da avvaldan bo'lsa, yangi kontakt ochilmaydi va bitim eski kontaktga bog'lanadi.
- **Izoh:** hudud, oiladagi odamlar soni, sotib olish maqsadi, til, bosilgan tugma, reklama manbasi (utm) va vaqt.
- Bir xil raqamdan 2 daqiqa ichida qayta yuborilgan ariza takroran ochilmaydi.
- amoCRM vaqtincha javob bermasa, skript 3 marta urinib ko'radi. Baribir o'tmasa, lid jadvalda `XATO: …` belgisi bilan qoladi. Telegram ulangan bo'lsa, guruhga ham ogohlantirish keladi.

## 6. Telegram guruhga ham xabar (ixtiyoriy)
1. @BotFather orqali bot yarating va tokenni oling.
2. Botni menejerlar guruhiga qo'shing va guruhga bitta xabar yozing.
3. `https://api.telegram.org/bot<TOKEN>/getUpdates` manzilini oching va `chat.id` ni oling (odatda `-100…` bilan boshlanadi).
4. Token va ID'ni sahifaga emas, Apps Script'ning **Script properties** qismiga yozing: `TG_BOT_TOKEN` va `TG_CHAT_ID`. Shunda token yashirin qoladi.

## 7. Rasmlar va shrift
Barcha rasmlar `img/` papkasida, Grano materiallaridan olingan. Har bir rasmning yengil WebP nusxasi bor, brauzer o'zi mosini tanlaydi:
- `product.webp` / `product.png` — fonsiz mahsulot rasmi, birinchi ekranda;
- `install.webp`, `install-480.webp` / `install.jpg` — o'rnatilgan filtr;
- `cert1-3-s.webp` (telefon uchun), `cert1-3.webp`, `cert1-3.jpg` (kattalashtirilganda) — sertifikatlar;
- `hero.jpg` — havola ulashilganda chiqadigan rasm.

Shrift (Onest) `fonts/` papkasida, saytning o'zidan yuklanadi va faqat kerakli harflar (lotin, kirill, H₂ va strelkalar) bilan qisqartirilgan. Google Fonts'ga so'rov ketmaydi.

Rasmni almashtirsangiz, WebP nusxasini ham yangilang, aks holda brauzer eski WebP'ni ko'rsatadi.
