/* ============================================================
   نور ستور — النسخة الجديدة (شكل المتجر الكامل)
   ملف البيانات والمنطق: الشيت، السلة، المفضلة، الطلبات
   ============================================================ */

const BUILD = "1797959216";
const CACHE_TTL_MS = 5 * 60 * 1000;
const SHEET_TIMEOUT_MS = 8000;

const CONFIG = {
  // شيت العميلة (نفس شيت نور ستور الحالي). الأعمدة بتتقري بالاسم مش بالترتيب.
  sheetCsv: "https://docs.google.com/spreadsheets/d/1KIeUUlTkKuoGA7-BNkZf_-TALwJkbEa_X--4Q3KC_YI/export?format=csv&gid=0",
  // شريط النسخة التجريبية. خليه false لما المتجر يبقى حقيقي.
  demoRibbon: false,
  demoText: "نسخة تجريبية: الصور للعرض بس. الطلب بيتبعت للمتجر على واتساب.",
  // كود الخصم المذكور في إعلان الشيت. غيّريه أو سيبيه فاضي لو مش عايزينه.
  promo: { code: "WELCOME10", percent: 10 },
  // النسخة التجريبية مش بتستخدم رقم واتساب حقيقي. لما يبقى فيه رقم شغل رسمي،
  // خلي useSheetWhatsapp = true (أو حط الرقم في waFallback) وامسحي رقم العيّنة ده.
  useSheetWhatsapp: true,
  waFallback: "201000000000",
  currency: "ج.م",
  // رابط تطبيق Apps Script اللي بيستقبل الطلبات (خطوات SETUP-ORDERS.md).
  // فاضي = الطلب بيروح على واتساب زي الأول.
  orderEndpoint: "https://script.google.com/macros/s/AKfycbyQgc0eOR7Z3cZW5TidVPqpUBtF5eZY7EkocYyKo4uy3pGtPolAFb5Kp_IkLHMOYpMUTg/exec",
  freeShipDefault: 0,
  // صور المتجر كلها من صورها (مجلد img/)، وبتتغير من الشيت من غير كود.
  // لو القطعة مالها صورة في عمود «الصورة»، بتظهر بصورة قسمها.
  categoryImages: { "حريمي": "img/cat-her.webp", "رجالي": "img/cat-men.webp", "كاجوال": "img/cat-casual.webp" },
  heroImage: "img/hero.webp",
  lookImages: ["img/look1.webp", "img/c3.webp", "img/look3.webp"],
  aboutImage: "img/about-store.webp",
  bandImage: "img/band-rack.webp",
  genericImage: "img/look1.webp"
};

const LS = {
  cart: "nour_store_cart_v2",
  wish: "nour_store_wishlist_v2",
  sheet: "nour_store_sheet_v2",
  profile: "nour_store_profile_v2",
  orders: "nour_store_orders_v2",
  news: "nour_store_newsletter_v2",
  promo: "nour_store_promo_v2"
};

const state = {
  settings: {},
  products: [],
  cart: [],
  wishlist: [],
  profile: {},
  orders: [],
  promo: null,
  loading: true,
  error: "",
  sheetOk: false,
  notices: [],
  lastRoute: "",
  sendingNumber: ""
};

/* ---------------- أدوات صغيرة ---------------- */
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

function esc(v) {
  return String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function money(n) {
  const v = Math.round(Number(n) || 0);
  return v.toLocaleString("en-US") + " " + CONFIG.currency;
}
function num(v) {
  const n = parseFloat(String(v == null ? "" : v).replace(/[^\d.-]/g, ""));
  return isFinite(n) ? n : 0;
}
function hashId(str) {
  let h = 5381;
  for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) >>> 0;
  return "n" + h.toString(36);
}
function safeGet(key, fallback) {
  try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; }
  catch (e) { return fallback; }
}
function safeSet(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); return true; }
  catch (e) { return false; }
}
function slugCat(s) { return String(s || "").trim(); }

