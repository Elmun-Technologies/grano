/*
 * Grano Hydrogen sayti → amoCRM "Неразобранное" + Telegram guruh.
 *
 * Tokenlarni ikki joydan biriga qo'yish mumkin:
 *  1) pastdagi qatorlarga, yoki
 *  2) (tavsiya) ⚙ Настройки проекта → Свойства скрипта: TOKEN, CAPI_TOKEN, TG_TOKEN, TG_CHAT, TEST_EVENT_CODE.
 *     Qozog'iston (alohida BM): KZ_PIXEL_ID, KZ_CAPI_TOKEN.
 *     Shunda kodni yangilaganda tokenlarni qayta kiritish shart emas.
 */

const TOKEN = "BU_YERGA_TOKENNI_QOYING";
const DOMAIN = "shmannanov.amocrm.ru";

// Facebook Conversions API: Events Manager → Grano Elite Pixel → Настройки → Conversions API → "Сгенерировать маркер доступа"
const CAPI_TOKEN = "BU_YERGA_CAPI_TOKENNI_QOYING";
const PIXEL_ID = "1867616334392002";
// Telegram: @BotFather'dan olingan bot tokeni va guruh ID (TG_CHAT ni tgSetup() o'zi topib saqlaydi).
// Bir nechta chatga yuborish uchun TG_CHAT'ga vergul bilan yozing: -100123,-100456
const TG_TOKEN = "BU_YERGA_BOT_TOKENNI_QOYING";
const TG_CHAT = "";

const TEST_EVENT_CODE = "";   // tekshirish uchun: Events Manager → "Тестовые события"dagi kod (masalan TEST12345). Ishlagach bo'sh qoldiring.

// Свойства скрипта birinchi o'qiladi, bo'lmasa yuqoridagi qatorlar
function cfg_(key, fallback) {
  let v = "";
  try { v = PropertiesService.getScriptProperties().getProperty(key) || ""; } catch (e) {}
  v = String(v || fallback || "").trim();
  return /^BU_YERGA/.test(v) ? "" : v;
}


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

  // 1) amoCRM
  let amoId = null, amoErr = "";
  try { amoId = toAmo_(lead); }
  catch (err) { amoErr = err.message; }

  // 2) Telegram — har doim (amoCRM ishlasa ham, ishlamasa ham)
  let tgOk = false;
  try { tgOk = tg_(lead, amoId, amoErr); } catch (err) { console.warn("Telegram: " + err.message); }

  // 3) Ikkalasi ham ishlamasa — lid yo'qolmasin: emailga
  if (!amoId && !tgOk) {
    MailApp.sendEmail(Session.getEffectiveUser().getEmail(),
      "Grano: lid amoCRM'ga tushmadi — " + lead.name + " " + lead.phone,
      text_(lead) + "\n\nXato: " + amoErr);
  }
  const ok = !!amoId || tgOk;
  try { capi_(lead); } catch (err) { console.warn("CAPI: " + err.message); }
  return out_(ok);
}

/* ---------- Facebook Conversions API: "Lead" hodisasi serverdan (pixel bilan bir xil event_id — ikki marta sanalmaydi) ---------- */
function capi_(l) {
  // Qozog'iston alohida BM va pikselda: Свойства скрипта → KZ_PIXEL_ID, KZ_CAPI_TOKEN. Ular bo'lmasa KZ lid Facebookka yuborilmaydi.
  const isKz = kz_(l);
  const pixel = isKz ? cfg_("KZ_PIXEL_ID", "") : PIXEL_ID;
  const tok = isKz ? cfg_("KZ_CAPI_TOKEN", "") : cfg_("CAPI_TOKEN", CAPI_TOKEN);
  if (!tok || !pixel) return null;
  const u = ad_(l);
  const ph = String(l.phone || "").replace(/\D/g, "");
  const fn = String(l.name || "").trim().split(/\s+/)[0].toLowerCase();
  const ln = String(l.name || "").trim().split(/\s+/).slice(1).join(" ").toLowerCase();
  const ct = norm_(String(l.region || "").replace(/ (shahri|viloyati)$/i, "")).replace(/ /g, "");
  const ud = { country: [sha_(String(l.country || "uz").toLowerCase())] };
  if (ph) { ud.ph = [sha_(ph)]; ud.external_id = [sha_(ph)]; }
  if (fn) ud.fn = [sha_(fn)];
  if (ln) ud.ln = [sha_(ln)];
  if (ct) ud.ct = [sha_(ct)];
  if (l.fbp) ud.fbp = String(l.fbp);
  if (l.fbc) ud.fbc = String(l.fbc);
  if (l.ua) ud.client_user_agent = String(l.ua).slice(0, 500);
  const ev = {
    event_name: "Lead",
    event_time: Math.floor(Date.now() / 1000),
    event_id: String(l.event_id || "lead-" + Date.now()),
    action_source: "website",
    event_source_url: String(l.url || l.page || "https://elmun-technologies.github.io/grano/"),
    user_data: ud,
    custom_data: { content_name: BRAND, content_category: String(l.region || ""), lang: String(l.lang || ""),
      utm_campaign: String(u.utm_campaign || ""), ad_id: String(u.ad_id || "") }
  };
  const body = { data: [ev] };
  const test = cfg_("TEST_EVENT_CODE", TEST_EVENT_CODE);
  if (test) body.test_event_code = test;
  const res = UrlFetchApp.fetch("https://graph.facebook.com/v24.0/" + pixel + "/events?access_token=" + encodeURIComponent(tok), {
    method: "post", contentType: "application/json", payload: JSON.stringify(body), muteHttpExceptions: true
  });
  const code = res.getResponseCode();
  if (code < 200 || code >= 300) throw new Error(code + " " + res.getContentText().slice(0, 300));
  return JSON.parse(res.getContentText() || "{}");
}

