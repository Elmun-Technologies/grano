/*
 * Grano Hydrogen sayti → amoCRM "Неразобранное".
 *
 * Faqat bitta ish qiling: pastdagi TOKEN qatoriga amoCRM tokenini qo'ying.
 */

const TOKEN = "BU_YERGA_TOKENNI_QOYING";
const DOMAIN = "shmannanov.amocrm.ru";


/* ---------- Pastini o'zgartirish shart emas ---------- */

const BRAND = "Grano Hydrogen";
const TZ = "Asia/Tashkent";

// Saytdagi tugmalar nomi
const BUTTONS = {
  hero: "Birinchi ekran — «Narxini bilish»",
  header: "Yuqori menyu — «Narxini bilish»",
  mahsulot: "Mahsulot bo'limi — «Narxini bilish»",
  final: "Pastki blok — «Narxini bilish»",
  mbar: "Pastdagi doimiy tugma",
  exit: "Chiqishdagi oyna"
};

// Facebook/Instagram reklama parametrlari (izohda shu tartibda chiqadi)
const AD_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "utm_id",
  "campaign_id", "adset_id", "ad_id", "placement", "site_source_name", "fbclid", "gclid", "yclid", "ttclid"];

function doPost(e) {
  let lead;
  try { lead = JSON.parse(e.postData.contents); } catch (err) { return out_(false); }
  if (!lead || !lead.name || !lead.phone) return out_(false);

  // Bir xil raqamdan 2 daqiqa ichida takroriy ariza kelsa — e'tiborsiz
  const cache = CacheService.getScriptCache();
  const key = "p" + String(lead.phone).replace(/\D/g, "");
  if (cache.get(key)) return out_(true);
  cache.put(key, "1", 120);

  try {
    toAmo_(lead);
    return out_(true);
  } catch (err) {
    // amoCRM javob bermasa, lid yo'qolmasin: sizga email bo'lib keladi
    MailApp.sendEmail(Session.getEffectiveUser().getEmail(),
      "Grano: lid amoCRM'ga tushmadi — " + lead.name + " " + lead.phone,
      text_(lead) + "\n\nXato: " + err.message);
    return out_(false);
  }
}

function doGet() { return out_(true); }

function ad_(l) {
  const u = Object.assign({}, l.utm || {});
  AD_KEYS.forEach(k => { if (l[k] && !u[k]) u[k] = l[k]; });
  return u;
}

function paid_(u) {
  return !!(u.fbclid || u.gclid || u.ad_id || u.adset_id || /paid|cpc|cpm|target|ads?$/i.test(u.utm_medium || "") ||
    /facebook|instagram|^fb$|^ig$|meta/i.test(u.utm_source || ""));
}

