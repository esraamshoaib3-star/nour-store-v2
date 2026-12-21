var SHEET_ID = '1VFjJV0vaSp1WX6r5R0WBa2nOPCUtxR4gVO44VMzJ36k';
var NOTIFY_EMAIL = 'esraamshoaib3@gmail.com';

function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);
    var ss = SpreadsheetApp.openById(SHEET_ID);
    var sh = ss.getSheets()[0];
    var c = data.customer || {};
    var items = (data.items || []).map(function (l) {
      var line = '- ' + l.name;
      if (l.size) { line = line + ' / ' + l.size; }
      if (l.color) { line = line + ' / ' + l.color; }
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
      '\u062C\u062F\u064A\u062F'
    ]);
    if (NOTIFY_EMAIL) {
      MailApp.sendEmail({
        to: NOTIFY_EMAIL,
        subject: 'New order ' + (data.number || '') + ' - ' + (c.name || ''),
        body: (data.message || items) + '\n\n' + ss.getUrl()
      });
    }
    return ContentService.createTextOutput(JSON.stringify({ ok: true, number: data.number })).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: String(err) })).setMimeType(ContentService.MimeType.JSON);
  }
}

function doGet() {
  return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
}