/* ---------------- قراءة الشيت ---------------- */
function parseCSV(text) {
  const rows = [];
  let row = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"') {
        if (text[i + 1] === '"') { cell += '"'; i++; } else q = false;
      } else cell += ch;
    } else {
      if (ch === '"') q = true;
      else if (ch === ",") { row.push(cell); cell = ""; }
      else if (ch === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; }
      else if (ch === "\r") { /* skip */ }
      else cell += ch;
    }
  }
  if (cell.length || row.length) { row.push(cell); rows.push(row); }
  return rows.filter(r => r.some(c => String(c).trim() !== ""));
}

function normImage(src) {
  const s = String(src || "").trim();
  if (!s) return "";
  const drive = s.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?id=)([A-Za-z0-9_-]{10,})/);
  if (drive) return "https://drive.google.com/thumbnail?id=" + drive[1] + "&sz=w1200";
  if (/^https?:\/\//i.test(s)) return s;
  if (/^(img\/|\.\/|\/)/.test(s)) return s + "?v=" + BUILD;
  return "";
}

function buildFromRows(rows) {
  const head = rows[0].map(h => String(h || "").trim());
  const idx = name => head.findIndex(h => h === name);
  const I = {
    type: idx("النوع"), key: idx("المفتاح"), val: idx("القيمة"),
    name: idx("الاسم"), cat: idx("القسم"), price: idx("السعر"), was: idx("قبل الخصم"),
    badge: idx("الشارة"), sizes: idx("المقاسات"), colors: idx("الألوان"),
    desc: idx("الوصف"), img: idx("الصورة"), visible: idx("ظاهر")
  };
  const cell = (r, i) => (i >= 0 && r[i] != null ? String(r[i]).trim() : "");
  const settings = {};
  const products = [];
  rows.slice(1).forEach((r, n) => {
    const type = cell(r, I.type);
    if (type === "إعداد") {
      const k = cell(r, I.key);
      if (k) settings[k] = cell(r, I.val);
      return;
    }
    const name = cell(r, I.name);
    if (!name) return;
    // عمود «ظاهر» في الشيت: «لا» = مخفي من المتجر. فاضي = ظاهر.
    const visFlag = cell(r, I.visible);
    if (visFlag === "لا") return;
    const price = num(cell(r, I.price));
    const was = num(cell(r, I.was));
    const sizes = cell(r, I.sizes).split(",").map(s => s.trim()).filter(Boolean);
    const colors = cell(r, I.colors).split(",").map(s => s.trim()).filter(Boolean);
    products.push({
      id: hashId(name),
      row: n + 2,
      name,
      category: slugCat(cell(r, I.cat)) || "عام",
      price,
      was: was > price ? was : 0,
      badge: cell(r, I.badge),
      sizes,
      colors,
      desc: cell(r, I.desc),
      image: normImage(cell(r, I.img)) || categoryImage(slugCat(cell(r, I.cat))),
      isPlaceholder: false,
      available: price > 0
    });
  });
  return { settings, products };
}

function applySnapshot(snap) {
  if (!snap) return false;
  if (snap.settings) state.settings = snap.settings;
  if (snap.products && snap.products.length) state.products = snap.products;
  return !!(state.products.length);
}

function loadSheet() {
  const cached = safeGet(LS.sheet, null);
  if (applySnapshot(cached)) {
    state.loading = false;
    state.sheetOk = true;
    reconcileCart();
    applySettingsToChrome();
    render();
    if (Date.now() - (cached.at || 0) < CACHE_TTL_MS) return;
  } else {
    state.loading = true;
    render();
  }
  fetchSheet();
}

