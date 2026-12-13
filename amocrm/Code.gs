/*
 * Grano Hydrogen sayti → amoCRM "Неразобранное".
 *
 * Faqat bitta ish qiling: pastdagi TOKEN qatoriga amoCRM tokenini qo'ying.
 */

const TOKEN = "BU_YERGA_TOKENNI_QOYING";
const DOMAIN = "shmannanov.amocrm.ru";


/* ---------- Pastini o'zgartirish shart emas ---------- */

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

function toAmo_(l) {
  const now = Math.floor(Date.now() / 1000);
  const tags = [{ name: "Sayt" }, { name: "Grano Hydrogen" }];
  if (l.lang) tags.push({ name: String(l.lang).toUpperCase() });
  if (l.utm_source) tags.push({ name: String(l.utm_source) });

  const res = api_("/api/v4/leads/unsorted/forms", [{
    source_name: "Sayt Grano Hydrogen",
    source_uid: "grano-" + now + "-" + Math.random().toString(36).slice(2, 8),
    created_at: now,
    _embedded: {
      leads: [{ name: "Grano Hydrogen — " + l.name, _embedded: { tags: tags } }],
      contacts: [{
        name: String(l.name),
        custom_fields_values: [{ field_code: "PHONE", values: [{ value: String(l.phone), enum_code: "MOB" }] }]
      }]
    },
    metadata: {
      form_id: "grano-hydrogen",
      form_name: "Grano Hydrogen sayt",
      form_page: String(l.page || "https://elmun-technologies.github.io/grano/"),
      form_sent_at: now,
      ip: "0.0.0.0",
      referer: String(l.source || "")
    }
  }]);

  // Mijoz javoblarini bitimga izoh qilib qo'yamiz
  const leadId = res._embedded.unsorted[0]._embedded.leads[0].id;
  api_("/api/v4/leads/" + leadId + "/notes", [{ note_type: "common", params: { text: text_(l) } }]);
  return leadId;
}

function api_(path, body) {
  let res, code;
  for (let i = 0; i < 3; i++) {
    res = UrlFetchApp.fetch("https://" + DOMAIN + path, {
      method: "post",
      contentType: "application/json",
      headers: { Authorization: "Bearer " + TOKEN.trim() },
      payload: JSON.stringify(body),
      muteHttpExceptions: true
    });
    code = res.getResponseCode();
    if (code !== 429 && code < 500) break;
    Utilities.sleep(1000 * (i + 1));
  }
  if (code < 200 || code >= 300) throw new Error("amoCRM " + code + ": " + res.getContentText().slice(0, 300));
  return JSON.parse(res.getContentText() || "{}");
}

function text_(l) {
  return [
    "Saytdan ariza — Grano Hydrogen",
    "Ism: " + l.name,
    "Telefon: " + l.phone,
    "Hudud: " + (l.region || "-"),
    "Oila: " + (l.family || "-"),
    "Maqsad: " + (l.goal || "-"),
    "Til: " + String(l.lang || "").toUpperCase(),
    "Reklama: " + (l.source || "to'g'ridan-to'g'ri"),
    l.utm_content ? "utm_content: " + l.utm_content : "",
    "Vaqt: " + (l.time || "")
  ].filter(String).join("\n");
}

function out_(ok) {
  return ContentService.createTextOutput(JSON.stringify({ ok: ok })).setMimeType(ContentService.MimeType.JSON);
}

/* Tekshirish: shu funksiyani tanlab "Выполнить" bosing. amoCRM "Неразобранное"da test lid paydo bo'ladi. */
function testLead() {
  toAmo_({ name: "Test Grano", phone: "+998900000000", region: "Toshkent shahri", family: "3–4 kishi",
    goal: "Oila salomatligi", lang: "uz", source: "test", time: new Date().toLocaleString() });
  Logger.log("Tayyor! amoCRM → Сделки → Неразобранное ni tekshiring.");
}
