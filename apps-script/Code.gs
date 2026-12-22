var SHEET_ID = '1VFjJV0vaSp1WX6r5R0WBa2nOPCUtxR4gVO44VMzJ36k';
var PRODUCTS_SHEET_ID = '1KIeUUlTkKuoGA7-BNkZf_-TALwJkbEa_X--4Q3KC_YI';
var NOTIFY_EMAIL = 'esraamshoaib3@gmail.com';
var ADMIN_KEY = 'nour-2027';
var STATUSES = ['جديد', 'مؤكد', 'اتشحن'];
var VISIBLE_COL = 'ظاهر';

// NOUR STORE - orders script + dashboard backend
// The file starts with English code and every comment is English, so nothing at
// the top is right-to-left text and pasting into the Apps Script editor never
// flips a quote. Arabic appears only inside quoted strings the shop shows.
//
// GET  ?action=orders&key=...    -> all orders
// GET  ?action=products&key=...  -> products and their visibility
// POST {action:"status", key, row, number, status}   -> change one order status
// POST {action:"product", key, name, visible}        -> show/hide one product
// POST (no action)                                   -> a new order, same as before
//
// After editing: Save, then Deploy > Manage deployments > Edit > Deploy.
// The /exec URL stays the same.

// Dashboard access code. Change it here, and use the new one on the dashboard.

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
function ok_(extra) {
  var out = { ok: true };
  for (var k in extra) {
    if (extra.hasOwnProperty(k)) out[k] = extra[k];
  }
  return json_(out);
}
function fail_(msg) {
  return json_({ ok: false, error: String(msg) });
}
function auth_(key) {
  return String(key || '') === String(ADMIN_KEY);
}

function ordersSheet_() {
  return SpreadsheetApp.openById(SHEET_ID).getSheets()[0];
}
function productsSheet_() {
  return SpreadsheetApp.openById(PRODUCTS_SHEET_ID).getSheets()[0];
}

/* ---------- orders ---------- */
function header_(sheet) {
  var width = Math.max(sheet.getLastColumn(), 1);
  return sheet.getRange(1, 1, 1, width).getValues()[0].map(function (h) {
    return String(h || '').trim();
  });
}
function colOf_(head, names, fallback) {
  for (var i = 0; i < names.length; i++) {
    var at = head.indexOf(names[i]);
    if (at >= 0) return at;
  }
  return fallback;
}
function asText_(v) {
  if (v instanceof Date) {
    return Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm');
  }
  return v == null ? '' : String(v);
}

function ordersPayload_() {
  var sheet = ordersSheet_();
  var last = sheet.getLastRow();
  if (last < 2) return { ok: true, orders: [], statuses: STATUSES };
  var head = header_(sheet);
  var c = {
    number: colOf_(head, ['رقم الطلب', 'الطلب', 'Number'], 0),
    at: colOf_(head, ['التاريخ', 'التاريخ والوقت', 'Date'], 1),
    name: colOf_(head, ['الاسم', 'اسم العميل', 'العميل'], 2),
    phone: colOf_(head, ['الموبايل', 'الموبيل', 'الهاتف', 'التليفون'], 3),
    city: colOf_(head, ['المحافظة', 'المدينة'], 4),
    address: colOf_(head, ['العنوان'], 5),
    payment: colOf_(head, ['الدفع', 'طريقة الدفع'], 6),
    notes: colOf_(head, ['ملاحظات'], 7),
    items: colOf_(head, ['القطع', 'الأصناف', 'المنتجات'], 8),
    total: colOf_(head, ['الإجمالي', 'المجموع', 'السعر'], 9),
    status: colOf_(head, ['الحالة', 'حالة الطلب', 'Status'], head.length - 1)
  };
  var values = sheet.getRange(2, 1, last - 1, Math.max(head.length, 1)).getValues();
  var orders = values.map(function (r, i) {
    return {
      row: i + 2,
      number: asText_(r[c.number]),
      at: asText_(r[c.at]),
      name: asText_(r[c.name]),
      phone: asText_(r[c.phone]),
      city: asText_(r[c.city]),
      address: asText_(r[c.address]),
      payment: asText_(r[c.payment]),
      notes: asText_(r[c.notes]),
      items: asText_(r[c.items]),
      total: Number(String(r[c.total]).replace(/[^\d.-]/g, '')) || 0,
      status: asText_(r[c.status]) || 'جديد'
    };
  }).filter(function (o) {
    return o.number || o.name;
  });
  return { ok: true, orders: orders.reverse(), statuses: STATUSES, statusCol: c.status + 1 };
}