async function fetchSheet() {
  const ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
  const timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, SHEET_TIMEOUT_MS);
  try {
    const res = await fetch(CONFIG.sheetCsv + "&cachebust=" + Math.floor(Date.now() / 60000), {
      cache: "no-store",
      signal: ctrl ? ctrl.signal : undefined
    });
    clearTimeout(timer);
    if (!res.ok) throw new Error("HTTP " + res.status);
    const text = await res.text();
    if (!/الاسم|النوع/.test(text)) throw new Error("bad content");
    const built = buildFromRows(parseCSV(text));
    if (!built.products.length) throw new Error("no products");
    const before = state.products.map(function (p) { return p.id + p.price; }).join(",");
    state.settings = built.settings;
    state.products = built.products;
    state.sheetOk = true;
    state.error = "";
    safeSet(LS.sheet, { at: Date.now(), settings: built.settings, products: built.products });
    reconcileCart();
    const after = state.products.map(function (p) { return p.id + p.price; }).join(",");
    const routeNow = (location.hash || "#/").replace(/^#\//, "").split("/")[0] || "home";
    applySettingsToChrome();
    if (before !== after && (routeNow === "home" || routeNow === "shop" || routeNow === "product")) render();
  } catch (err) {
    clearTimeout(timer);
    const aborted = err && err.name === "AbortError";
    state.sheetOk = false;
    state.error = state.products.length ? "" : (aborted
      ? "الشيت بياخد وقت طويل في الفتح. جرّبي تحديث الصفحة."
      : "مش قادرين نحمّل المنتجات دلوقتي. جرّبي تحديث الصفحة.");
  } finally {
    state.loading = false;
    applySettingsToChrome();
    render();
  }
}

