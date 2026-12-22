/* ============================================================
   الواجهة: الهيدر والفوتر والراوتر وصفحات المتجر
   ============================================================ */

const ICON = {
  search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.2-3.2"/></svg>',
  heart: '<svg viewBox="0 0 24 24"><path d="M20.8 5.6a5.2 5.2 0 0 0-7.4 0L12 7l-1.4-1.4a5.2 5.2 0 1 0-7.4 7.4L12 21.4l8.8-8.4a5.2 5.2 0 0 0 0-7.4z"/></svg>',
  bag: '<svg viewBox="0 0 24 24"><path d="M6 8h12l1 12H5L6 8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>',
  user: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6"/></svg>',
  menu: '<svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
  close: '<svg viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="m4 12 5 5L20 6"/></svg>',
  truck: '<svg viewBox="0 0 24 24"><path d="M3 7h11v9H3z"/><path d="M14 10h4l3 3v3h-7"/><circle cx="7" cy="18" r="1.6"/><circle cx="17.5" cy="18" r="1.6"/></svg>',
  cash: '<svg viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/></svg>',
  tag: '<svg viewBox="0 0 24 24"><path d="M3 12V4h8l9 9-8 8-9-9z"/><circle cx="7.5" cy="7.5" r="1.3"/></svg>',
  ruler: '<svg viewBox="0 0 24 24"><rect x="2" y="8" width="20" height="8" rx="1.5"/><path d="M7 8v3M12 8v4M17 8v3"/></svg>',
  home: '<svg viewBox="0 0 24 24"><path d="M4 11 12 4l8 7v9H4z"/></svg>',
  grid: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
  whatsapp: '<svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 0 1-11.8 7L4 20l1.1-4A8 8 0 1 1 20 12z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5"/></svg>',
  instagram: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17" cy="7" r="1"/></svg>',
  arrow: '<svg viewBox="0 0 24 24"><path d="M14 6l-6 6 6 6"/></svg>',
  copy: '<svg viewBox="0 0 24 24"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5h10"/></svg>'
};

/* ---------------- الشريط والهيدر والفوتر ---------------- */
function applySettingsToChrome() {
  applyPageMeta(route());
  const ribbon = $("#app-ribbon");
  if (ribbon) {
    ribbon.className = CONFIG.demoRibbon ? "ribbon" : "";
    ribbon.innerHTML = CONFIG.demoRibbon ? esc(CONFIG.demoText) : "";
  }
  const ann = $("#app-announce");
  const text = setting("الإعلان", "");
  if (ann) {
    ann.className = text ? "announce" : "";
    ann.innerHTML = text ? esc(text) : "";
  }
  renderHeader();
  renderFooter();
  renderMobnav();
  renderDrawer();
}

function renderHeader() {
  const host = $("#app-header");
  if (!host) return;
  const c = cartCount(), w = state.wishlist.length;
  host.innerHTML = `
  <div class="wrap head-in">
    <a class="logo" href="#/">
      <div class="logo-mark">ن</div>
      <div>
        <div class="logo-name">${esc(storeName())}</div>
        <div class="logo-sub">${esc(storeDesc())}</div>
      </div>
    </a>
    <nav class="nav-main">
      <a href="#/">الرئيسية</a>
      <a href="#/shop">المتجر</a>
      <a href="#/shop?tab=new">وصل حديثاً</a>
      <a href="#/shop?tab=sale">العروض</a>
      <a href="#/track">تتبع طلبي</a>
    </nav>
    <div class="head-search">
      ${ICON.search}
      <input id="head-search-input" type="search" placeholder="دوري على قطعة…" aria-label="بحث" value="${esc(currentQuery())}">
    </div>
    <div class="head-actions">
      <a class="icon-btn" href="#/wishlist" aria-label="المفضلة">${ICON.heart}${w ? `<span class="badge-count">${w}</span>` : ""}</a>
      <a class="icon-btn" href="#/cart" aria-label="السلة">${ICON.bag}${c ? `<span class="badge-count">${c}</span>` : ""}</a>
      <a class="icon-btn" href="#/account" aria-label="حسابي">${ICON.user}</a>
      <button class="icon-btn menu-btn" data-act="drawer-open" aria-label="القائمة">${ICON.menu}</button>
    </div>
  </div>`;
}

