/* لوحة تحكم نور ستور
   بتقرا الطلبات والمنتجات من نفس سكريبت المتجر (Apps Script) وبتكتب الحالة عليه.
   كود الدخول بيتبعت مع كل طلب للسكريبت — مش متخزن في الصفحة. */

const ENDPOINT = window.NOUR_ADMIN_ENDPOINT || "https://script.google.com/macros/s/AKfycbyQgc0eOR7Z3cZW5TidVPqpUBtF5eZY7EkocYyKo4uy3pGtPolAFb5Kp_IkLHMOYpMUTg/exec";
const KEY_STORE = "nour_admin_key";
const STATUSES = ["جديد", "مؤكد", "اتشحن"];
const VIEW_TITLES = {
  overview: ["نظرة عامة", "ملخص المتجر وآخر الطلبات"],
  orders: ["الطلبات", "كل الطلبات — غيّري الحالة من نفس السطر"],
  products: ["المنتجات", "اللي ظاهر في المتجر واللي مخفي"]
};

const state = {
  key: sessionStorage.getItem(KEY_STORE) || "",
  view: "overview",
  filter: "all",
  q: "",
  orders: [],
  products: [],
  statuses: STATUSES,
  loading: false,
  error: "",
  busy: {}
};

const $ = (s, r) => (r || document).querySelector(s);
const esc = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const money = n => (Math.round(Number(n) || 0)).toLocaleString("en-US") + " ج.م";
function toast(msg, bad) {
  let host = $(".toast-host");
  if (!host) { host = document.createElement("div"); host.className = "toast-host"; document.body.appendChild(host); }
  const el = document.createElement("div");
  el.className = "toast" + (bad ? " bad" : "");
  el.textContent = msg;
  host.appendChild(el);
  setTimeout(() => el.remove(), 3200);
}

/* ---------------- الاتصال بالسكريبت ---------------- */
async function apiGet(action) {
  const url = ENDPOINT + "?action=" + encodeURIComponent(action) + "&key=" + encodeURIComponent(state.key) + "&t=" + Date.now();
  const res = await fetch(url, { cache: "no-store" });
  const text = await res.text();
  let data = null;
  try { data = JSON.parse(text); } catch (e) { throw new Error("رد غير مفهوم من السكريبت"); }
  if (!data || data.ok !== true) throw new Error((data && data.error) || "خطأ");
  // السكريبت القديم بيرد {ok:true} وبس. من غير الفحص ده اللوحة هتفتح فاضية
  // وكأن كل حاجة تمام — فبنقولها صريح إن السكريبت محتاج يتحدّث.
  const expected = action === "orders" ? data.orders : data.products;
  if (!Array.isArray(expected)) throw new Error("السكريبت لسه مش متحدّث — اتبعي خطوات تحديث الكود");
  return data;
}
async function apiPost(body) {
  const res = await fetch(ENDPOINT, {
    method: "POST",
    mode: "cors",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify(Object.assign({ key: state.key }, body))
  });
  const text = await res.text();
  let data = null;
  try { data = JSON.parse(text); } catch (e) { throw new Error("رد غير مفهوم من السكريبت"); }
  if (!data || data.ok !== true) throw new Error((data && data.error) || "خطأ");
  return data;
}

/* ---------------- الدخول ---------------- */
function showGate(msg) {
  $("#app").hidden = true;
  $("#gate").hidden = false;
  $("#gate-err").textContent = msg || "";
  const inp = $("#gate-key");
  if (inp) { inp.value = ""; inp.focus(); }
}
function showApp() {
  $("#gate").hidden = true;
  $("#app").hidden = false;
}

$("#gate-form").addEventListener("submit", async ev => {
  ev.preventDefault();
  const key = $("#gate-key").value.trim();
  if (!key) return;
  $("#gate-err").textContent = "";
  const btn = ev.target.querySelector("button");
  btn.disabled = true; btn.textContent = "بندخل…";
  state.key = key;
  try {
    await load(true);
    sessionStorage.setItem(KEY_STORE, key);
    showApp();
    render();
  } catch (err) {
    state.key = "";
    $("#gate-err").textContent = /auth/i.test(String(err.message)) ? "الكود مش مظبوط." : "مش قادرين نوصل للسكريبت: " + err.message;
  } finally {
    btn.disabled = false; btn.textContent = "دخول";
  }
});