function sha_(s) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(s), Utilities.Charset.UTF_8)
    .map(b => ("0" + (b & 255).toString(16)).slice(-2)).join("");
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
  if (kz_(l)) tags.push("KZ");
  if (l.lang) tags.push(String(l.lang).toUpperCase());
  if (u.placement) tags.push(String(u.placement).slice(0, 40));

  const title = BRAND + (kz_(l) ? " KZ" : "") + " | Sayt — " + l.name + (l.region ? " (" + l.region + ")" : "");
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
    headers: { Authorization: "Bearer " + cfg_("TOKEN", TOKEN) },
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

/* ---------- Telegram ---------- */

function tgChats_() {
  return cfg_("TG_CHAT", TG_CHAT).split(/[,\s]+/).filter(String);
}

function tgSend_(chat, text) {
  const res = UrlFetchApp.fetch("https://api.telegram.org/bot" + cfg_("TG_TOKEN", TG_TOKEN) + "/sendMessage", {
    method: "post", contentType: "application/json", muteHttpExceptions: true,
    payload: JSON.stringify({ chat_id: chat, text: text.slice(0, 4000), disable_web_page_preview: true })
  });
  const r = JSON.parse(res.getContentText() || "{}");
  // Guruh "supergroup"ga aylansa, ID o'zgaradi: yangi ID'ni o'zi saqlab, qayta yuboradi
  const to = r.parameters && r.parameters.migrate_to_chat_id;
  if (!r.ok && to && String(to) !== String(chat)) {
    const props = PropertiesService.getScriptProperties();
    const list = tgChats_().map(c => String(c) === String(chat) ? String(to) : c);
    props.setProperty("TG_CHAT", list.join(","));
    console.log("TG_CHAT yangilandi: " + chat + " → " + to);
    return tgSend_(to, text);
  }
  if (!r.ok) throw new Error("Telegram " + res.getResponseCode() + ": " + (r.description || res.getContentText().slice(0, 200)));
  return r;
}

/* Qozog'iston sahifasidan (grano/kz/) kelgan lid */
function kz_(l) { return String(l.country || "").toUpperCase() === "KZ"; }

function tg_(l, amoId, amoErr) {
  if (!cfg_("TG_TOKEN", TG_TOKEN) || !tgChats_().length) return false;
  const text = (kz_(l) ? "🇰🇿 QOZOG'ISTON\n" : "") + tgText_(l.name, l.phone, l.region, l.family, l.goal) +
    (amoId ? "" : "\n\n⚠️ amoCRM'ga tushmadi. Shu yerdan ishlang!");
  let sent = 0;
  tgChats_().forEach(c => { try { tgSend_(c, text); sent++; } catch (e) { console.warn(e.message); } });
  return sent > 0;
}

/* Telegram guruhga qisqa xabar: telefonda scroll qilmasdan o'qiladi.
   Manba, UTM, havolalar va boshqa texnik ma'lumotlar faqat amoCRM izohida qoladi. */
function tgText_(name, phone, region, family, goal) {
  const v = x => (x && x !== "-") ? String(x) : "";
  return [
    "🆕 Yangi ariza",
    "👤 " + (v(name) || "-"),
    "📞 " + (v(phone) || "-"),
    v(goal) && "🎯 " + v(goal),
    v(family) && "👨‍👩‍👧 " + v(family),
    v(region) && "📍 " + v(region)
  ].filter(Boolean).join("\n");
}

/* 1-marta sozlash: botni guruhga qo'shing, guruhga /start yozing, keyin shu funksiyani "Выполнить" qiling.
   Guruh ID'sini topib TG_CHAT ga o'zi saqlaydi va guruhga sinov xabar yuboradi. */