function renderDrawer() {
  const host = $("#drawer-links");
  if (!host) return;
  const links = [
    ["#/", "الرئيسية"], ["#/shop", "المتجر"], ["#/shop?tab=new", "وصل حديثاً"],
    ["#/shop?tab=best", "الأكثر مبيعاً"], ["#/shop?tab=sale", "العروض"],
    ["#/cart", "السلة"], ["#/wishlist", "المفضلة"], ["#/account", "حسابي"],
    ["#/orders", "طلباتي"], ["#/track", "تتبع طلبي"], ["#/newsletter", "النشرة البريدية"]
  ];
  host.innerHTML = links.map(l => `<a href="${l[0]}" data-act="drawer-close">${l[1]}</a>`).join("");
}

function renderMobnav() {
  const host = $("#app-mobnav");
  if (!host) return;
  const r = route();
  const on = k => (r.page === k ? " on" : "");
  const c = cartCount();
  host.innerHTML = `
    <a href="#/" class="${on("home")}">${ICON.home}<span>الرئيسية</span></a>
    <a href="#/shop" class="${on("shop")}">${ICON.grid}<span>المتجر</span></a>
    <a href="#/cart" class="${on("cart")}">${ICON.bag}${c ? `<span class="badge-count">${c}</span>` : ""}<span>السلة</span></a>
    <a href="#/wishlist" class="${on("wishlist")}">${ICON.heart}<span>المفضلة</span></a>
    <a href="#/account" class="${on("account")}">${ICON.user}<span>حسابي</span></a>`;
}

function renderFooter() {
  const host = $("#app-footer");
  if (!host) return;
  const wa = waLink("مرحبًا، عايزة أستفسر عن منتجات " + storeName());
  const ig = instagramLink();
  const payBadges = ['<span class="pay-badge">الدفع عند الاستلام</span>'];
  if (setting("فودافون كاش", "")) payBadges.push('<span class="pay-badge">فودافون كاش</span>');
  if (setting("انستا باي", "")) payBadges.push('<span class="pay-badge">إنستا باي</span>');
  host.innerHTML = `
  <div class="wrap">
    <div class="foot-grid">
      <div class="foot-brand">
        <div class="logo-name">${esc(storeName())}</div>
        <p>${esc(storeDesc())} — بنجهز طلبك ونتواصل معاك على واتساب لحد ما يوصلك.</p>
        <div class="socials">
          <a href="${wa}" target="_blank" rel="noopener" aria-label="واتساب">${ICON.whatsapp}</a>
          ${ig ? `<a href="${ig}" target="_blank" rel="noopener" aria-label="إنستجرام">${ICON.instagram}</a>` : ""}
        </div>
        <div class="pay-badges">${payBadges.join("")}</div>
      </div>
      <div class="foot-col">
        <h4>المتجر</h4>
        <a href="#/shop">كل المنتجات</a>
        <a href="#/shop?tab=new">وصل حديثاً</a>
        <a href="#/shop?tab=best">الأكثر مبيعاً</a>
        <a href="#/shop?tab=sale">العروض</a>
      </div>
      <div class="foot-col">
        <h4>حسابي</h4>
        <a href="#/account">حسابي</a>
        <a href="#/orders">طلباتي</a>
        <a href="#/wishlist">المفضلة</a>
        <a href="#/cart">السلة</a>
      </div>
      <div class="foot-col">
        <h4>مساعدة</h4>
        <a href="#/track">تتبع طلبي</a>
        <a href="#/checkout">إتمام الطلب</a>
        <a href="#/newsletter">النشرة البريدية</a>
        <a href="${wa}" target="_blank" rel="noopener">كلّمينا على واتساب</a>
      </div>
    </div>
    <div class="foot-bottom">
      <div>© ${new Date().getFullYear()} ${esc(storeName())}. كل الحقوق محفوظة.</div>
      <div class="small">الطلب بيتم عن طريق واتساب، ومفيش أي دفع أونلاين على الموقع. · <a href="admin/" style="text-decoration:underline;opacity:.85">لوحة التحكم</a></div>
    </div>
  </div>`;
}