function channel_(l, u) {
  const src = String(u.utm_source || "").toLowerCase();
  const pl = String(u.placement || u.site_source_name || "").toLowerCase();
  const dev = String(l.device || "");
  if (/instagram|^ig$/.test(src) || /instagram|^ig$/.test(pl) || (paid_(u) && /Instagram/.test(dev))) return "Instagram reklama";
  if (/facebook|^fb$|meta/.test(src) || u.fbclid) return paid_(u) ? "Facebook/Instagram reklama" : "Facebook";
  if (u.gclid || /google/.test(src)) return "Google";
  if (/telegram|^tg$/.test(src) || /Telegram/.test(dev)) return "Telegram";
  if (src) return u.utm_source;
  if (/Instagram/.test(dev)) return "Instagram (organik)";
  if (l.referrer) return "Havola: " + String(l.referrer).replace(/^https?:\/\//, "").split("/")[0];
  return "To'g'ridan-to'g'ri";
}

function toAmo_(l) {
  const now = Math.floor(Date.now() / 1000);
  const u = ad_(l);
  const ch = channel_(l, u);
  const tags = [];
  if (paid_(u)) tags.push("target");
  tags.push("Sayt", BRAND);
  if (l.lang) tags.push(String(l.lang).toUpperCase());
  if (u.placement) tags.push(String(u.placement).slice(0, 40));

  const title = BRAND + " | Sayt — " + l.name + (l.region ? " (" + l.region + ")" : "");
  const leadObj = { name: title.slice(0, 250), _embedded: { tags: tags.map(n => ({ name: n })) } };
  const fields = fields_(l, u, ch);
  const page = String(l.page || "https://elmun-technologies.github.io/grano/");

  const body = fieldsOn => [{
    source_name: BRAND + " sayt",
    source_uid: "grano-" + now + "-" + Math.random().toString(36).slice(2, 8),
    created_at: now,
    _embedded: {
      leads: [fieldsOn && fields.length ? Object.assign({ custom_fields_values: fields }, leadObj) : leadObj],
      contacts: [{
        name: String(l.name),
        custom_fields_values: [{ field_code: "PHONE", values: [{ value: String(l.phone), enum_code: "MOB" }] }]
      }]
    },
    metadata: {
      form_id: "grano-hydrogen",
      form_name: BRAND + " sayt — " + (BUTTONS[l.form] || l.form || "forma"),
      form_page: page,
      form_sent_at: now,
      ip: "0.0.0.0",
      referer: String(l.url || l.referrer || page).slice(0, 1000)
    }
  }];

  // Maydonlar (Viloyat, Manba, Mahsulot) bilan; amoCRM qabul qilmasa — maydonlarsiz
  let res;
  try { res = api_("/api/v4/leads/unsorted/forms", body(true)); }
  catch (err) {
    if (!fields.length || !/amoCRM 4\d\d/.test(err.message)) throw err;
    res = api_("/api/v4/leads/unsorted/forms", body(false));
  }

  const leadId = res._embedded.unsorted[0]._embedded.leads[0].id;
  api_("/api/v4/leads/" + leadId + "/notes", [{ note_type: "common", params: { text: text_(l) } }]);
  return leadId;
}

/* Bitimdagi ro'yxat maydonlarini nomi bo'yicha topib to'ldiradi: Viloyat, Manba, Mahsulot */
function fields_(l, u, ch) {
  let list;
  try { list = customFields_(); } catch (err) { return []; }
  const out = [];
  const pick = (fieldNames, wants) => {
    const f = list.find(x => fieldNames.indexOf(norm_(x.name)) >= 0 && x.enums && x.enums.length);
    if (!f) return;
    for (const w of wants) {
      const ww = norm_(w);
      if (!ww) continue;
      const hit = f.enums.find(e => norm_(e.value) === ww) ||
        f.enums.find(e => { const v = norm_(e.value); return v.indexOf(ww) >= 0 || (v.length > 3 && ww.indexOf(v) >= 0); });
      if (hit) { out.push({ field_id: f.id, values: [{ enum_id: hit.id }] }); return; }
    }
  };
  const reg = String(l.region || "");
  pick(["viloyat", "hudud", "region", "oblast", "область", "регион"],
    [reg, reg.replace(/ (shahri|viloyati)$/i, ""), reg.split(" ")[0]].filter((x, i, a) => x && a.indexOf(x) === i));
  pick(["manba", "lid manbasi", "lead manbasi", "источник"],
    paid_(u) ? ["target reklama", "target", "instagram", "reklama", "sayt"] : /Instagram/.test(ch) ? ["instagram", "sayt"] : ["sayt", "website", "veb"]);
  pick(["mahsulot", "продукт", "товар"], ["grano hydrogen", "hydrogen", "vodorod", "водород"]);
  // Matnli "Manzil" maydoni (Facebook lidlaridagidek) — hudud
  const addr = list.find(x => ["manzil", "manzil:", "адрес"].indexOf(norm_(x.name)) >= 0 && (x.type === "text" || x.type === "textarea"));
  if (addr && reg) out.push({ field_id: addr.id, values: [{ value: reg }] });
  return out;
}

function customFields_() {
  const cache = CacheService.getScriptCache();
  const hit = cache.get("cf");
  if (hit) return JSON.parse(hit);
  let all = [];
  for (let page = 1; page <= 5; page++) {
    const r = api_("/api/v4/leads/custom_fields?limit=250&page=" + page, null, "get");
    const items = (r._embedded && r._embedded.custom_fields) || [];
    all = all.concat(items.map(f => ({ id: f.id, name: f.name, type: f.type, enums: (f.enums || []).map(e => ({ id: e.id, value: e.value })) })));
    if (items.length < 250) break;
  }
  try { cache.put("cf", JSON.stringify(all), 21600); } catch (e) {}
  return all;
}

function norm_(s) {
  return String(s || "").toLowerCase().replace(/[ʻʼ'‘’`]/g, "").replace(/[^a-zа-яё0-9 ]/gi, " ").replace(/\s+/g, " ").trim();
}

function api_(path, body, method) {
  let res, code;
  const opt = {
    method: method || "post",
    contentType: "application/json",
    headers: { Authorization: "Bearer " + TOKEN.trim() },
    muteHttpExceptions: true
  };
  if (body) opt.payload = JSON.stringify(body);
  for (let i = 0; i < 3; i++) {
    res = UrlFetchApp.fetch("https://" + DOMAIN + path, opt);
    code = res.getResponseCode();
    if (code !== 429 && code < 500) break;
    Utilities.sleep(1000 * (i + 1));
  }
  if (code < 200 || code >= 300) throw new Error("amoCRM " + code + ": " + res.getContentText().slice(0, 300));
  return JSON.parse(res.getContentText() || "{}");
}

function dur_(s) {
  s = Math.max(0, Math.round(+s || 0));
  if (!s) return "";
  const m = Math.floor(s / 60);
  return (m ? m + " daq " : "") + (s % 60) + " s";
}

function text_(l) {
  const u = ad_(l);
  const when = Utilities.formatDate(new Date(), TZ, "dd.MM.yyyy HH:mm");
  const lines = [
    "ISBOT: " + when + " (Toshkent) da saytda shu ism va raqam bilan ariza qoldirilgan.",
    "Manba: " + BRAND + " | Sayt — " + channel_(l, u),
    "Ism: " + l.name,
    "Telefon: " + l.phone,
    "Hudud: " + (l.region || "-"),
    "Oila: " + (l.family || "-"),
    "Maqsad: " + (l.goal || "-"),
    "Til: " + String(l.lang || "-").toUpperCase(),
    "Tugma: " + (BUTTONS[l.form] || l.form || "-")
  ];
  if (l.videos) lines.push("Ko'rgan videolari: " + l.videos);
  if (l.secs) lines.push("Saytda o'tkazgan vaqti: " + dur_(l.secs));

  const extra = Object.keys(u).filter(k => AD_KEYS.indexOf(k) < 0);
  AD_KEYS.concat(extra).forEach(k => { if (u[k]) lines.push(k + ": " + u[k]); });
  if (!Object.keys(u).length) lines.push("Reklama belgilari (UTM): yo'q");

  lines.push("Sahifa: " + (l.page || "-"));
  if (l.url && l.url !== l.page) lines.push("To'liq URL: " + l.url);
  if (l.referrer) lines.push("Qayerdan o'tdi: " + l.referrer);
  if (l.device) lines.push("Qurilma: " + l.device + (l.screen ? ", ekran " + l.screen : ""));
  if (l.tz && l.tz !== TZ) lines.push("Qurilma vaqt mintaqasi: " + l.tz);
  return lines.join("\n");
}

function out_(ok) {
  return ContentService.createTextOutput(JSON.stringify({ ok: ok })).setMimeType(ContentService.MimeType.JSON);
}

/* Tekshirish: shu funksiyani tanlab "Выполнить" bosing. amoCRM "Неразобранное"da test lid paydo bo'ladi. */
function testLead() {
  toAmo_({
    name: "Test Grano", phone: "+998900000000", region: "Toshkent shahri", family: "3–4 kishi",
    goal: "Oila salomatligi", lang: "uz", form: "hero", secs: 95, videos: "Xuvaydo Jumayeva",
    page: "https://elmun-technologies.github.io/grano/",
    url: "https://elmun-technologies.github.io/grano/?utm_source=facebook&utm_medium=paid_social&utm_campaign=TEST&placement=Instagram_Reels",
    utm: { utm_source: "facebook", utm_medium: "paid_social", utm_campaign: "TEST", utm_content: "Test reklama", placement: "Instagram_Reels" },
    device: "Mobil (iPhone, Instagram)", screen: "390x844"
  });
  Logger.log("Tayyor! amoCRM → Сделки → Неразобранное ni tekshiring.");
}
