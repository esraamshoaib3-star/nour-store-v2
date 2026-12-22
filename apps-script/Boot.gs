// NOUR STORE DASHBOARD LAUNCHER
// Paste this whole file, save, then Deploy > New deployment > Web app,
// Execute as: me, Who has access: Anyone. Nothing else to edit, ever.
// It downloads the real dashboard code from the shop's own site and runs it,
// so this file stays the same even when the dashboard changes.
// The shop's order script is untouched: orders keep arriving as they do now.
var CODE_URL = 'https://esraamshoaib3-star.github.io/nour-store-v2/apps-script/Dashboard.gs';

function doGet(e) { return boot_(e); }
function doPost(e) { return boot_(e); }

function boot_(e) {
  var src = UrlFetchApp.fetch(CODE_URL + '?t=' + Date.now(), { muteHttpExceptions: true }).getContentText();
  if (!src || src.indexOf('function doGet') < 0) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: 'code fetch failed' }))
      .setMimeType(ContentService.MimeType.JSON);
  }
  eval(src + '\n;globalThis.__nour = { get: doGet, post: doPost };');
  return (e && e.postData) ? globalThis.__nour.post(e) : globalThis.__nour.get(e);
}