/* ---------------- كارت المنتج ---------------- */
function productCard(p) {
  const off = discountPct(p);
  const badge = p.badge ? `<span class="card-badge ${isSale(p) ? "sale" : (isNew(p) ? "new" : "")}">${esc(p.badge)}</span>` : "";
  const fav = state.wishlist.indexOf(p.id) >= 0;
  return `
  <article class="card">
    <a class="card-media" href="#/product/${p.id}" aria-label="${esc(p.name)}">
      <img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy" decoding="async" width="600" height="800">
      ${badge}
    </a>
    <button class="card-fav ${fav ? "on" : ""}" data-act="wish" data-id="${p.id}" aria-label="المفضلة">${ICON.heart}</button>
    <div class="card-body">
      <a class="card-name" href="#/product/${p.id}">${esc(p.name)}</a>
      <div class="card-price">
        <span class="price-now">${p.available ? money(p.price) : "السعر قريباً"}</span>
        ${p.was ? `<span class="price-was">${money(p.was)}</span>` : ""}
        ${off ? `<span class="price-off">خصم ${off}%</span>` : ""}
      </div>
      ${p.sizes.length ? `<div class="card-sizes">المقاسات: ${p.sizes.map(esc).join(" · ")}</div>` : ""}
    </div>
  </article>`;
}

function skeletonGrid(n) {
  let out = "";
  for (let i = 0; i < (n || 4); i++) out += `<div><div class="sk" style="aspect-ratio:3/4"></div><div class="sk" style="height:12px;margin-top:10px"></div></div>`;
  return `<div class="grid">${out}</div>`;
}

