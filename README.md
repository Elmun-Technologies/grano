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
| `webhook` | Lid shu manzilga JSON ko'rinishida yuboriladi (Google Sheets, CRM, Make, Zapier) |
| `tgBotToken` + `tgChatId` | Lidlar to'g'ridan-to'g'ri Telegram guruhga tushadi |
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

## 5. Lidlarni Google Sheets'ga yig'ish
1. Yangi Google Sheet oching va 1-qatorga sarlavhalarni yozing: `Vaqt | Ism | Telefon | Til | Hudud | Oila | Maqsad | Tugma | utm_source | utm_campaign | utm_content | fbclid`. Keyin `Kengaytmalar → Apps Script` ni oching.
2. Quyidagi kodni qo'ying:
```js
function doPost(e) {
  const d = JSON.parse(e.postData.contents);
  SpreadsheetApp.getActiveSheet().appendRow([
    d.time, d.name, d.phone, (d.lang || "").toUpperCase(), d.region, d.family, d.goal, d.form,
    d.utm_source || "", d.utm_campaign || "", d.utm_content || "", d.fbclid || ""
  ]);
  return ContentService.createTextOutput("ok");
}
```
3. `Deploy → New deployment → Web app` ni tanlang, "Who has access" maydonida `Anyone` ni belgilang. Hosil bo'lgan URL'ni `webhook` ga qo'ying.

## 6. Telegram guruhga lid
1. @BotFather orqali bot yarating va tokenni oling.
2. Botni lidlar guruhiga qo'shing va guruhga bitta xabar yozing.
3. `https://api.telegram.org/bot<TOKEN>/getUpdates` manzilini oching va `chat.id` ni oling (odatda `-100...` bilan boshlanadi).
4. Tokenni `tgBotToken` ga, ID'ni `tgChatId` ga yozing.

Eslatma: token sahifa kodida ochiq ko'rinib turadi. Xavfsizroq yo'li — xabarni Apps Script ichidan yuborish (`UrlFetchApp.fetch`), shunda token yashirin qoladi.

## 7. Rasmlar
Barcha rasmlar `img/` papkasida, Grano materiallaridan olingan:
- `product.png` / `product.webp` — fonsiz mahsulot rasmi, birinchi ekranda;
- `install.jpg` — o'rnatilgan filtr;
- `cert1-3.jpg` — sertifikatlar;
- `hero.jpg` — havola ulashilganda chiqadigan rasm.