/* ---------- products ---------- */
function productsPayload_() {
  var sheet = productsSheet_();
  var last = sheet.getLastRow();
  var head = header_(sheet);
  var visCol = head.indexOf(VISIBLE_COL);
  var c = {
    type: head.indexOf('النوع'),
    name: head.indexOf('الاسم'),
    cat: head.indexOf('القسم'),
    price: head.indexOf('السعر')
  };
  var width = Math.max(sheet.getLastColumn(), 1);
  var rows = last > 1 ? sheet.getRange(2, 1, last - 1, width).getValues() : [];
  var products = [];
  rows.forEach(function (r, i) {
    var type = c.type >= 0 ? String(r[c.type] || '').trim() : '';
    if (type === 'إعداد') return;
    var name = c.name >= 0 ? String(r[c.name] || '').trim() : '';
    if (!name) return;
    var price = c.price >= 0 ? Number(String(r[c.price]).replace(/[^\d.-]/g, '')) || 0 : 0;
    var flag = visCol >= 0 ? String(r[visCol] || '').trim() : '';
    products.push({
      row: i + 2,
      name: name,
      category: c.cat >= 0 ? String(r[c.cat] || '').trim() : '',
      price: price,
      live: price > 0,
      visible: flag !== 'لا',
      flag: flag
    });
  });
  return { ok: true, products: products, hasVisibleColumn: visCol >= 0, visibleCol: visCol + 1 };
}

/* ---------- change one order status ---------- */
function setStatus_(data) {
  var status = String(data.status || '').trim();
  if (STATUSES.indexOf(status) < 0) return { ok: false, error: 'status' };
  var sheet = ordersSheet_();
  var head = header_(sheet);
  var statusCol = colOf_(head, ['الحالة', 'حالة الطلب', 'Status'], head.length - 1) + 1;
  var numberCol = colOf_(head, ['رقم الطلب', 'الطلب', 'Number'], 0) + 1;
  var row = Number(data.row || 0);
  var last = sheet.getLastRow();
  if (!(row > 1 && row <= last)) {
    var numbers = sheet.getRange(2, numberCol, Math.max(last - 1, 1), 1).getValues();
    row = 0;
    for (var i = 0; i < numbers.length; i++) {
      if (String(numbers[i][0]).trim() === String(data.number || '').trim()) {
        row = i + 2;
        break;
      }
    }
  }
  if (!(row > 1)) return { ok: false, error: 'not found' };
  var check = String(sheet.getRange(row, numberCol).getValue()).trim();
  if (data.number && check && check !== String(data.number).trim()) {
    return { ok: false, error: 'mismatch' };
  }
  sheet.getRange(row, statusCol).setValue(status);
  return { ok: true, row: row, status: status };
}

/* ---------- show / hide one product ---------- */
function setProductVisible_(data) {
  var sheet = productsSheet_();
  var head = header_(sheet);
  var nameCol = head.indexOf('الاسم');
  if (nameCol < 0) return { ok: false, error: 'no name column' };
  var visCol = head.indexOf(VISIBLE_COL);
  if (visCol < 0) {
    visCol = head.length;
    sheet.getRange(1, visCol + 1).setValue(VISIBLE_COL);
  }
  var last = sheet.getLastRow();
  var names = sheet.getRange(2, nameCol + 1, Math.max(last - 1, 1), 1).getValues();
  var row = 0;
  for (var i = 0; i < names.length; i++) {
    if (String(names[i][0]).trim() === String(data.name || '').trim()) {
      row = i + 2;
      break;
    }
  }
  if (!row) return { ok: false, error: 'not found' };
  sheet.getRange(row, visCol + 1).setValue(data.visible ? 'نعم' : 'لا');
  return { ok: true, row: row, visible: !!data.visible };
}

/* ---------- new order (same behaviour as before) ---------- */
function doPost(e) {
  var data;
  try {
    data = JSON.parse(e.postData.contents);
  } catch (err) {
    return fail_('bad json');
  }

  if (data.action === 'status' || data.action === 'product') {
    if (!auth_(data.key)) return fail_('auth');
    if (data.action === 'status') return json_(setStatus_(data));
    return json_(setProductVisible_(data));
  }

  try {
    var ss = SpreadsheetApp.openById(SHEET_ID);
    var sh = ss.getSheets()[0];
    var c = data.customer || {};
    var items = (data.items || []).map(function (l) {
      var line = '- ' + l.name;
      if (l.size) line = line + ' / ' + l.size;
      if (l.color) line = line + ' / ' + l.color;
      return line + ' x ' + l.qty + ' = ' + l.lineTotal;
    }).join('\n');
    sh.appendRow([
      data.number || '',
      new Date(),
      c.name || '',
      "'" + (c.phone || ''),
      c.city || '',
      c.address || '',
      data.paymentLabel || '',
      c.notes || '',
      items,
      data.total || 0,
      STATUSES[0]
    ]);
    if (NOTIFY_EMAIL) {
      MailApp.sendEmail({
        to: NOTIFY_EMAIL,
        subject: 'New order ' + (data.number || '') + ' - ' + (c.name || ''),
        body: (data.message || items) + '\n\n' + ss.getUrl()
      });
    }
    return ok_({ number: data.number });
  } catch (err) {
    return fail_(String(err));
  }
}

function doGet(e) {
  var p = (e && e.parameter) || {};
  var action = p.action || '';
  if (!action) return json_({ ok: true });
  if (!auth_(p.key)) return fail_('auth');
  try {
    if (action === 'orders') return json_(ordersPayload_());
    if (action === 'products') return json_(productsPayload_());
    return fail_('unknown action');
  } catch (err) {
    return fail_(String(err));
  }
}