/* ---------------- الصفحة الرئيسية ---------------- */
function pageHome() {
  const news = filterProducts({ tab: "new" }).slice(0, 4);
  const best = filterProducts({ tab: "best" }).slice(0, 4);
  const sale = filterProducts({ tab: "sale" }).slice(0, 4);
  const cats = categories().slice(0, 3);
  const catTiles = cats.map(c => {
    const img = categoryImage(c);
    const n = state.products.filter(p => p.category === c).length;
    return `<a class="cat" href="#/shop?cat=${encodeURIComponent(c)}">
      <img src="${img}" alt="${esc(c)}" loading="lazy">
      <div class="cat-label">${esc(c)}<span>${n} قطعة</span></div>
    </a>`;
  }).join("");

  const hero = `
  <section class="hero wrap">
    <div class="hero-media">
      <img src="${esc(heroImage())}" alt="${esc(storeName())}" fetchpriority="high">
    </div>
    <div class="hero-card">
      <h1>تشكيلة جديدة<br>لكل يوم</h1>
      <p>قطع مختارة بأسعار واضحة، وتوصيل لكل المحافظات. اختاري، ابعتيلنا الطلب، وإحنا نكمل معاك.</p>
      <div class="hero-actions">
        <a class="btn btn-primary" href="#/shop">تسوّقي الآن</a>
        <a class="btn btn-outline" href="#/shop?tab=sale">شوفي العروض</a>
      </div>
    </div>
  </section>`;

  const band = `
  <section class="section tight wrap">
    <div class="feats">
      ${[
        [ICON.truck, "توصيل لكل المحافظات", shippingCost() ? "الشحن " + money(shippingCost()) + (freeShipOver() ? " · مجاني فوق " + money(freeShipOver()) : "") : "بنحدد الشحن حسب المحافظة"],
        [ICON.cash, "دفع عند الاستلام", "تدفعي للمندوب لما الطلب يوصلك"],
        [ICON.ruler, "مقاسات وألوان مكتوبة", "كل قطعة معاها مقاساتها وألوانها"],
        [ICON.tag, "أسعار واضحة", "السعر اللي بتشوفيه هو اللي بتدفعيه"]
      ].map(f => `<div style="display:flex;gap:12px;align-items:flex-start">
          <div style="width:38px;height:38px;border-radius:12px;background:var(--brand-soft);color:var(--brand);display:flex;align-items:center;justify-content:center;flex:none">
            <span style="display:block;width:20px;height:20px">${f[0]}</span>
          </div>
          <div><div style="font-weight:800;font-size:13.5px">${f[1]}</div><div class="small muted" style="line-height:1.5">${f[2]}</div></div>
        </div>`).join("")}
    </div>
  </section>`;

  const about = `
  <section class="section wrap">
    <div class="about">
      <div class="about-media"><img src="${esc(aboutImage())}" alt="من داخل المتجر" loading="lazy"></div>
      <div class="about-body">
        <h2>عن المتجر</h2>
        <p>كل قطعة عندنا بنختارها بنفسنا، وبنكتب مقاساتها وألوانها وسعرها قبل ما تنزل على الموقع، عشان تعرفي اللي بيوصلك بالظبط.</p>
        <p>الطلب بيتم من الموقع في خطوتين، والدفع عند الاستلام، والتوصيل لكل المحافظات. ولو عندك سؤال عن قطعة أو مقاس، كلّمينا على واتساب وإحنا نساعدك تختاري.</p>
        <a class="link-all" href="#/shop">اتفرجي على المنتجات ${ICON.arrow}</a>
      </div>
    </div>
  </section>`;

  const teaser = `
  <section class="section wrap">
    <div class="teaser">
      <div class="teaser-media"><img src="${esc(bandImage())}" alt="قطع مختارة من المتجر" loading="lazy"></div>
      <div class="teaser-body">
        <h3>التشكيلة كاملة</h3>
        <p>كل قطعة بصورة ومقاسات وألوان وسعر واضح، والدفع عند الاستلام.</p>
        <a class="btn btn-primary btn-sm" href="#/shop">شوفي كل المنتجات</a>
      </div>
    </div>
  </section>`;

  const look = `
  <section class="section wrap">
    <div class="sec-head">
      <div><h2>إطلالات من عندنا</h2><p>أفكار بسيطة تلبسيها كل يوم.</p></div>
    </div>
    <div class="cats">
      ${lookImages().map((src, i) => `<div class="cat"><img src="${esc(src)}" alt="إطلالة ${i + 1}" loading="lazy"></div>`).join("")}
    </div>
  </section>`;

  return `
  ${hero}
  ${band}
  <section class="section wrap">
    <div class="sec-head">
      <div><h2>تسوّقي حسب القسم</h2><p>اختاري القسم اللي يناسبك.</p></div>
      <a class="link-all" href="#/shop">كل المنتجات ${ICON.arrow}</a>
    </div>
    <div class="cats">${catTiles}</div>
  </section>
  ${news.length ? `<section class="section wrap">
    <div class="sec-head">
      <div><h2>وصل حديثاً</h2><p>آخر اللي نزل عندنا.</p></div>
      <a class="link-all" href="#/shop?tab=new">عرض الكل ${ICON.arrow}</a>
    </div>
    <div class="grid">${news.map(productCard).join("")}</div>
  </section>` : ""}
  ${best.length ? `<section class="section wrap">
    <div class="sec-head">
      <div><h2>الأكثر مبيعاً</h2><p>القطع اللي بتتكرر عليها الطلبات.</p></div>
      <a class="link-all" href="#/shop?tab=best">عرض الكل ${ICON.arrow}</a>
    </div>
    <div class="grid">${best.map(productCard).join("")}</div>
  </section>` : ""}
  ${sale.length ? `<section class="section wrap">
    <div class="sec-head">
      <div><h2>عروض</h2><p>أسعار مخفضة لحد ما الكمية تخلص.</p></div>
      <a class="link-all" href="#/shop?tab=sale">عرض الكل ${ICON.arrow}</a>
    </div>
    <div class="grid">${sale.map(productCard).join("")}</div>
  </section>` : ""}
  ${look}
  ${about}
  ${teaser}
  ${newsletterBand()}`;
}

function newsletterBand() {
  return `
  <section class="section wrap">
    <div style="background:var(--brand);border-radius:20px;padding:26px 22px;color:#fff;display:flex;gap:18px;align-items:center;justify-content:space-between;flex-wrap:wrap">
      <div>
        <h3 style="font-size:19px">اعرفي الجديد الأول</h3>
        <p style="font-size:13px;opacity:.85;margin-top:4px">سيبيلنا إيميلك، وهنقولك أول ما تنزل قطع جديدة أو عروض.</p>
      </div>
      <form class="news-form" data-form="news" style="margin:0;min-width:260px;flex:1;max-width:380px">
        <input type="email" name="email" placeholder="إيميلك" aria-label="الإيميل" required>
        <button class="btn btn-outline" type="submit">اشتراك</button>
      </form>
    </div>
  </section>`;
}

