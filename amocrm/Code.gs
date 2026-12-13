/**
 * Grano Hydrogen — saytdan kelgan lidni amoCRM'ga yuboruvchi ko'prik.
 *
 * Sayt -> shu skript (Google Apps Script, veb-ilova) -> amoCRM API v4.
 * amoCRM tokeni sayt kodida emas, shu skriptning "Script properties" qismida yashirin turadi.
 *
 * Script properties (Loyiha sozlamalari -> Script properties):
 *   AMO_DOMAIN       majburiy. Masalan: grano.amocrm.ru (yoki grano.kommo.com)
 *   AMO_TOKEN        majburiy. amoCRM integratsiyasining "Uzoq muddatli token"i
 *   AMO_PIPELINE_ID  ixtiyoriy. Qaysi voronkaga tushsin (bo'lmasa — asosiy voronka)
 *   AMO_STATUS_ID    ixtiyoriy. Voronkaning qaysi bosqichiga tushsin
 *   AMO_USER_ID      ixtiyoriy. Mas'ul menejer ID'si
 *   TG_BOT_TOKEN     ixtiyoriy. Telegramga ham xabar yuborish uchun
 *   TG_CHAT_ID       ixtiyoriy.
 *
 * Har bir lid, amoCRM ishlasa ham, ishlamasa ham, avval zaxira jadvalga yoziladi
 * (skript jadval ichida bo'lsa — o'sha jadval, alohida bo'lsa — "Grano lidlar" jadvali o'zi yaratiladi).
 * Shunda hech bir ariza yo'qolmaydi.
 */

var SHEET_NAME = "Lidlar";
var HEAD = ["Vaqt", "Ism", "Telefon", "Til", "Hudud", "Oila", "Maqsad", "Tugma",
  "utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid", "amoCRM"];

function doPost(e) {
  var lead;
  try {
    lead = JSON.parse((e && e.postData && e.postData.contents) || "{}");
  } catch (err) {
    return out_({ ok: false, error: "bad json" });
  }
  if (!lead.phone || !lead.name) return out_({ ok: false, error: "empty" });
  lead = clean_(lead);

  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  var row;
  try {
    // Bir xil raqamdan 2 daqiqa ichida takroriy so'rov kelsa — e'tiborsiz qoldiramiz
    var cache = CacheService.getScriptCache();
    var key = "p" + lead.phone.replace(/\D/g, "");
    if (cache.get(key)) return out_({ ok: true, dup: true });
    cache.put(key, "1", 120);
    try { row = backup_(lead); } catch (err) { row = 0; }
  } finally {
    lock.releaseLock();
  }

  var status;
  try {
    var id = toAmo_(lead);
    status = "OK #" + id;
  } catch (err) {
    status = "XATO: " + String(err && err.message || err).slice(0, 300);
  }
  mark_(row, status);
  try { toTelegram_(lead, status); } catch (err) {}
  return out_({ ok: status.indexOf("OK") === 0 });
}

function doGet() {
  return out_({ ok: true, service: "grano-lead" });
}

/* ---------- amoCRM ---------- */

function toAmo_(lead) {
  var P = PropertiesService.getScriptProperties();
  var domain = String(P.getProperty("AMO_DOMAIN") || "").replace(/^https?:\/\//, "").replace(/\/.*$/, "");
  var token = P.getProperty("AMO_TOKEN");
  if (!domain || !token) throw new Error("AMO_DOMAIN yoki AMO_TOKEN kiritilmagan");
  var base = "https://" + domain + "/api/v4";
  var pipeline = num_(P.getProperty("AMO_PIPELINE_ID"));
  var status = num_(P.getProperty("AMO_STATUS_ID"));
  var user = num_(P.getProperty("AMO_USER_ID"));

  var tags = [{ name: "Sayt" }, { name: "Grano Hydrogen" }];
  if (lead.lang) tags.push({ name: lead.lang.toUpperCase() });
  if (lead.utm_source) tags.push({ name: lead.utm_source });

  var deal = {
    name: "Grano Hydrogen — " + lead.name,
    _embedded: { tags: tags }
  };
  if (pipeline) deal.pipeline_id = pipeline;
  if (status) deal.status_id = status;
  if (user) deal.responsible_user_id = user;

  // Shu raqamli kontakt bor bo'lsa — yangisini ochmay, bitimni unga bog'laymiz
  var contactId = findContact_(base, token, lead.phone);
  var leadId;
  if (contactId) {
    deal._embedded.contacts = [{ id: contactId }];
    var r1 = api_(base + "/leads", token, "post", [deal]);
    leadId = r1._embedded.leads[0].id;
  } else {
    var contact = {
      name: lead.name,
      custom_fields_values: [{ field_code: "PHONE", values: [{ value: lead.phone, enum_code: "MOB" }] }]
    };
    if (user) contact.responsible_user_id = user;
    deal._embedded.contacts = [contact];
    var r2 = api_(base + "/leads/complex", token, "post", [deal]);
    leadId = r2[0].id;
  }

  api_(base + "/leads/" + leadId + "/notes", token, "post", [{
    note_type: "common",
    params: { text: noteText_(lead) }
  }]);
  return leadId;
}

function findContact_(base, token, phone) {
  var digits = phone.replace(/\D/g, "");
  var res = api_(base + "/contacts?limit=10&query=" + encodeURIComponent(digits.slice(-9)), token, "get");
  var list = (res && res._embedded && res._embedded.contacts) || [];
  for (var i = 0; i < list.length; i++) {
    var f = list[i].custom_fields_values || [];
    for (var j = 0; j < f.length; j++) {
      if (f[j].field_code !== "PHONE") continue;
      for (var k = 0; k < f[j].values.length; k++) {
        var v = String(f[j].values[k].value || "").replace(/\D/g, "");
        if (v.slice(-9) === digits.slice(-9)) return list[i].id;
      }
    }
  }
  return null;
}

function api_(url, token, method, body) {
  var opt = {
    method: method,
    headers: { Authorization: "Bearer " + token },
    muteHttpExceptions: true
  };
  if (body) { opt.contentType = "application/json"; opt.payload = JSON.stringify(body); }
  var res, code;
  for (var t = 0; t < 3; t++) {
    res = UrlFetchApp.fetch(url, opt);
    code = res.getResponseCode();
    if (code !== 429 && code < 500) break;
    Utilities.sleep(1000 * (t + 1));
  }
  if (code === 204) return null; // qidiruvda hech narsa topilmadi
  if (code < 200 || code >= 300) throw new Error("amoCRM " + code + ": " + res.getContentText().slice(0, 200));
  var txt = res.getContentText();
  return txt ? JSON.parse(txt) : null;
}

function noteText_(l) {
  return [
    "Saytdan ariza — Grano Hydrogen",
    "Ism: " + l.name,
    "Telefon: " + l.phone,
    "Hudud: " + l.region,
    "Oila: " + l.family,
    "Maqsad: " + l.goal,
    "Til: " + (l.lang || "").toUpperCase(),
    "Tugma: " + l.form,
    "Manba: " + (l.source || "to'g'ridan-to'g'ri"),
    l.utm_content ? "utm_content: " + l.utm_content : "",
    l.utm_term ? "utm_term: " + l.utm_term : "",
    l.fbclid ? "fbclid: " + l.fbclid : "",
    "Vaqt: " + l.time
  ].filter(String).join("\n");
}

/* ---------- Zaxira jadval ---------- */

// Skript jadval ichidan ochilgan bo'lsa — o'sha jadval. Alohida loyiha bo'lsa —
// birinchi lidda "Grano lidlar" jadvali o'zi yaratiladi (Google Drive'ingizda).
function sheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) {
    var P = PropertiesService.getScriptProperties();
    var id = P.getProperty("SHEET_ID");
    if (id) ss = SpreadsheetApp.openById(id);
    else { ss = SpreadsheetApp.create("Grano lidlar"); P.setProperty("SHEET_ID", ss.getId()); }
  }
  return ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
}