/* ---------------- إعدادات مشتقة ---------------- */
function setting(k, fallback) {
  const v = state.settings[k];
  return v == null || String(v).trim() === "" ? (fallback == null ? "" : fallback) : String(v).trim();
}
function storeName() { return setting("اسم المتجر", "نور ستور"); }
function storeDesc() { return setting("الوصف", ""); }
function shippingCost() { return num(setting("الشحن", "0")); }
function freeShipOver() { return num(setting("شحن مجاني فوق", "0")); }
function waNumber() {
  const fromSheet = setting("واتساب", "").replace(/[^\d]/g, "");
  const chosen = CONFIG.useSheetWhatsapp && fromSheet ? fromSheet : CONFIG.waFallback;
  return String(chosen || "").replace(/[^\d]/g, "");
}
function instagramHandle() {
  return setting("انستجرام", "").replace(/^@/, "").replace(/^https?:\/\/instagram\.com\//i, "").replace(/\/$/, "");
}
function paymentMethods() {
  const out = [{ id: "cod", label: "الدفع عند الاستلام", note: "بتدفعي للمندوب لما الطلب يوصلك." }];
  const voda = setting("فودافون كاش", "");
  if (voda) out.push({ id: "vodafone", label: "فودافون كاش", note: "بنبعتلك رقم المحفظة في رسالة بعد تأكيد الطلب.", number: voda });
  const insta = setting("انستا باي", "");
  if (insta) out.push({ id: "instapay", label: "إنستا باي", note: "بنبعتلك عنوان إنستا باي في رسالة بعد تأكيد الطلب.", number: insta });
  return out;
}

/* صور الصفحة (بتتغير من الشيت من غير كود) */
function heroImage() { return normImage(setting("صورة الهيرو", "")) || CONFIG.heroImage; }
function categoryImage(cat) {
  return normImage(setting("صورة قسم " + cat, "")) || CONFIG.categoryImages[cat] || CONFIG.genericImage;
}
function aboutImage() { return normImage(setting("صورة المتجر", "")) || CONFIG.aboutImage; }
function bandImage() { return normImage(setting("صورة الشريط", "")) || CONFIG.bandImage; }
function lookImages() {
  const out = [];
  for (let i = 1; i <= 6; i++) {
    const v = normImage(setting("صورة إطلالة " + i, ""));
    if (v) out.push(v);
  }
  return out.length ? out : CONFIG.lookImages;
}

/* ---------------- منتجات ---------------- */
function productById(id) { return state.products.find(p => p.id === id) || null; }
function categories() {
  const set = [];
  state.products.forEach(p => { if (p.category && set.indexOf(p.category) < 0) set.push(p.category); });
  return set;
}
function isNew(p) { return /جديد/.test(p.badge || ""); }
function isBest(p) { return /الأكثر|مبيع/.test(p.badge || ""); }
function isSale(p) { return p.was > p.price; }
function discountPct(p) { return p.was > p.price ? Math.round((1 - p.price / p.was) * 100) : 0; }

function filterProducts(opts) {
  const o = opts || {};
  let list = state.products.slice();
  if (o.tab === "new") list = list.filter(isNew);
  else if (o.tab === "best") list = list.filter(isBest);
  else if (o.tab === "sale") list = list.filter(isSale);
  if (o.cat) list = list.filter(p => p.category === o.cat);
  if (o.q) {
    const q = o.q.toLowerCase();
    list = list.filter(p => (p.name + " " + p.desc + " " + p.category + " " + p.colors.join(" ")).toLowerCase().indexOf(q) >= 0);
  }
  if (o.sort === "price-asc") list.sort((a, b) => a.price - b.price);
  else if (o.sort === "price-desc") list.sort((a, b) => b.price - a.price);
  return list;
}

/* ---------------- السلة والمفضلة ---------------- */
function lineKey(id, size, color) { return id + "|" + (size || "") + "|" + (color || ""); }

function loadCart() {
  state.cart = safeGet(LS.cart, []);
  if (!Array.isArray(state.cart)) state.cart = [];
  state.wishlist = safeGet(LS.wish, []);
  if (!Array.isArray(state.wishlist)) state.wishlist = [];
  state.orders = safeGet(LS.orders, []);
  if (!Array.isArray(state.orders)) state.orders = [];
  state.profile = safeGet(LS.profile, {}) || {};
  state.promo = safeGet(LS.promo, null);
}
function saveCart() { safeSet(LS.cart, state.cart); }
function saveWish() { safeSet(LS.wish, state.wishlist); }

function addToCart(id, size, color, qty) {
  const p = productById(id);
  if (!p) return { ok: false, msg: "القطعة دي مش متاحة دلوقتي." };
  if (!p.available) return { ok: false, msg: "السعر لسه مش متحدد للقطعة دي." };
  const s = size || (p.sizes[0] || "");
  const c = color || (p.colors[0] || "");
  const key = lineKey(p.id, s, c);
  const found = state.cart.find(l => l.key === key);
  const add = Math.max(1, parseInt(qty, 10) || 1);
  if (found) found.qty = Math.min(99, found.qty + add);
  else state.cart.push({ key, id: p.id, name: p.name, price: p.price, was: p.was, image: p.image, size: s, color: c, qty: add });
  saveCart();
  return { ok: true, msg: "اتضافت للسلة: " + p.name };
}

function setQty(key, qty) {
  const line = state.cart.find(l => l.key === key);
  if (!line) return;
  const q = Math.max(0, Math.min(99, parseInt(qty, 10) || 0));
  if (q === 0) state.cart = state.cart.filter(l => l.key !== key);
  else line.qty = q;
  saveCart();
}
function removeLine(key) {
  state.cart = state.cart.filter(l => l.key !== key);
  saveCart();
}

/* السلة بتتصحح مع الشيت: سعر قديم يتحدث، ومنتج اتشال يتشال */
function reconcileCart() {
  if (!state.products.length) return;
  const notices = [];
  const next = [];
  state.cart.forEach(line => {
    const p = productById(line.id);
    if (!p || !p.available) {
      notices.push("اتشال من السلة: «" + line.name + "» — مش متاح في المتجر دلوقتي.");
      return;
    }
    if (Number(p.price) !== Number(line.price)) {
      notices.push("سعر «" + p.name + "» اتغير من " + money(line.price) + " لـ " + money(p.price) + "، والسلة بتحسب السعر الجديد.");
      line.price = p.price;
    }
    line.name = p.name;
    line.was = p.was;
    line.image = p.image;
    const sizes = p.sizes || [];
    const colors = p.colors || [];
    if (sizes.length && line.size && sizes.indexOf(line.size) < 0) line.size = sizes[0];
    if (colors.length && line.color && colors.indexOf(line.color) < 0) line.color = colors[0];
    next.push(line);
  });
  state.cart = next;
  state.notices = notices;
  saveCart();
  const liveWish = state.wishlist.filter(id => !!productById(id));
  if (liveWish.length !== state.wishlist.length) { state.wishlist = liveWish; saveWish(); }
}

function cartCount() { return state.cart.reduce((s, l) => s + l.qty, 0); }

function totals() {
  const subtotal = state.cart.reduce((s, l) => s + Number(l.price) * l.qty, 0);
  let discount = 0;
  if (state.promo && CONFIG.promo && state.promo.code === CONFIG.promo.code) {
    discount = Math.round(subtotal * (CONFIG.promo.percent / 100));
  }
  const afterDiscount = Math.max(0, subtotal - discount);
  const free = freeShipOver() > 0 && afterDiscount >= freeShipOver();
  const ship = state.cart.length === 0 ? 0 : (free ? 0 : shippingCost());
  return { subtotal, discount, ship, free, total: afterDiscount + ship, count: cartCount() };
}

function applyPromo(code) {
  const c = String(code || "").trim().toUpperCase();
  if (!CONFIG.promo || !CONFIG.promo.code) return { ok: false, msg: "الكود مش متاح دلوقتي." };
  if (c !== CONFIG.promo.code.toUpperCase()) return { ok: false, msg: "الكود غلط." };
  state.promo = { code: CONFIG.promo.code, percent: CONFIG.promo.percent };
  safeSet(LS.promo, state.promo);
  return { ok: true, msg: "اتطبق كود " + CONFIG.promo.code + " (" + CONFIG.promo.percent + "% خصم)." };
}
function clearPromo() { state.promo = null; safeSet(LS.promo, null); }

function toggleWish(id) {
  const i = state.wishlist.indexOf(id);
  if (i >= 0) { state.wishlist.splice(i, 1); saveWish(); return false; }
  state.wishlist.push(id); saveWish(); return true;
}

/* ---------------- الطلبات ---------------- */
function newOrderNumber() {
  const d = new Date();
  const p = n => String(n).padStart(2, "0");
  return "NS-" + String(d.getFullYear()).slice(2) + p(d.getMonth() + 1) + p(d.getDate()) + "-" + String(Math.floor(Math.random() * 9000) + 1000);
}

function saveOrder(order) {
  state.orders.unshift(order);
  state.orders = state.orders.slice(0, 40);
  safeSet(LS.orders, state.orders);
}
function findOrder(no) {
  const k = String(no || "").trim().toUpperCase();
  return state.orders.find(o => String(o.number).toUpperCase() === k) || null;
}
// بنسجل حالة وصول الطلب للمتجر: verified = السكريبت ردّ إنه اتسجل،
// unverified = حاولنا ومش متأكدين، manual = مفيش سكريبت (واتساب بس).
// «مفيش رسالة نجاح إلا لما نتأكد» — الطلب مبيختفيش من غير أثر أبدًا.
function setOrderDelivery(no, delivery) {
  const o = findOrder(no);
  if (!o) return null;
  o.delivery = delivery;
  o.sent = delivery === "verified";
  o.sendFailed = delivery === "unverified";
  safeSet(LS.orders, state.orders);
  return o;
}

function buildOrderMessage(order) {
  const t = order.totals;
  const lines = [];
  lines.push("طلب جديد من " + storeName());
  lines.push("رقم الطلب: " + order.number);
  lines.push("الاسم: " + order.customer.name);
  lines.push("الموبايل: " + order.customer.phone);
  lines.push("المحافظة: " + order.customer.city);
  lines.push("العنوان: " + order.customer.address);
  lines.push("الدفع: " + order.paymentLabel);
  if (order.customer.notes) lines.push("ملاحظات: " + order.customer.notes);
  lines.push("---");
  order.items.forEach(l => {
    const opts = [l.size, l.color].filter(Boolean).join(" / ");
    lines.push("• " + l.name + (opts ? " (" + opts + ")" : "") + " × " + l.qty + " = " + money(l.price * l.qty));
  });
  lines.push("---");
  if (t.discount) lines.push("الخصم (" + (state.promo ? state.promo.code : "") + "): -" + money(t.discount));
  lines.push("الشحن: " + (t.ship ? money(t.ship) : "مجاني"));
  lines.push("الإجمالي: " + money(t.total));
  return lines.join("\n");
}

function waLink(text) {
  const n = waNumber();
  const base = n ? "https://wa.me/" + n : "https://wa.me/";
  return base + "?text=" + encodeURIComponent(text);
}
function instagramLink() {
  const h = instagramHandle();
  return h ? "https://ig.me/m/" + encodeURIComponent(h) : "";
}

/* ---------------- إرسال الطلب ---------------- */
// الطلب بيتبعت للسكريبت وبنسيب وضع cors عشان نقرا الرد.
// رد {ok:true} هو الطريقة الوحيدة اللي بنقول بيها «الطلب وصل».
// أي حاجة تانية (فشل شبكة، تايم أوت، رد مش مقروء، ok:false) = مش متأكدين،
// والعميلة بتتحوّل على واتساب — مش بنقولها إنه اتبعت وهو ما اتبعتش.
const ORDER_POST_TIMEOUT_MS = 20000;

function orderPayload(order) {
  return {
    number: order.number,
    at: new Date(order.at).toISOString(),
    customer: order.customer,
    paymentLabel: order.paymentLabel,
    items: order.items.map(function (l) { return { name: l.name, size: l.size, color: l.color, qty: l.qty, lineTotal: l.price * l.qty }; }),
    total: order.totals.total,
    message: order.message
  };
}

async function postOrder(order) {
  const url = CONFIG.orderEndpoint;
  if (!url) return { ok: false, noEndpoint: true };
  const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timer = ctrl ? setTimeout(function () { ctrl.abort(); }, ORDER_POST_TIMEOUT_MS) : null;
  try {
    const res = await fetch(url, {
      method: "POST",
      mode: "cors",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(orderPayload(order)),
      signal: ctrl ? ctrl.signal : undefined
    });
    const text = await res.text();
    let data = null;
    try { data = JSON.parse(text); } catch (e) { data = null; }
    if (data && data.ok === true) return { ok: true, verified: true };
    return { ok: false, error: (data && data.error) || ("HTTP " + res.status) };
  } catch (e) {
    return { ok: false, error: String((e && e.message) || e) };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

// بتبعت الطلب وتحدّث حالته. بترجّع {ok:true} بس لو السكريبت أكّد.
async function submitOrder(order) {
  state.sendingNumber = order.number;
  setOrderDelivery(order.number, "sending");
  const res = await postOrder(order);
  state.sendingNumber = "";
  setOrderDelivery(order.number, res.ok ? "verified" : "unverified");
  return res;
}

/* ---------------- توست ---------------- */
function toast(msg, bad) {
  const host = $("#toast");
  if (!host) return;
  const el = document.createElement("div");
  el.className = "toast" + (bad ? " bad" : "");
  el.textContent = msg;
  host.appendChild(el);
  setTimeout(() => { el.style.opacity = "0"; el.style.transform = "translateY(6px)"; }, 2600);
  setTimeout(() => el.remove(), 3000);
}