/* ---------------- صفحة المتجر ---------------- */
function pageShop() {
  const r = route();
  const tab = r.params.get("tab") || "all";
  const cat = r.params.get("cat") || "";
  const q = r.params.get("q") || "";
  const sort = r.params.get("sort") || "";
  const list = filterProducts({ tab, cat, q, sort });
  const tabs = [["all", "كل المنتجات"], ["new", "وصل حديثاً"], ["best", "الأكثر مبيعاً"], ["sale", "عروض"]];
  return `
  <div class="wrap">
    <div class="page-head">
      <h1>المتجر</h1>
      <p>${state.loading ? "بنجهز القطع…" : list.length + " قطعة" + (cat ? " في قسم " + esc(cat) : "")}</p>
    </div>
    <div class="shop-top">
      <div class="tabs">
        ${tabs.map(t => `<a class="tab ${tab === t[0] ? "on" : ""}" href="#/shop?${qs({ tab: t[0], cat, q })}">${t[1]}</a>`).join("")}
      </div>
      <div class="shop-tools">
        <div class="chips">
          <a class="chip ${!cat ? "on" : ""}" href="#/shop?${qs({ tab, q })}">الكل</a>
          ${categories().map(c => `<a class="chip ${cat === c ? "on" : ""}" href="#/shop?${qs({ tab, cat: c, q })}">${esc(c)}</a>`).join("")}
        </div>
        <form method="get" onsubmit="return false">
          <select class="select" id="sort-select">
            <option value="" ${!sort ? "selected" : ""}>الترتيب: الافتراضي</option>
            <option value="price-asc" ${sort === "price-asc" ? "selected" : ""}>السعر: من الأقل</option>
            <option value="price-desc" ${sort === "price-desc" ? "selected" : ""}>السعر: من الأعلى</option>
          </select>
        </form>
      </div>
      ${q ? `<div class="small muted">نتايج البحث عن: <b>${esc(q)}</b> — <a href="#/shop?${qs({ tab, cat })}" style="color:var(--brand)">امسحي البحث</a></div>` : ""}
    </div>
    ${state.loading ? skeletonGrid(8) : (list.length ? `<div class="grid">${list.map(productCard).join("")}</div>` : emptyState("مفيش قطع في القسم ده دلوقتي.", "شوفي كل المنتجات", "#/shop"))}
    <div style="height:40px"></div>
  </div>`;
}

