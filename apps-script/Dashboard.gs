// NOUR STORE - dashboard backend (small on purpose: paste it in a fresh project)
// It only serves the dashboard. The shop keeps posting orders to its own script,
// so nothing here can affect order intake.
//
// GET  ?action=orders&key=...    -> all orders
// GET  ?action=products&key=...  -> products and visibility
// POST {action:"status", key, row, number, status}  -> change one order status
// POST {action:"product", key, name, visible}       -> show/hide one product
//
// Deploy: Deploy > New deployment > Web app > Execute as: me > Who has access: Anyone
// Then send the /exec URL.

var ORDERS_SHEET_ID = '1VFjJV0vaSp1WX6r5R0WBa2nOPCUtxR4gVO44VMzJ36k';
var PRODUCTS_SHEET_ID = '1KIeUUlTkKuoGA7-BNkZf_-TALwJkbEa_X--4Q3KC_YI';
var ADMIN_KEY = 'nour-2027';
var STATUSES = ['جديد', 'مؤكد', 'اتشحن'];
var VISIBLE_COL = 'ظاهر';

function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
function auth_(k) {
  return String(k || '') === String(ADMIN_KEY);
}
function sheet_(id) {
  return SpreadsheetApp.openById(id).getSheets()[0];
}
function head_(sh) {
  var w = Math.max(sh.getLastColumn(), 1);
  return sh.getRange(1, 1, 1, w).getValues()[0].map(function (h) {
    return String(h || '').trim();
  });
}
function col_(head, names, fallback) {
  for (var i = 0; i < names.length; i++) {
    var at = head.indexOf(names[i]);
    if (at >= 0) return at;
  }
  return fallback;
}
function text_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm');
  return v == null ? '' : String(v);
}

function orders_() {
  var sh = sheet_(ORDERS_SHEET_ID);
  var last = sh.getLastRow();
  if (last < 2) return { ok: true, orders: [], statuses: STATUSES };
  var head = head_(sh);
  var c = {
    number: col_(head, ['رقم الطلب', 'الطلب'], 0),
    at: col_(head, ['التاريخ'], 1),
    name: col_(head, ['الاسم', 'اسم العميل'], 2),
    phone: col_(head, ['الموبايل', 'الموبيل', 'الهاتف'], 3),
    city: col_(head, ['المحافظة'], 4),
    address: col_(head, ['العنوان'], 5),
    payment: col_(head, ['الدفع'], 6),
    notes: col_(head, ['ملاحظات'], 7),
    items: col_(head, ['القطع'], 8),
    total: col_(head, ['الإجمالي'], 9),
    status: col_(head, ['الحالة'], head.length - 1)
  };
  var rows = sh.getRange(2, 1, last - 1, Math.max(head.length, 1)).getValues();
  var list = rows.map(function (r, i) {
    return {
      row: i + 2,
      number: text_(r[c.number]),
      at: text_(r[c.at]),
      name: text_(r[c.name]),
      phone: text_(r[c.phone]),
      city: text_(r[c.city]),
      address: text_(r[c.address]),
      payment: text_(r[c.payment]),
      notes: text_(r[c.notes]),
      items: text_(r[c.items]),
      total: Number(String(r[c.total]).replace(/[^\d.-]/g, '')) || 0,
      status: text_(r[c.status]) || 'جديد'
    };
  }).filter(function (o) {
    return o.number || o.name;
  });
  return { ok: true, orders: list.reverse(), statuses: STATUSES };
}