$("#logout").addEventListener("click", () => {
  sessionStorage.removeItem(KEY_STORE);
  state.key = ""; state.orders = []; state.products = [];
  showGate("");
});

/* ---------------- تحميل ---------------- */
async function load(first) {
  state.loading = true;
  state.error = "";
  if (!first) render();
  const [ordersRes, productsRes] = await Promise.all([apiGet("orders"), apiGet("products")]);
  state.orders = ordersRes.orders || [];
  state.statuses = ordersRes.statuses || STATUSES;
  state.products = productsRes.products || [];
  state.productsMeta = { hasVisibleColumn: productsRes.hasVisibleColumn, visibleCol: productsRes.visibleCol };
  state.loading = false;
  state.loadedAt = new Date();
}

/* ---------------- الحسابات ---------------- */
function counts() {
  const o = state.orders;
  const by = s => o.filter(x => x.status === s).length;
  return {
    total: o.length,
    fresh: by("جديد"),
    confirmed: by("مؤكد"),
    shipped: by("اتشحن"),
    sales: o.filter(x => x.status === "مؤكد" || x.status === "اتشحن").reduce((s, x) => s + (Number(x.total) || 0), 0),
    pipeline: o.reduce((s, x) => s + (Number(x.total) || 0), 0)
  };
}

/* ---------------- العرض ---------------- */
function render() {
  if (!state.key) return;
  const [title, sub] = VIEW_TITLES[state.view] || VIEW_TITLES.overview;
  $("#view-title").textContent = title;
  $("#view-sub").textContent = state.loading ? "بنحدّث…" : (state.loadedAt ? "آخر تحديث " + state.loadedAt.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) : sub);
  document.querySelectorAll("#side-nav button").forEach(b => b.classList.toggle("on", b.dataset.view === state.view));
  $("#nav-orders-count").textContent = state.orders.length || "";

  const banner = $("#banner");
  if (state.error) { banner.hidden = false; banner.textContent = state.error; } else { banner.hidden = true; }

  const host = $("#view");
  if (state.loading && !state.orders.length) { host.innerHTML = `<div class="panel"><div class="empty-row">بنحمّل البيانات…</div></div>`; return; }
  if (state.view === "orders") host.innerHTML = viewOrders();
  else if (state.view === "products") host.innerHTML = viewProducts();
  else host.innerHTML = viewOverview();
}

function kpis() {
  const c = counts();
  return `<div class="kpis">
    <div class="kpi accent"><div class="k-label">إجمالي الطلبات</div><div class="k-value">${c.total}</div><div class="k-foot">${c.fresh} لسه محتاجين تأكيد</div></div>
    <div class="kpi new"><div class="k-label">جديد</div><div class="k-value">${c.fresh}</div><div class="k-foot">مستني تأكيد</div></div>
    <div class="kpi confirmed"><div class="k-label">مؤكد</div><div class="k-value">${c.confirmed}</div><div class="k-foot">جاهز للشحن</div></div>
    <div class="kpi shipped"><div class="k-label">اتشحن</div><div class="k-value">${c.shipped}</div><div class="k-foot">خرج من المتجر</div></div>
    <div class="kpi"><div class="k-label">قيمة المبيعات</div><div class="k-value">${c.sales.toLocaleString("en-US")}</div><div class="k-foot">مؤكد + اتشحن بس</div></div>
  </div>`;
}

function agendaItems() {
  const list = state.orders.slice(0, 6);
  if (!list.length) return `<div class="empty-row">لسه مفيش طلبات.</div>`;
  return `<ul class="agenda">${list.map(o => `
    <li>
      <div class="when">${esc((o.at || "").replace(/^\d{4}-/, ""))}</div>
      <div>
        <div class="who">${esc(o.name || "بدون اسم")} <span class="sub">${esc(o.city || "")}</span></div>
        <div class="what"><span class="ord-no">${esc(o.number)}</span> · ${esc(statusLabel(o.status))}</div>
      </div>
      <div class="amt">${money(o.total)}</div>
    </li>`).join("")}</ul>`;
}