function backup_(l) {
  var sh = sheet_();
  if (sh.getLastRow() === 0) { sh.appendRow(HEAD); sh.setFrozenRows(1); }
  // "'" — jadval matnni formula yoki son deb o'qib qolmasligi uchun
  var t = function (v) { return /^[=+\-@]/.test(v) ? "'" + v : v; };
  sh.appendRow([l.time, t(l.name), "'" + l.phone, (l.lang || "").toUpperCase(), l.region, l.family, l.goal, l.form,
    t(l.utm_source), t(l.utm_medium), t(l.utm_campaign), t(l.utm_content), t(l.utm_term), t(l.fbclid), "..."]);
  return sh.getLastRow();
}

function mark_(row, status) {
  if (!row) return;
  try { sheet_().getRange(row, HEAD.length).setValue(status); } catch (err) {}
}

/* ---------- Telegram (ixtiyoriy) ---------- */

function toTelegram_(l, status) {
  var P = PropertiesService.getScriptProperties();
  var bot = P.getProperty("TG_BOT_TOKEN"), chat = P.getProperty("TG_CHAT_ID");
  if (!bot || !chat) return;
  UrlFetchApp.fetch("https://api.telegram.org/bot" + bot + "/sendMessage", {
    method: "post", contentType: "application/json", muteHttpExceptions: true,
    payload: JSON.stringify({ chat_id: chat, text: noteText_(l) + "\namoCRM: " + status })
  });
}

/* ---------- Yordamchilar ---------- */

function clean_(l) {
  var keys = ["time", "name", "phone", "region", "family", "goal", "lang", "form", "page", "source",
    "utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid"];
  var o = {};
  keys.forEach(function (k) { o[k] = String(l[k] == null ? "" : l[k]).slice(0, 300).trim(); });
  return o;
}

function num_(v) { var n = parseInt(v, 10); return isNaN(n) ? 0 : n; }

function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

/** Sozlamani tekshirish: muharrirda shu funksiyani tanlab "Run" bosing. */
function testLead() {
  var r = doPost({ postData: { contents: JSON.stringify({
    time: "test", name: "Test Grano", phone: "+998900000000", region: "Toshkent shahri",
    family: "3–4 kishi", goal: "Oila salomatligi", lang: "uz", form: "test", source: "test"
  }) } });
  Logger.log(r.getContent());
}

/** Voronka va bosqich ID'larini ko'rish: shu funksiyani tanlab "Run" bosing, natija "Execution log"da chiqadi. */
function showPipelines() {
  var P = PropertiesService.getScriptProperties();
  var domain = String(P.getProperty("AMO_DOMAIN") || "").replace(/^https?:\/\//, "").replace(/\/.*$/, "");
  var res = api_("https://" + domain + "/api/v4/leads/pipelines", P.getProperty("AMO_TOKEN"), "get");
  res._embedded.pipelines.forEach(function (p) {
    Logger.log("VORONKA: " + p.name + "  ->  AMO_PIPELINE_ID = " + p.id);
    p._embedded.statuses.forEach(function (st) {
      Logger.log("    bosqich: " + st.name + "  ->  AMO_STATUS_ID = " + st.id);
    });
  });
}