function products_() {
  var sh = sheet_(PRODUCTS_SHEET_ID);
  var last = sh.getLastRow();
  var head = head_(sh);
  var vis = head.indexOf(VISIBLE_COL);
  var iName = head.indexOf('الاسم');
  var iType = head.indexOf('النوع');
  var iCat = head.indexOf('القسم');
  var iPrice = head.indexOf('السعر');
  var w = Math.max(sh.getLastColumn(), 1);
  var rows = last > 1 ? sh.getRange(2, 1, last - 1, w).getValues() : [];
  var list = [];
  rows.forEach(function (r, i) {
    if (iType >= 0 && String(r[iType] || '').trim() === 'إعداد') return;
    var name = iName >= 0 ? String(r[iName] || '').trim() : '';
    if (!name) return;
    var price = iPrice >= 0 ? Number(String(r[iPrice]).replace(/[^\d.-]/g, '')) || 0 : 0;
    var flag = vis >= 0 ? String(r[vis] || '').trim() : '';
    list.push({
      row: i + 2,
      name: name,
      category: iCat >= 0 ? String(r[iCat] || '').trim() : '',
      price: price,
      live: price > 0,
      visible: flag !== 'لا'
    });
  });
  return { ok: true, products: list, hasVisibleColumn: vis >= 0 };
}

function setStatus_(d) {
  var status = String(d.status || '').trim();
  if (STATUSES.indexOf(status) < 0) return { ok: false, error: 'status' };
  var sh = sheet_(ORDERS_SHEET_ID);
  var head = head_(sh);
  var statusCol = col_(head, ['الحالة'], head.length - 1) + 1;
  var numberCol = col_(head, ['رقم الطلب', 'الطلب'], 0) + 1;
  var row = Number(d.row || 0);
  var last = sh.getLastRow();
  if (!(row > 1 && row <= last)) {
    var nums = sh.getRange(2, numberCol, Math.max(last - 1, 1), 1).getValues();
    row = 0;
    for (var i = 0; i < nums.length; i++) {
      if (String(nums[i][0]).trim() === String(d.number || '').trim()) {
        row = i + 2;
        break;
      }
    }
  }
  if (!(row > 1)) return { ok: false, error: 'not found' };
  var check = String(sh.getRange(row, numberCol).getValue()).trim();
  if (d.number && check && check !== String(d.number).trim()) return { ok: false, error: 'mismatch' };
  sh.getRange(row, statusCol).setValue(status);
  return { ok: true, row: row, status: status };
}

function setProduct_(d) {
  var sh = sheet_(PRODUCTS_SHEET_ID);
  var head = head_(sh);
  var nameCol = head.indexOf('الاسم');
  if (nameCol < 0) return { ok: false, error: 'no name column' };
  var vis = head.indexOf(VISIBLE_COL);
  if (vis < 0) {
    vis = head.length;
    sh.getRange(1, vis + 1).setValue(VISIBLE_COL);
  }
  var last = sh.getLastRow();
  var names = sh.getRange(2, nameCol + 1, Math.max(last - 1, 1), 1).getValues();
  var row = 0;
  for (var i = 0; i < names.length; i++) {
    if (String(names[i][0]).trim() === String(d.name || '').trim()) {
      row = i + 2;
      break;
    }
  }
  if (!row) return { ok: false, error: 'not found' };
  sh.getRange(row, vis + 1).setValue(d.visible ? 'نعم' : 'لا');
  return { ok: true, row: row, visible: !!d.visible };
}

function doGet(e) {
  var p = (e && e.parameter) || {};
  var action = p.action || '';
  if (!action) return out_({ ok: true });
  if (!auth_(p.key)) return out_({ ok: false, error: 'auth' });
  try {
    if (action === 'orders') return out_(orders_());
    if (action === 'products') return out_(products_());
    return out_({ ok: false, error: 'unknown action' });
  } catch (err) {
    return out_({ ok: false, error: String(err) });
  }
}

function doPost(e) {
  var d;
  try {
    d = JSON.parse(e.postData.contents);
  } catch (err) {
    return out_({ ok: false, error: 'bad json' });
  }
  if (!auth_(d.key)) return out_({ ok: false, error: 'auth' });
  try {
    if (d.action === 'status') return out_(setStatus_(d));
    if (d.action === 'product') return out_(setProduct_(d));
    return out_({ ok: false, error: 'unknown action' });
  } catch (err) {
    return out_({ ok: false, error: String(err) });
  }
}