/* ---------------- صفحة المنتج ---------------- */
function pageProduct(id) {
  const p = productById(id);
  if (!p) return emptyPage("القطعة مش موجودة", "يمكن اتشالت من المتجر. شوفي باقي المنتجات.", "#/shop", "كل المنتجات");
  const related = state.products.filter(x => x.id !== p.id && x.category === p.category).slice(0, 4);
  const off = discountPct(p);
  const sizes = p.sizes.length ? p.sizes : [];
  const colors = p.colors.length ? p.colors : [];
  const colorDot = c => {
    const map = { "بيج": "#d9c7a7", "كحلي": "#22304a", "أبيض": "#f4f4f2", "أسود": "#1b1b1b", "رمادي": "#9a9a96", "زيتي": "#5c6144", "أخضر": "#6f8f6a", "كامل": "#c9b79a" };
    return map[c] || "#cfd4d0";
  };
  return `
  <div class="wrap">
    <div class="crumb"><a href="#/">الرئيسية</a> / <a href="#/shop">المتجر</a> / <a href="#/shop?cat=${encodeURIComponent(p.category)}">${esc(p.category)}</a></div>
    <div class="pdp">
      <div>
        <div class="pdp-media">
          <img src="${esc(p.image)}" alt="${esc(p.name)}" width="900" height="1200">
          ${p.badge ? `<span class="card-badge ${isSale(p) ? "sale" : (isNew(p) ? "new" : "")}" style="top:12px;inset-inline-start:12px">${esc(p.badge)}</span>` : ""}
        </div>
      </div>
      <div>
        <h1>${esc(p.name)}</h1>
        <div class="pdp-price">
          <span class="now">${p.available ? money(p.price) : "السعر قريباً"}</span>
          ${p.was ? `<span class="was">${money(p.was)}</span><span class="off">وفّري ${off}%</span>` : ""}
        </div>
        <p class="muted small" style="margin-top:10px">${esc(p.desc || "قطعة من تشكيلة " + storeName() + ".")}</p>

        ${sizes.length ? `<div class="opt-block">
          <div class="opt-title">المقاس <span>${sizes.length} متاحين</span></div>
          <div class="sizes" id="size-opts">${sizes.map((s, i) => `<button class="size ${i === 0 ? "on" : ""}" data-act="pick-size" data-size="${esc(s)}">${esc(s)}</button>`).join("")}</div>
        </div>` : ""}

        ${colors.length ? `<div class="opt-block">
          <div class="opt-title">اللون <span id="color-picked">${esc(colors[0])}</span></div>
          <div class="colors" id="color-opts">${colors.map((c, i) => `<button class="color ${i === 0 ? "on" : ""}" data-act="pick-color" data-color="${esc(c)}"><span class="dot" style="background:${colorDot(c)}"></span>${esc(c)}</button>`).join("")}</div>
        </div>` : ""}

        <div class="opt-block">
          <div class="opt-title">الكمية</div>
          <div class="qty" id="qty-box" data-qty="1">
            <button data-act="pdp-qty" data-delta="1" aria-label="زيادة">+</button>
            <span id="qty-val">1</span>
            <button data-act="pdp-qty" data-delta="-1" aria-label="نقص">−</button>
          </div>
        </div>

        <div class="pdp-actions">
          <button class="btn btn-primary" data-act="pdp-add" data-id="${p.id}" ${p.available ? "" : "disabled"}>${p.available ? "أضيفي للسلة" : "السعر لسه مش متحدد"}</button>
          <button class="btn btn-outline" data-act="wish" data-id="${p.id}">${state.wishlist.indexOf(p.id) >= 0 ? "في المفضلة" : "أضيفي للمفضلة"}</button>
        </div>
        <div class="small muted" style="margin-top:10px">الطلب بيتبعت للمتجر على واتساب، ومفيش دفع أونلاين على الموقع.</div>

        <div class="acc">
          <details open><summary>الشحن والدفع</summary><div class="acc-body">
            ${shippingCost() ? `الشحن ${money(shippingCost())}${freeShipOver() ? `، ومجاني للطلبات فوق ${money(freeShipOver())}` : ""}.` : "الشحن بيتحدد حسب المحافظة، وبنأكده معاك على واتساب."}
            الدفع المتاح: ${paymentMethods().map(m => m.label).join(" / ")}.
          </div></details>
          <details><summary>المقاسات والألوان</summary><div class="acc-body">
            ${sizes.length ? "المقاسات المتاحة: " + sizes.map(esc).join("، ") + "." : "المقاسات بتتأكد على واتساب."}
            ${colors.length ? " الألوان: " + colors.map(esc).join("، ") + "." : ""}
          </div></details>
          <details><summary>الاستبدال والاسترجاع</summary><div class="acc-body">
            لو فيه أي مشكلة في القطعة، كلّمينا على واتساب خلال 3 أيام من الاستلام وهنشوفها معاك.
          </div></details>
        </div>
      </div>
    </div>
    ${related.length ? `<section class="section">
      <div class="sec-head"><div><h2>ممكن يعجبك كمان</h2></div></div>
      <div class="grid">${related.map(productCard).join("")}</div>
    </section>` : ""}
    <div style="height:30px"></div>
  </div>`;
}

/* ---------------- مساعدات ---------------- */
function qs(obj) {
  const p = new URLSearchParams();
  Object.keys(obj).forEach(k => { if (obj[k]) p.set(k, obj[k]); });
  return p.toString();
}
function emptyState(msg, cta, href) {
  return `<div class="empty">
    <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.2-3.2"/></svg>
    <div style="font-weight:700;color:var(--ink)">${esc(msg)}</div>
    ${cta ? `<a class="btn btn-primary" style="margin-top:14px" href="${href}">${esc(cta)}</a>` : ""}
  </div>`;
}
function emptyPage(title, msg, href, cta) {
  return `<div class="wrap"><div class="empty" style="padding:80px 20px">
    <div style="font-size:20px;font-weight:800;color:var(--ink)">${esc(title)}</div>
    <div style="margin-top:8px">${esc(msg)}</div>
    ${cta ? `<a class="btn btn-primary" style="margin-top:16px" href="${href}">${esc(cta)}</a>` : ""}
  </div></div>`;
}
