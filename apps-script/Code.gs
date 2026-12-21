/**
 * نور ستور — استقبال الطلبات من الموقع
 * بيربط الموقع بشيت «نور ستور — الطلبات (خاص)».
 * الطريقة كاملة في SETUP-ORDERS.md
 */
var SHEET_NAME = 'الطلبات';
var NOTIFY_EMAIL = 'esraamshoaib3@gmail.com';

function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sh = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
    if (sh.getLastRow() === 0) {
      sh.appendRow(['رقم الطلب','التاريخ','الاسم','الموبايل','المحافظة','العنوان','الدفع','ملاحظات','القطع','الإجمالي','الحالة']);
    }
    var items = (data.items || []).map(function (l) {
      return '• ' + l.name + (l.size ? ' / ' + l.size : '') + (l.color ? ' / ' + l.color : '') + ' × ' + l.qty + ' = ' + l.lineTotal + ' ج.م';
    }).join('\n');
    var c = data.customer || {};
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
      'جديد'
    ]);
    if (NOTIFY_EMAIL) {
      MailApp.sendEmail({
        to: NOTIFY_EMAIL,
        subject: 'طلب جديد ' + (data.number || '') + ' — ' + (c.name || ''),
        body: (data.message || items) + '\n\nشيت الطلبات: ' + ss.getUrl()
      });
    }
    return ContentService.createTextOutput(JSON.stringify({ ok: true, number: data.number }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function doGet() {
  return ContentService.createTextOutput(JSON.stringify({ ok: true, service: 'nour-store-orders' }))
    .setMimeType(ContentService.MimeType.JSON);
}