function statusLabel(s) { return s || "جديد"; }

function viewOverview() {
  const c = counts();
  const fresh = state.orders.filter(o => (o.status || "جديد") === "جديد").slice(0, 5);
  return `${kpis()}
  <div class="grid-2">
    <div class="panel">
      <div class="panel-head"><h2>أحدث الطلبات</h2><span class="muted">آخر ${Math.min(6, state.orders.length)} طلب</span></div>
      <div class="panel-body">${agendaItems()}</div>
    </div>
    <div class="panel">
      <div class="panel-head"><h2>محتاج متابعة</h2><span class="muted">${c.fresh} طلب جديد</span></div>
      <div class="panel-body">${fresh.length ? `<ul class="agenda">${fresh.map(o => `
        <li>
          <div class="when">${esc((o.at || "").replace(/^\d{4}-/, ""))}</div>
          <div><div class="who">${esc(o.name || "بدون اسم")}</div><div class="what"><span class="ord-no">${esc(o.number)}</span> · ${esc(o.phone || "")}</div></div>
          <div class="amt">${money(o.total)}</div>
        </li>`).join("")}</ul>` : `<div class="empty-row">مفيش حاجة مستنية — كله متأكد.</div>`}</div>
    </div>
  </div>`;
}

function filteredOrders() {
  const q = state.q.trim().toLowerCase();
  return state.orders.filter(o => {
    if (state.filter !== "all" && (o.status || "جديد") !== state.filter) return false;
    if (!q) return true;
    return [o.number, o.name, o.phone, o.city, o.items].join(" ").toLowerCase().indexOf(q) >= 0;
  });
}

function viewOrders() {
  const list = filteredOrders();
  const chips = [["all", "الكل"], ["جديد", "جديد"], ["مؤكد", "مؤكد"], ["اتشحن", "اتشحن"]]
    .map(([k, label]) => `<button class="chip ${state.filter === k ? "on" : ""}" data-filter="${k}">${label}${k === "all" ? " (" + state.orders.length + ")" : ""}</button>`).join("");
  return `<div class="panel">
    <div class="toolbar">
      ${chips}
      <input class="search" id="order-search" placeholder="دوّري برقم الطلب أو الاسم أو الموبايل" value="${esc(state.q)}">
    </div>
    <div class="table-wrap">
      <table>
        <thead><tr>
          <th>الطلب</th><th>العميل</th><th>المحافظة</th><th>القطع</th><th>الإجمالي</th><th>الحالة</th>
        </tr></thead>
        <tbody>
          ${list.length ? list.map(o => `
            <tr data-row="${o.row}">
              <td data-label="الطلب"><span class="ord-no">${esc(o.number)}</span><div class="sub">${esc(o.at || "")}</div></td>
              <td data-label="العميل"><span class="cust">${esc(o.name || "")}</span><div class="sub" style="direction:ltr">${esc(o.phone || "")}</div></td>
              <td data-label="المحافظة">${esc(o.city || "")}<div class="sub">${esc(o.payment || "")}</div></td>
              <td data-label="القطع"><div class="items-cell">${esc(o.items || "")}</div></td>
              <td class="num" data-label="الإجمالي">${money(o.total)}</td>
              <td data-label="الحالة">
                <select class="status-sel s-${esc(statusLabel(o.status))}" data-status-for="${o.row}" data-number="${esc(o.number)}"${state.busy[o.row] ? " disabled" : ""}>
                  ${STATUSES.map(s => `<option value="${esc(s)}"${statusLabel(o.status) === s ? " selected" : ""}>${esc(s)}</option>`).join("")}
                </select>
              </td>
            </tr>`).join("") : `<tr><td colspan="6"><div class="empty-row">مفيش طلبات بالفلتر ده.</div></td></tr>`}
        </tbody>
      </table>
    </div>
  </div>`;
}

