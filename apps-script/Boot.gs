// NOUR STORE - dashboard launcher (5 lines: paste this one)
// It downloads the real dashboard code from the shop's own site and runs it,
// so this file never needs editing again. The shop's order script is untouched.
var CODE_URL = 'https://esraamshoaib3-star.github.io/nour-store-v2/apps-script/Dashboard.gs';
function doGet(e) { return boot_(e); }
function doPost(e) { return boot_(e); }
function boot_(e) {
  var src = UrlFetchApp.fetch(CODE_URL + '?t=' + Date.now(), { muteHttpExceptions: true }).getContentText();
  if (!src || src.indexOf('function doGet') < 0) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: 'code fetch failed' })).setMimeType(ContentService.MimeType.JSON);
  }
  eval(src + '\n;globalThis.__nour = { get: doGet, post: doPost };');
  return (e && e.postData) ? globalThis.__nour.post(e) : globalThis.__nour.get(e);
}