function tgSetup() {
  const token = cfg_("TG_TOKEN", TG_TOKEN);
  if (!token) { Logger.log("Avval Свойства скрипта'ga TG_TOKEN qo'ying (@BotFather bergan token)."); return; }
  const base = "https://api.telegram.org/bot" + token;
  const me = JSON.parse(UrlFetchApp.fetch(base + "/getMe", { muteHttpExceptions: true }).getContentText());
  if (!me.ok) { Logger.log("Token noto'g'ri: " + JSON.stringify(me)); return; }
  const up = JSON.parse(UrlFetchApp.fetch(base + "/getUpdates", { muteHttpExceptions: true }).getContentText());
  const chats = {};
  (up.result || []).forEach(x => {
    const m = x.message || x.channel_post || x.my_chat_member || x.edited_message;
    if (m && m.chat) chats[m.chat.id] = m.chat;
  });
  const list = Object.keys(chats).map(id => chats[id]);
  list.forEach(c => Logger.log("Chat: " + c.id + " | " + (c.title || c.first_name || "") + " | " + c.type));
  const groups = list.filter(c => c.type !== "private");
  const pick = (groups.length ? groups : list).pop();
  if (!pick) { Logger.log("Bot @" + me.result.username + " hech qanday xabar olmagan. Botni guruhga qo'shing, guruhga /start@" + me.result.username + " yozing va qayta ishga tushiring."); return; }
  PropertiesService.getScriptProperties().setProperty("TG_CHAT", String(pick.id));
  tgSend_(pick.id, "✅ Grano sayt lidlari shu chatga tushadi.");
  Logger.log("Tayyor! TG_CHAT = " + pick.id + " (" + (pick.title || pick.first_name) + ") saqlandi. Guruhni tekshiring.");
}

/* Tekshirish: Telegram guruhga sinov lid keladi (amoCRM'ga yozmaydi). */
function testTelegram() {
  const ok = tg_({
    name: "Test Grano", phone: "+998900000000", region: "Toshkent shahri", family: "3–4 kishi",
    goal: "Oila salomatligi", lang: "uz", form: "hero", secs: 95,
    page: "https://elmun-technologies.github.io/grano/",
    utm: { utm_source: "facebook", utm_medium: "paid_social", utm_campaign: "TEST", utm_content: "Test reklama", placement: "Instagram_Reels" },
    device: "Mobil (iPhone, Instagram)"
  }, null, "sinov xabari");
  Logger.log(ok ? "Yuborildi — guruhni tekshiring." : "Yuborilmadi: TG_TOKEN/TG_CHAT ni tekshiring (avval tgSetup).");
}

/* amoCRM'ga tushmay, emailga kelgan lidlarni Telegram guruhga qayta yuborish.
   Shu funksiyani tanlab "Выполнить" bosing (1-marta Gmail'ga ruxsat so'raydi).
   Har bir xat faqat 1 marta yuboriladi — qayta ishga tushirsangiz, yangilarinigina yuboradi.
   TEST bilan boshlanadigan sinov lidlari o'tkazib yuboriladi. */
function resendFromGmail() {
  if (!cfg_("TG_TOKEN", TG_TOKEN) || !tgChats_().length) { Logger.log("Avval tgSetup ni ishga tushiring."); return; }
  const props = PropertiesService.getScriptProperties();
  const done = JSON.parse(props.getProperty("TG_RESENT") || "[]");
  const msgs = [];
  GmailApp.search('subject:"Grano: lid amoCRM" newer_than:7d', 0, 200).forEach(t =>
    t.getMessages().forEach(m => { if (/^Grano: lid amoCRM/.test(m.getSubject())) msgs.push(m); }));
  msgs.sort((a, b) => a.getDate() - b.getDate());

  let sent = 0, skipped = 0;
  msgs.forEach(m => {
    const id = m.getId();
    if (done.indexOf(id) >= 0) return;
    const body = m.getPlainBody().split(/\n\s*\nXato:/)[0].trim();
    const get = k => ((body.match(new RegExp("^" + k + ": (.*)$", "m")) || [])[1] || "-").trim();
    const name = get("Ism");
    if (/^test/i.test(name)) { done.push(id); skipped++; return; }
    const when = Utilities.formatDate(m.getDate(), TZ, "dd.MM.yyyy HH:mm");
    const text = "♻️ Kechikkan ariza · " + when + "\n" +
      tgText_(name, get("Telefon"), get("Hudud"), get("Oila"), get("Maqsad")).replace(/^🆕 Yangi ariza\n/, "");
    let ok = false;
    tgChats_().forEach(c => { try { tgSend_(c, text); ok = true; } catch (e) { Logger.log("Xato: " + e.message); } });
    if (!ok) return;
    done.push(id); sent++;
    props.setProperty("TG_RESENT", JSON.stringify(done.slice(-500)));
    Utilities.sleep(1500);   // Telegram cheklovi: guruhga daqiqasiga ~20 xabar
  });
  props.setProperty("TG_RESENT", JSON.stringify(done.slice(-500)));
  Logger.log("Topildi: " + msgs.length + " ta xat. Telegramga yuborildi: " + sent + " ta. Sinov (TEST) o'tkazildi: " + skipped + " ta.");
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

/* Facebook tekshiruvi: TEST_EVENT_CODE ni qo'yib, shu funksiyani ishga tushiring → Events Manager "Тестовые события"da Lead chiqadi. */
function testCapi() {
  const r = capi_({ name: "Test Grano", phone: "+998900000000", region: "Toshkent shahri", lang: "uz",
    event_id: "test-" + Date.now(), page: "https://elmun-technologies.github.io/grano/", ua: "Mozilla/5.0 (iPhone)" });
  Logger.log(r ? "Facebook javobi: " + JSON.stringify(r) : "CAPI_TOKEN qo'yilmagan");
}