function viewProducts() {
  const missing = state.productsMeta && state.productsMeta.hasVisibleColumn === false;
  return `${missing ? `<div class="banner">عمود «ظاهر» لسه مش موجود في شيت المنتجات — أول مرة تغيّري فيها، اللوحة بتنشئه لوحدها.</div>` : ""}
  <div class="panel">
    <div class="panel-head"><h2>المنتجات</h2><span class="muted">${state.products.length} قطعة</span></div>
    <div class="table-wrap">
      <table>
        <thead><tr><th>القطعة</th><th>القسم</th><th>السعر</th><th>في المتجر</th><th>ظاهر للعميل</th></tr></thead>
        <tbody>
          ${state.products.length ? state.products.map(p => `
            <tr>
              <td data-label="القطعة"><span class="cust">${esc(p.name)}</span></td>
              <td data-label="القسم">${esc(p.category || "")}</td>
              <td class="num" data-label="السعر">${p.price ? money(p.price) : "—"}</td>
              <td data-label="في المتجر">${p.live ? `<span class="badge live">ظاهر</span>` : `<span class="badge draft">سعره مش متحدد</span>`}</td>
              <td data-label="ظاهر للعميل">
                <label class="switch">
                  <input type="checkbox" data-vis-for="${esc(p.name)}"${p.visible ? " checked" : ""}${state.busy["p:" + p.name] ? " disabled" : ""}>
                  <span class="track"></span>
                  <span class="lbl">${p.visible ? "ظاهر" : "مخفي"}</span>
                </label>
              </td>
            </tr>`).join("") : `<tr><td colspan="5"><div class="empty-row">مفيش منتجات في الشيت.</div></td></tr>`}
        </tbody>
      </table>
    </div>
  </div>`;
}

/* ---------------- الأحداث ---------------- */
document.addEventListener("click", ev => {
  const nav = ev.target.closest("#side-nav button");
  if (nav) { state.view = nav.dataset.view; render(); return; }
  const chip = ev.target.closest("[data-filter]");
  if (chip) { state.filter = chip.dataset.filter; render(); return; }
  if (ev.target.closest("#refresh")) { refresh(); }
});

document.addEventListener("input", ev => {
  if (ev.target.id === "order-search") {
    state.q = ev.target.value;
    const pos = ev.target.selectionStart;
    render();
    const again = $("#order-search");
    if (again) { again.focus(); try { again.setSelectionRange(pos, pos); } catch (e) {} }
  }
});

document.addEventListener("change", async ev => {
  const sel = ev.target.closest("[data-status-for]");
  if (sel) return changeStatus(sel);
  const vis = ev.target.closest("[data-vis-for]");
  if (vis) return toggleProduct(vis);
});

async function refresh() {
  try { await load(); toast("اتحدّث"); } catch (err) { state.loading = false; state.error = "مش قادرين نحدّث: " + err.message; } finally { render(); }
}

async function changeStatus(sel) {
  const row = sel.dataset.statusFor;
  const number = sel.dataset.number;
  const status = sel.value;
  const order = state.orders.find(o => String(o.row) === String(row));
  if (!order || order.status === status) return;
  const before = order.status;
  order.status = status;
  state.busy[row] = true;
  render();
  try {
    await apiPost({ action: "status", row: Number(row), number: number, status: status });
    toast("اتغيّرت الحالة لـ " + status);
  } catch (err) {
    order.status = before;
    toast("مقدرناش نحفظ: " + err.message, true);
  } finally {
    delete state.busy[row];
    render();
  }
}

async function toggleProduct(input) {
  const name = input.dataset.visFor;
  const visible = input.checked;
  const product = state.products.find(p => p.name === name);
  if (!product) return;
  const before = product.visible;
  product.visible = visible;
  state.busy["p:" + name] = true;
  render();
  try {
    await apiPost({ action: "product", name: name, visible: visible });
    toast(visible ? "القطعة بقت ظاهرة في المتجر" : "القطعة اتخفت من المتجر");
  } catch (err) {
    product.visible = before;
    toast("مقدرناش نحفظ: " + err.message, true);
  } finally {
    delete state.busy["p:" + name];
    render();
  }
}

/* ---------------- البداية ---------------- */
(async function start() {
  if (!state.key) { showGate(""); return; }
  try {
    await load(true);
    showApp();
    render();
  } catch (err) {
    sessionStorage.removeItem(KEY_STORE);
    state.key = "";
    showGate(/auth/i.test(String(err.message)) ? "الكود القديم مش شغال، ادخليه تاني." : "مش قادرين نوصل للسكريبت: " + err.message);
  }
})();
