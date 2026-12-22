/* ============================================================
   صفحات: السلة، إتمام الطلب، الطلبات، الحساب، التتبع، الراوتر
   ============================================================ */

const CITIES = ["القاهرة","الجيزة","الإسكندرية","الدقهلية","الشرقية","المنوفية","الغربية","كفر الشيخ","البحيرة","دمياط","بورسعيد","الإسماعيلية","السويس","شمال سيناء","جنوب سيناء","الفيوم","بني سويف","المنيا","أسيوط","سوهاج","قنا","الأقصر","أسوان","البحر الأحمر","الوادي الجديد","مطروح","حلوان"];

/* ---------------- الراوتر ---------------- */
function route() {
  const raw = (location.hash || "#/").replace(/^#/, "");
  const parts = raw.split("?");
  const params = new URLSearchParams(parts[1] || "");
  const seg = (parts[0] || "/").split("/").filter(Boolean);
  return { page: seg[0] || "home", seg, params, raw };
}
function currentQuery() {
  const r = route();
  return r.page === "shop" ? (r.params.get("q") || "") : "";
}

/* ---------------- عنوان ووصف كل صفحة ---------------- */
// الموقع كله صفحة واحدة بالـ hash، فالعنوان والوصف بيتغيروا مع كل صفحة
// (المتصفح والتابز والروابط المشتركة)، والكانونيكال بيفضل أصل الموقع.
const SITE_URL = "https://esraamshoaib3-star.github.io/nour-store-v2/";
const SITE_DESC = "أزياء عصرية بلمسة بسيطة: قطع مختارة، أسعار واضحة، وشحن لكل محافظات مصر. اختاري القطعة وابعتي طلبك على واتساب.";

function metaFor(r) {
  const name = storeName();
  const p = r.page;
  if (p === "shop") return { t: "المتجر — كل القطع | " + name, d: "اتفرجي على كل قطع " + name + " المتاحة: صور، مقاسات، وأسعار واضحة. الشحن لكل محافظات مصر." };
  if (p === "product") {
    const item = productById(r.seg[1]);
    if (item) return { t: item.name + " — " + money(item.price) + " | " + name, d: (item.desc ? item.desc + " " : "") + item.name + " من " + name + " بسعر " + money(item.price) + ". اطلبيها وابعتي طلبك على واتساب." };
    return { t: "القطعة مش موجودة | " + name, d: SITE_DESC };
  }
  if (p === "cart") return { t: "السلة | " + name, d: "راجعي القطع اللي في سلتك قبل إتمام الطلب." };
  if (p === "checkout") return { t: "إتمام الطلب | " + name, d: "اكتبي بياناتك وابعتي طلبك، وهنأكده معاك على واتساب." };
  if (p === "order") { const o = findOrder(r.seg[1]); return { t: (o ? "طلب رقم " + o.number : "طلبك") + " | " + name, d: "تفاصيل طلبك وحالته، وزرار تكملة الطلب على واتساب." }; }
  if (p === "orders") return { t: "طلباتي | " + name, d: "كل الطلبات اللي بعتّيها من الجهاز ده." };
  if (p === "account") return { t: "حسابي | " + name, d: "بياناتك محفوظة على جهازك عشان طلبك يبقى أسرع." };
  if (p === "wishlist") return { t: "المفضلة | " + name, d: "القطع اللي حفظتيها في المفضلة." };
  if (p === "track") return { t: "تتبع طلبي | " + name, d: "اكتبي رقم الطلب وشوفي حالته." };
  if (p === "newsletter") return { t: "النشرة البريدية | " + name, d: "أول ما ينزل جديد أو عرض، بنقولك." };
  if (p === "home") return { t: name + " — أزياء عصرية بلمسة بسيطة", d: SITE_DESC };
  return { t: "الصفحة مش موجودة | " + name, d: SITE_DESC };
}

function applyPageMeta(r) {
  const m = metaFor(r || route());
  document.title = m.t;
  const set = (sel, val) => {
    const el = document.head.querySelector(sel);
    if (el && val) el.setAttribute("content", val);
  };
  set('meta[name="description"]', m.d);
  set('meta[property="og:title"]', m.t);
  set('meta[property="og:description"]', m.d);
  set('meta[name="twitter:title"]', m.t);
  set('meta[name="twitter:description"]', m.d);
  const can = document.head.querySelector('link[rel="canonical"]');
  if (can) can.setAttribute("href", SITE_URL);
}
function go(hash) {
  if (location.hash === hash) render();
  else location.hash = hash;
}

function render() {
  const host = $("#view");
  if (!host) return;
  const r = route();
  let html = "";
  // صفحات الطلبات بتظهر على طول حتى لو الشيت لسه بيحمّل:
  // لو طلب ما وصلش المتجر، العميلة محتاجة زرار الواتساب فورًا مش سكيليتون.
  const needsProducts = r.page === "home" || r.page === "shop" || r.page === "product" || r.page === "cart" || r.page === "checkout" || r.page === "wishlist";
  if (state.loading && !state.products.length && needsProducts) {
    html = `<div class="wrap"><div class="page-head"><h1>${esc(storeName())}</h1><p>بنجهز المتجر…</p></div>${skeletonGrid(8)}<div style="height:40px"></div></div>`;
  } else {
    switch (r.page) {
      case "home": html = pageHome(); break;
      case "shop": html = pageShop(); break;
      case "product": html = pageProduct(r.seg[1]); break;
      case "cart": html = pageCart(); break;
      case "wishlist": html = pageWishlist(); break;
      case "checkout": html = pageCheckout(); break;
      case "order": html = pageOrder(r.seg[1]); break;
      case "account": html = pageAccount(); break;
      case "orders": html = pageOrders(); break;
      case "track": html = pageTrack(); break;
      case "newsletter": html = pageNewsletter(); break;
      default: html = emptyPage("الصفحة مش موجودة", "يمكن اللينك قديم أو مكتوب غلط.", "#/", "الرجوع للرئيسية");
    }
  }
  if (state.error) html = `<div class="wrap" style="padding-top:14px"><div class="notice warn">${esc(state.error)} <button class="btn btn-sm btn-outline" style="margin-inline-start:8px" data-act="retry-sheet">جرّبي تاني</button></div></div>` + html;
  host.innerHTML = html;
  applyPageMeta(r);
  renderHeader(); renderMobnav();
  window.scrollTo(0, 0);
  const sortSel = $("#sort-select");
  if (sortSel) sortSel.addEventListener("change", () => {
    const rr = route();
    go("#/shop?" + qs({ tab: rr.params.get("tab") || "", cat: rr.params.get("cat") || "", q: rr.params.get("q") || "", sort: sortSel.value }));
  });
}

/* ---------------- السلة ---------------- */
function pageCart() {
  const t = totals();
  if (!state.cart.length) {
    return `<div class="wrap"><div class="page-head"><h1>السلة</h1></div>
      ${emptyState("السلة فاضية.", "ابدئي التسوق", "#/shop")}</div>`;
  }
  const lines = state.cart.map(l => `
    <div class="line">
      <a href="#/product/${l.id}"><img src="${esc(l.image)}" alt="${esc(l.name)}" loading="lazy"></a>
      <div>
        <a class="line-name" href="#/product/${l.id}">${esc(l.name)}</a>
        <div class="line-meta">${[l.size, l.color].filter(Boolean).map(esc).join(" · ")}</div>
        <div class="line-foot">
          <div class="qty">
            <button data-act="cart-qty" data-key="${esc(l.key)}" data-delta="1">+</button>
            <span>${l.qty}</span>
            <button data-act="cart-qty" data-key="${esc(l.key)}" data-delta="-1">−</button>
          </div>
          <button class="link-danger" data-act="cart-remove" data-key="${esc(l.key)}">امسحي</button>
        </div>
      </div>
      <div class="line-price">${money(l.price * l.qty)}</div>
    </div>`).join("");

  const notices = state.notices.length ? state.notices.map(n => `<div class="notice warn">${esc(n)}</div>`).join("") : "";
  const freeNote = freeShipOver() > 0 && t.subtotal < freeShipOver()
    ? `<div class="sum-note">باقي ${money(freeShipOver() - t.subtotal)} وتحصلي على شحن مجاني.</div>`
    : (t.free ? `<div class="sum-note" style="color:var(--brand);font-weight:700">شحن مجاني على الطلب ده.</div>` : "");

  return `<div class="wrap">
    <div class="page-head"><h1>السلة</h1><p>${t.count} قطعة</p></div>
    <div class="cart-wrap">
      <div>
        ${notices}
        ${lines}
        <div style="margin-top:16px"><a class="link-all" href="#/shop">${ICON.arrow} كمّلي تسوق</a></div>
      </div>
      <aside class="summary">
        <h3>ملخص الطلب</h3>
        <div class="sum-row"><span>الإجمالي الفرعي</span><span>${money(t.subtotal)}</span></div>
        ${t.discount ? `<div class="sum-row" style="color:var(--sale)"><span>خصم (${esc(state.promo.code)})</span><span>-${money(t.discount)}</span></div>` : ""}
        <div class="sum-row"><span>الشحن</span><span>${t.ship ? money(t.ship) : (t.subtotal ? "مجاني" : "—")}</span></div>
        <div class="sum-row total"><span>الإجمالي</span><span>${money(t.total)}</span></div>
        ${freeNote}
        <form class="promo" data-form="promo">
          <input name="code" placeholder="كود الخصم" value="${state.promo ? esc(state.promo.code) : ""}" aria-label="كود الخصم">
          <button class="btn btn-outline btn-sm" type="submit">تطبيق</button>
        </form>
        ${state.promo ? `<button class="link-danger" data-act="promo-clear" style="margin-top:8px">شيل الكود</button>` : ""}
        <a class="btn btn-primary btn-block" style="margin-top:16px" href="#/checkout">إتمام الطلب</a>
        <div class="sum-note">مفيش دفع أونلاين. بتأكدي الطلب وهنبعتلك التفاصيل على واتساب.</div>
      </aside>
    </div>
  </div>`;
}

/* ---------------- المفضلة ---------------- */
function pageWishlist() {
  const items = state.wishlist.map(productById).filter(Boolean);
  return `<div class="wrap">
    <div class="page-head"><h1>المفضلة</h1><p>${items.length} قطعة</p></div>
    ${items.length ? `<div class="grid">${items.map(productCard).join("")}</div>` : emptyState("مفيش قطع في المفضلة.", "شوفي المتجر", "#/shop")}
    <div style="height:40px"></div>
  </div>`;
}

/* ---------------- إتمام الطلب ---------------- */
function pageCheckout() {
  if (!state.cart.length) {
    return `<div class="wrap"><div class="page-head"><h1>إتمام الطلب</h1></div>${emptyState("السلة فاضية، مفيش حاجة نطلبها.", "شوفي المتجر", "#/shop")}</div>`;
  }
  const t = totals();
  const p = state.profile || {};
  const methods = paymentMethods();
  return `<div class="wrap">
    <div class="page-head"><h1>إتمام الطلب</h1><p>املأي البيانات، وبعدين ابعتيلنا الطلب على واتساب.</p></div>
    <div class="cart-wrap">
      <div>
        <form id="checkout-form" data-form="checkout" novalidate>
          <div class="form-grid">
            <div class="field"><label for="c-name">الاسم بالكامل</label><input id="c-name" name="name" value="${esc(p.name || "")}" autocomplete="name"><div class="err" data-err="name"></div></div>
            <div class="field"><label for="c-phone">رقم الموبايل</label><input id="c-phone" name="phone" inputmode="tel" placeholder="01xxxxxxxxx" value="${esc(p.phone || "")}" autocomplete="tel"><div class="err" data-err="phone"></div></div>
            <div class="field"><label for="c-city">المحافظة</label>
              <select id="c-city" name="city">
                <option value="">اختاري المحافظة</option>
                ${CITIES.map(c => `<option value="${esc(c)}" ${p.city === c ? "selected" : ""}>${esc(c)}</option>`).join("")}
              </select>
              <div class="err" data-err="city"></div>
            </div>
            <div class="field"><label for="c-notes">ملاحظات (اختياري)</label><input id="c-notes" name="notes" value="${esc(p.notes || "")}" placeholder="علامة مميزة، وقت مناسب للتوصيل…"></div>
            <div class="field full"><label for="c-address">العنوان بالتفصيل</label><textarea id="c-address" name="address" rows="2" placeholder="الشارع، رقم العمارة، الدور، الشقة">${esc(p.address || "")}</textarea><div class="err" data-err="address"></div></div>
          </div>

          <div class="opt-block">
            <div class="opt-title">طريقة الدفع</div>
            <div class="pay-opts">
              ${methods.map((m, i) => `<label class="pay ${i === 0 ? "on" : ""}">
                <input type="radio" name="payment" value="${m.id}" ${i === 0 ? "checked" : ""}>
                <span>${esc(m.label)}<span class="pay-note">${esc(m.note)}</span></span>
              </label>`).join("")}
            </div>
            <div class="small muted" style="margin-top:8px">مفيش أي دفع أونلاين على الموقع. لو اخترتي فودافون كاش أو إنستا باي، بنبعتلك الرقم في رسالة بعد تأكيد الطلب.</div>
          </div>

          <button class="btn btn-primary btn-block" type="submit" style="margin-top:20px;padding:14px">تأكيد الطلب</button>
          <div class="small muted" style="margin-top:8px;text-align:center">بنبعت الطلب للمتجر على طول. لو حصلت مشكلة في الإرسال، هتلاقي على صفحة الطلب زرار واتساب فيه كل التفاصيل جاهزة للبعت.</div>
        </form>
      </div>
      <aside class="summary">
        <h3>ملخص الطلب</h3>
        ${state.cart.map(l => `<div class="sum-row"><span>${esc(l.name)} × ${l.qty}</span><span>${money(l.price * l.qty)}</span></div>`).join("")}
        <div class="sum-row" style="border-top:1px solid var(--line);margin-top:8px;padding-top:10px"><span>الإجمالي الفرعي</span><span>${money(t.subtotal)}</span></div>
        ${t.discount ? `<div class="sum-row" style="color:var(--sale)"><span>خصم (${esc(state.promo.code)})</span><span>-${money(t.discount)}</span></div>` : ""}
        <div class="sum-row"><span>الشحن</span><span>${t.ship ? money(t.ship) : "مجاني"}</span></div>
        <div class="sum-row total"><span>الإجمالي</span><span>${money(t.total)}</span></div>
        <div class="sum-note">الأسعار بتتأكد من الشيت لحظة الطلب.</div>
      </aside>
    </div>
  </div>`;
}

/* ---------------- صفحة الطلب ---------------- */
// mode:
//   verified   = السكريبت رد {ok:true} → «وصل المتجر»
//   sending    = الطلب في السكة دلوقتي
//   unverified = حاولنا ومش متأكدين → واتساب
//   manual     = مفيش سكريبت متوصل → واتساب
function orderMode(order) {
  if (order.delivery === "verified" || (order.delivery == null && order.sent === true)) return "verified";
  if (!CONFIG.orderEndpoint || order.delivery === "manual") return "manual";
  if (order.delivery === "sending" && state.sendingNumber === order.number) return "sending";
  return "unverified";
}

function pageOrder(number) {
  const order = findOrder(number);
  if (!order) return emptyPage("الطلب مش موجود على الجهاز ده", "لو بعتّي الطلب، تقدر تلاقيه في «طلباتي» على نفس المتصفح.", "#/orders", "طلباتي");
  const msg = order.message || buildOrderMessage(order);
  const t = order.totals;
  const mode = orderMode(order);
  const no = `<span class="ordno">${esc(order.number)}</span>`;

  const head = {
    verified: { icon: ICON.check, cls: "", h1: "طلبك وصل المتجر", p: `رقم الطلب ${no} — هنأكده معاك على واتساب في أقرب وقت.` },
    sending: { icon: `<span style="font-size:22px;font-weight:800;line-height:1">…</span>`, cls: "", h1: "بنسجّل طلبك", p: `ثواني وبنأكد الطلب. رقم الطلب ${no} — لو الصفحة اتقفلت هتلاقي الطلب في «طلباتي».` },
    unverified: { icon: ICON.whatsapp, cls: " style=\"background:#fdf4e3;color:#9d4a32\"", h1: "طلبك محفوظ — لسه محتاج يتبعت", p: `الموقع مش متأكد إن الطلب وصل المتجر، فمش بنقولك إنه اتبعت. ابعتي تفاصيله على واتساب من الزرار تحت وهنأكده فورًا. رقم الطلب ${no}.` },
    manual: { icon: ICON.whatsapp, cls: "", h1: "طلبك جاهز — ابعته على واتساب", p: `ابعتي تفاصيل الطلب على واتساب من الزرار تحت عشان يتأكد. رقم الطلب ${no}.` }
  }[mode];

  const waBtn = `<a class="btn btn-primary btn-block" href="${waLink(msg)}" target="_blank" rel="noopener">${ICON.whatsapp} ابعتي الطلب على واتساب</a>`;
  const resendBtn = `<button class="btn btn-outline" data-act="resend-order" data-number="${esc(order.number)}"${state.sendingNumber ? " disabled" : ""}>جرّبي الإرسال تاني</button>`;
  const askBtn = `<a class="btn btn-outline" href="${waLink("مرحبًا، عندي سؤال عن طلب رقم " + order.number)}" target="_blank" rel="noopener">${ICON.whatsapp} اسألي عن الطلب على واتساب</a>`;
  const copyBtn = `<button class="btn btn-outline" data-act="copy" data-copy="${esc(msg)}">${ICON.copy} انسخي تفاصيل الطلب</button>`;
  const actions = mode === "verified" ? askBtn + copyBtn
    : mode === "sending" ? copyBtn
    : `<div style="width:100%">${waBtn}</div>` + (mode === "unverified" ? resendBtn : "") + copyBtn;

  const payBlock = order.paymentNumber
    ? `<div class="payblock">
        <div class="small muted">حوّلي المبلغ على ${esc(order.paymentLabel)}</div>
        <div class="amount">${money(t.total)}</div>
        <div class="num" id="pay-num">${esc(order.paymentNumber)}</div>
        <div class="copy-row"><button class="btn btn-outline btn-sm" data-act="copy" data-copy="${esc(order.paymentNumber)}">${ICON.copy} انسخي الرقم</button></div>
      </div>`
    : "";

  return `<div class="wrap"><div class="panel">
    <div class="okmark"${head.cls}>${head.icon}</div>
    <h1>${head.h1}</h1>
    <p class="muted small" style="margin-top:6px">${head.p}</p>

    <div class="order-items">
      ${order.items.map(l => `<div class="row"><span>${esc(l.name)}${[l.size, l.color].filter(Boolean).length ? " (" + [l.size, l.color].filter(Boolean).map(esc).join(" / ") + ")" : ""} × ${l.qty}</span><span>${money(l.price * l.qty)}</span></div>`).join("")}
      ${t.discount ? `<div class="row"><span>خصم</span><span>-${money(t.discount)}</span></div>` : ""}
      <div class="row"><span>الشحن</span><span>${t.ship ? money(t.ship) : "مجاني"}</span></div>
      <div class="row" style="font-weight:800"><span>الإجمالي</span><span>${money(t.total)}</span></div>
    </div>

    <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:18px">
      ${actions}
    </div>

    ${payBlock}

    <div class="small muted" style="margin-top:16px">
      الدفع: ${esc(order.paymentLabel)}${order.paymentNumber ? "" : " — لو محتاجة رقم المحفظة، هيوصلك في رسالة على واتساب."}
    </div>
    <div style="margin-top:18px"><a class="link-all" href="#/shop">${ICON.arrow} كمّلي تسوق</a></div>
  </div></div>`;
}

/* ---------------- حسابي ---------------- */
function pageAccount() {
  const p = state.profile || {};
  return `<div class="wrap">
    <div class="page-head"><h1>حسابي</h1><p>بياناتك محفوظة على الجهاز ده بس، وبنستخدمها عشان نسرّع طلبك.</p></div>
    <div class="panel" style="margin-top:10px">
      <form data-form="profile">
        <div class="form-grid">
          <div class="field"><label for="p-name">الاسم</label><input id="p-name" name="name" value="${esc(p.name || "")}" autocomplete="name"></div>
          <div class="field"><label for="p-phone">الموبايل</label><input id="p-phone" name="phone" inputmode="tel" value="${esc(p.phone || "")}" autocomplete="tel"></div>
          <div class="field"><label for="p-city">المحافظة</label>
            <select id="p-city" name="city"><option value="">اختاري</option>${CITIES.map(c => `<option value="${esc(c)}" ${p.city === c ? "selected" : ""}>${esc(c)}</option>`).join("")}</select>
          </div>
          <div class="field"><label for="p-notes">ملاحظات التوصيل</label><input id="p-notes" name="notes" value="${esc(p.notes || "")}"></div>
          <div class="field full"><label for="p-address">العنوان</label><textarea id="p-address" name="address" rows="2">${esc(p.address || "")}</textarea></div>
        </div>
        <button class="btn btn-primary" type="submit" style="margin-top:16px">حفظ البيانات</button>
      </form>
    </div>
    <div class="panel" style="margin-top:14px">
      <h3 style="font-size:16px">طلباتي</h3>
      <p class="small muted" style="margin-top:6px">${state.orders.length ? "عندك " + state.orders.length + " طلب محفوظ على الجهاز ده." : "لسه مفيش طلبات على الجهاز ده."}</p>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:12px">
        <a class="btn btn-outline btn-sm" href="#/orders">كل طلباتي</a>
        <a class="btn btn-outline btn-sm" href="#/track">تتبع طلبي</a>
        <a class="btn btn-outline btn-sm" href="#/wishlist">المفضلة</a>
      </div>
    </div>
    <div style="height:40px"></div>
  </div>`;
}

function pageOrders() {
  const orders = state.orders || [];
  const badge = o => {
    const m = orderMode(o);
    if (m === "verified") return `<span class="small" style="color:var(--brand);font-weight:700">وصل المتجر ✓</span>`;
    if (m === "sending") return `<span class="small muted">بيتبعت…</span>`;
    return `<span class="small" style="color:var(--sale);font-weight:700">لسه محتاج يتبعت على واتساب</span>`;
  };
  return `<div class="wrap">
    <div class="page-head"><h1>طلباتي</h1><p>${orders.length ? orders.length + " طلب" : ""}</p></div>
    ${orders.length ? orders.map(o => `
      <div class="panel" style="margin-bottom:12px">
        <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center">
          <div><div class="ordno" style="font-weight:800">${esc(o.number)}</div>
          <div class="small muted">${esc(new Date(o.at).toLocaleDateString("en-GB"))} · ${o.items.reduce((s, l) => s + l.qty, 0)} قطعة · ${money(o.totals.total)}</div>
          <div style="margin-top:4px">${badge(o)}</div></div>
          <a class="btn btn-outline btn-sm" href="#/order/${encodeURIComponent(o.number)}">تفاصيل</a>
        </div>
      </div>`).join("") : emptyState("لسه مفيش طلبات.", "ابدئي التسوق", "#/shop")}
    <div style="height:40px"></div>
  </div>`;
}

function pageTrack() {
  return `<div class="wrap">
    <div class="page-head"><h1>تتبع طلبي</h1><p>اكتبي رقم الطلب اللي وصلك بعد ما بعتّي الطلب.</p></div>
    <div class="panel" style="max-width:560px">
      <form data-form="track">
        <div class="field"><label for="t-no">رقم الطلب</label><input id="t-no" name="number" placeholder="NS-XXXXXX-XXXX" style="direction:ltr;text-align:start"></div>
        <button class="btn btn-primary" type="submit" style="margin-top:14px">دوّري على الطلب</button>
      </form>
      <div id="track-result" style="margin-top:16px"></div>
      <div class="small muted" style="margin-top:14px">الطلبات بتتحفظ على الجهاز اللي اتبعتت منه. لو بتفتحي من جهاز تاني، كلّمينا على واتساب ونساعدك.</div>
    </div>
  </div>`;
}

function pageNewsletter() {
  return `<div class="wrap">
    <div class="page-head"><h1>النشرة البريدية</h1><p>أول ما ينزل جديد أو عرض، بنقولك.</p></div>
    <div class="panel" style="max-width:560px">
      <form data-form="news">
        <div class="field"><label for="n-email">إيميلك</label><input id="n-email" name="email" type="email" placeholder="name@example.com" style="direction:ltr;text-align:start"></div>
        <button class="btn btn-primary" type="submit" style="margin-top:14px">اشتراك</button>
      </form>
      <div class="small muted" style="margin-top:12px">الإيميل بيتحفظ على الجهاز ده في النسخة التجريبية. لو عايزة توصلك العروض فعلاً، كلّمينا على واتساب.</div>
    </div>
  </div>`;
}

/* ---------------- الأحداث ---------------- */
function setErr(form, name, msg) {
  const el = form.querySelector('[data-err="' + name + '"]');
  if (el) el.textContent = msg || "";
}

function handleCheckout(form) {
  const fd = new FormData(form);
  const data = {
    name: String(fd.get("name") || "").trim(),
    phone: String(fd.get("phone") || "").replace(/\s/g, ""),
    city: String(fd.get("city") || "").trim(),
    address: String(fd.get("address") || "").trim(),
    notes: String(fd.get("notes") || "").trim()
  };
  let bad = false;
  setErr(form, "name", ""); setErr(form, "phone", ""); setErr(form, "city", ""); setErr(form, "address", "");
  if (data.name.length < 2) { setErr(form, "name", "اكتبي اسمك."); bad = true; }
  if (!/^01[0125]\d{8}$/.test(data.phone)) { setErr(form, "phone", "رقم موبايل مصري صحيح (11 رقم)."); bad = true; }
  if (!data.city) { setErr(form, "city", "اختاري المحافظة."); bad = true; }
  if (data.address.length < 8) { setErr(form, "address", "اكتبي العنوان بالتفصيل."); bad = true; }
  if (bad) return;

  const methodId = String(fd.get("payment") || "cod");
  const methods = paymentMethods();
  const method = methods.find(m => m.id === methodId) || methods[0];

  const items = state.cart.map(l => ({ id: l.id, name: l.name, price: l.price, size: l.size, color: l.color, qty: l.qty }));
  const t = totals();
  const order = {
    number: newOrderNumber(),
    at: Date.now(),
    items,
    totals: t,
    customer: data,
    payment: method.id,
    paymentLabel: method.label,
    paymentNumber: method.number || ""
  };
  order.message = buildOrderMessage(order);
  // مفيش «اتبعت» هنا. الحالة بتتحدد بعد ما السكريبت يرد (verified / unverified)،
  // أو manual لو مفيش سكريبت متوصل — وساعتها الطلب بيروح على واتساب.
  order.delivery = CONFIG.orderEndpoint ? "sending" : "manual";
  order.sent = false;

  saveOrder(order);
  state.profile = Object.assign({}, state.profile, data);
  safeSet(LS.profile, state.profile);
  state.cart = [];
  saveCart();
  clearPromo();

  const number = order.number;
  if (CONFIG.orderEndpoint) {
    const btn = form.querySelector('button[type=submit]');
    if (btn) { btn.disabled = true; btn.textContent = "بنبعت الطلب…"; }
    // بنروح لصفحة الطلب فورًا: لو العميلة قفلت التاب والطلب لسه بيتبعت،
    // بترجع تلاقيه محفوظ بحالته ومعاه زرار الواتساب — مش بيختفي.
    go("#/order/" + encodeURIComponent(number));
    submitOrder(order).then(res => {
      if (!onOrderRoute(number)) return;
      render();
      if (res.ok) { toast("الطلب وصل المتجر"); return; }
      toast("لسه مش متأكدين إن الطلب وصل — ابعته على واتساب", true);
      openWhatsapp(order.message);
    });
    return;
  }
  openWhatsapp(order.message);
  go("#/order/" + encodeURIComponent(number));
}

function onOrderRoute(number) {
  const r = route();
  return r.page === "order" && decodeURIComponent(r.seg[1] || "") === number;
}
function openWhatsapp(text) {
  try { window.open(waLink(text), "_blank", "noopener"); } catch (e) {}
}
function resendOrder(number) {
  const order = findOrder(number);
  if (!order) return;
  if (state.sendingNumber) { toast("بنبعت… استنى ثانية"); return; }
  render();
  submitOrder(order).then(res => {
    render();
    if (res.ok) toast("وصل المتجر ✓");
    else { toast("لسه مش مقدرين نتأكد — ابعته على واتساب", true); openWhatsapp(order.message); }
  });
}

function bindEvents() {
  document.addEventListener("click", ev => {
    const el = ev.target.closest("[data-act]");
    if (!el) return;
    const act = el.getAttribute("data-act");

    if (act === "retry-sheet") {
      toast("بنحاول تاني…");
      fetchSheet();
      return;
    }
    if (act === "resend-order") {
      resendOrder(el.getAttribute("data-number"));
      return;
    }
    if (act === "drawer-open") { $("#drawer").classList.add("open"); return; }
    if (act === "drawer-close") { $("#drawer").classList.remove("open"); return; }

    if (act === "wish") {
      ev.preventDefault();
      const id = el.getAttribute("data-id");
      const on = toggleWish(id);
      toast(on ? "اتضافت للمفضلة" : "اتشالت من المفضلة");
      render();
      return;
    }
    if (act === "pick-size") {
      $$("#size-opts .size").forEach(b => b.classList.remove("on"));
      el.classList.add("on");
      return;
    }
    if (act === "pick-color") {
      $$("#color-opts .color").forEach(b => b.classList.remove("on"));
      el.classList.add("on");
      const lbl = $("#color-picked");
      if (lbl) lbl.textContent = el.getAttribute("data-color");
      return;
    }
    if (act === "pdp-qty") {
      const box = $("#qty-box");
      const cur = parseInt(box.getAttribute("data-qty"), 10) || 1;
      const next = Math.max(1, Math.min(99, cur + parseInt(el.getAttribute("data-delta"), 10)));
      box.setAttribute("data-qty", next);
      $("#qty-val").textContent = next;
      return;
    }
    if (act === "pdp-add") {
      const id = el.getAttribute("data-id");
      const sizeEl = $("#size-opts .size.on");
      const colorEl = $("#color-opts .color.on");
      const qty = parseInt($("#qty-box").getAttribute("data-qty"), 10) || 1;
      const res = addToCart(id, sizeEl ? sizeEl.getAttribute("data-size") : "", colorEl ? colorEl.getAttribute("data-color") : "", qty);
      toast(res.msg, !res.ok);
      if (res.ok) { renderHeader(); renderMobnav(); }
      return;
    }
    if (act === "cart-qty") {
      const key = el.getAttribute("data-key");
      const line = state.cart.find(l => l.key === key);
      if (!line) return;
      setQty(key, line.qty + parseInt(el.getAttribute("data-delta"), 10));
      render();
      return;
    }
    if (act === "cart-remove") {
      removeLine(el.getAttribute("data-key"));
      toast("اتشالت من السلة");
      render();
      return;
    }
    if (act === "promo-clear") { clearPromo(); render(); return; }
    if (act === "copy") {
      const text = el.getAttribute("data-copy") || "";
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(() => toast("اتنسخ"), () => toast("مش قادر ينسخ، اعملي تحديد ونسخ يدوي", true));
      } else { toast("مش قادر ينسخ، اعملي تحديد ونسخ يدوي", true); }
      return;
    }
  });

  document.addEventListener("submit", ev => {
    const form = ev.target;
    const kind = form.getAttribute("data-form");
    if (!kind) return;
    ev.preventDefault();
    if (kind === "checkout") { handleCheckout(form); return; }
    if (kind === "promo") {
      const res = applyPromo(new FormData(form).get("code"));
      toast(res.msg, !res.ok);
      if (res.ok) render();
      return;
    }
    if (kind === "profile") {
      const fd = new FormData(form);
      state.profile = { name: String(fd.get("name") || "").trim(), phone: String(fd.get("phone") || "").trim(), city: String(fd.get("city") || ""), address: String(fd.get("address") || "").trim(), notes: String(fd.get("notes") || "").trim() };
      safeSet(LS.profile, state.profile);
      toast("اتحفظت بياناتك");
      return;
    }
    if (kind === "news") {
      const email = String(new FormData(form).get("email") || "").trim();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { toast("اكتبي إيميل صحيح", true); return; }
      const list = safeGet(LS.news, []);
      if (list.indexOf(email) < 0) list.push(email);
      safeSet(LS.news, list);
      form.reset();
      toast("اتسجلتي، هنقولك أول ما ينزل جديد");
      return;
    }
    if (kind === "track") {
      const no = String(new FormData(form).get("number") || "").trim();
      const out = $("#track-result");
      const order = findOrder(no);
      if (!order) {
        out.innerHTML = `<div class="notice warn">مفيش طلب بالرقم ده على الجهاز. راجعي الرقم، أو كلّمينا على واتساب.</div>
          <a class="btn btn-outline btn-sm" style="margin-top:10px" href="${waLink("مرحبًا، عايزة أتابع طلبي رقم " + no)}" target="_blank" rel="noopener">كلّمينا على واتساب</a>`;
        return;
      }
      out.innerHTML = `<div class="notice ok">لقيناه: طلب <b class="ordno">${esc(order.number)}</b> بتاريخ ${esc(new Date(order.at).toLocaleDateString("en-GB"))} — الإجمالي ${money(order.totals.total)}.</div>
        <a class="btn btn-primary btn-sm" style="margin-top:10px" href="#/order/${encodeURIComponent(order.number)}">تفاصيل الطلب</a>`;
      return;
    }
  });

  document.addEventListener("keydown", ev => {
    if (ev.target && ev.target.id === "head-search-input" && ev.key === "Enter") {
      const q = ev.target.value.trim();
      go("#/shop?" + qs({ q }));
    }
    if (ev.key === "Escape") { const d = $("#drawer"); if (d) d.classList.remove("open"); }
  });

  window.addEventListener("hashchange", () => { const d = $("#drawer"); if (d) d.classList.remove("open"); render(); });
}

/* ---------------- التشغيل ---------------- */
function init() {
  loadCart();
  bindEvents();
  applySettingsToChrome();
  render();
  loadSheet();
}
document.addEventListener("DOMContentLoaded", init);
