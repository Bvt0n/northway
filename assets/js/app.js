/* NORTHWAY — wspólny kod: layout, koszyk, mockupy, karty produktów. */
(function () {
  "use strict";

  const PRODUCTS = window.NW_PRODUCTS || [];
  const COLORS = window.NW_COLORS || {};
  const FREE_SHIP = 300;
  const CART_KEY = "nw_cart_v1";

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = new Intl.NumberFormat("pl-PL", { style: "currency", currency: "PLN" });
  const price = (n) => fmt.format(n);

  /* ---------- SVG bits ---------- */
  const MONO_PATHS =
    '<path d="M0 177.67h115.4l218.8 285.77V293.75h111.12v377.22h-94.14L113.62 359.63v311.34H0Z"/>' +
    '<path d="M538.79 0 748.5 251.33H596.12v252.53l148.69-204.88h42.38l123.35 216.38 60.65-337.69h114.03l-88.25 493.3H872.02L757.77 466.64 610.18 670.97H481.46V251.33H329.09Z"/>';
  const monogram = (cls = "monogram", label = "NTW") =>
    `<svg class="${cls}" viewBox="0 0 1085.22 670.97" fill="currentColor" role="img" aria-label="${label}">${MONO_PATHS}</svg>`;
  const scalebar = (cls = "") =>
    `<svg class="scalebar ${cls}" viewBox="0 0 320 22" preserveAspectRatio="none" aria-hidden="true"><path d="M1 2v18M1 11h318M319 2v18M80 6v10M160 6v10M240 6v10" stroke="currentColor" stroke-width="1.5" fill="none" vector-effect="non-scaling-stroke"/></svg>`;
  const crosshair = (size = 18) =>
    `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><circle cx="12" cy="12" r="7"/><path d="M12 1v6M12 17v6M1 12h6M17 12h6M10.5 12h3M12 10.5v3"/></svg>`;
  const closeIcon = '<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M1 1l16 16M17 1 1 17"/></svg>';

  /* ---------- T-shirt mockup ---------- */
  const TEE =
    "M228 44 C250 96 350 96 372 44 L470 72 C512 86 542 112 566 150 L592 236 L500 264 L472 198 L476 640 C400 652 200 652 124 640 L128 198 L100 264 L8 236 L34 150 C58 112 88 86 130 72 Z";
  let teeUid = 0;
  function teeSVG(p, colorKey = "black", opts = {}) {
    const c = COLORS[colorKey] || COLORS.black;
    const print = (p.prints && p.prints[colorKey]) || p.image;
    const size = opts.large ? "" : "-sm";
    const id = "t" + ++teeUid;
    return `<svg class="tee" viewBox="-20 -10 640 700" role="img" aria-label="${esc(p.name)} — koszulka ${esc(c.label)}">
<defs>
  <clipPath id="${id}c"><path d="${TEE}"/></clipPath>
  <linearGradient id="${id}g" x1="0" x2="1" y1="0" y2="0">
    <stop offset="0" stop-color="#000" stop-opacity=".55"/>
    <stop offset=".2" stop-color="#fff" stop-opacity=".03"/>
    <stop offset=".48" stop-color="#fff" stop-opacity=".07"/>
    <stop offset=".8" stop-color="#fff" stop-opacity=".02"/>
    <stop offset="1" stop-color="#000" stop-opacity=".55"/>
  </linearGradient>
  <linearGradient id="${id}v" x1="0" x2="0" y1="0" y2="1">
    <stop offset="0" stop-color="#fff" stop-opacity=".05"/>
    <stop offset=".75" stop-color="#000" stop-opacity="0"/>
    <stop offset="1" stop-color="#000" stop-opacity=".35"/>
  </linearGradient>
  <filter id="${id}b" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="9"/></filter>
  <filter id="${id}n"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="4" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="table" tableValues="0 .09"/></feComponentTransfer></filter>
</defs>
<ellipse cx="300" cy="650" rx="250" ry="16" fill="#3b2f1c" opacity=".22" filter="url(#${id}b)"/>
<g clip-path="url(#${id}c)">
  <rect x="0" y="0" width="600" height="680" fill="${c.fabric}"/>
  <image href="assets/img/designs/${print}${size}.webp" x="188" y="124" width="224" height="300" preserveAspectRatio="xMidYMin meet" style="mix-blend-mode:screen" opacity=".95"/>
  <rect x="0" y="0" width="600" height="680" fill="url(#${id}g)"/>
  <rect x="0" y="0" width="600" height="680" fill="url(#${id}v)"/>
  <g fill="none" stroke-linecap="round" filter="url(#${id}b)">
    <path d="M190 230 C178 360 196 500 176 650" stroke="#fff" stroke-opacity=".05" stroke-width="22"/>
    <path d="M420 250 C430 380 410 520 430 650" stroke="#000" stroke-opacity=".28" stroke-width="26"/>
    <path d="M300 470 C330 540 320 600 340 660" stroke="#000" stroke-opacity=".18" stroke-width="18"/>
    <path d="M60 170 C80 200 100 220 120 236" stroke="#fff" stroke-opacity=".05" stroke-width="18"/>
  </g>
  <rect x="0" y="0" width="600" height="680" filter="url(#${id}n)"/>
</g>
<path d="M228 44 C262 30 338 30 372 44 C350 96 250 96 228 44Z" fill="#0a0a09"/>
<path d="M228 44 C250 96 350 96 372 44" fill="none" stroke="${c.rib}" stroke-width="12"/>
<path d="M233 47 C254 90 346 90 367 47" fill="none" stroke="#fff" stroke-opacity=".06" stroke-width="1"/>
<g fill="none" stroke="#fff" stroke-opacity=".07" stroke-width="1.2">
  <path d="M130 72 C142 120 140 160 128 198"/><path d="M470 72 C458 120 460 160 472 198"/>
  <path d="M14 222 L104 250" stroke-dasharray="3 4"/><path d="M586 222 L496 250" stroke-dasharray="3 4"/>
  <path d="M126 624 C200 636 400 636 474 624" stroke-dasharray="3 4"/>
</g>
</svg>`;
  }

  function posterFrame(p, opts = {}) {
    const size = opts.large ? "" : "-sm";
    return `<div class="frame"><img class="frame__img" src="assets/img/designs/${p.image}${size}.webp" alt="${esc(p.name)} — plakat" loading="lazy" decoding="async"></div>`;
  }

  function mockup(p, colorKey, opts) {
    return p.type === "poster" ? posterFrame(p, opts) : teeSVG(p, colorKey || (p.colors || ["black"])[0], opts);
  }

  /* ---------- Product helpers ---------- */
  const byId = (id) => PRODUCTS.find((p) => p.id === id);
  const unitPrice = (p, size) => (p.sizePrices && p.sizePrices[size]) || p.price;
  const fromPrice = (p) => (p.sizePrices ? Math.min(...Object.values(p.sizePrices)) : p.price);
  const url = (p) => `produkt.html?id=${encodeURIComponent(p.id)}`;

  function card(p) {
    const badge = p.badge
      ? `<span class="card__badge label ${p.badge === "Nowość" ? "card__badge--terra" : ""}">${esc(p.badge)}</span>`
      : "";
    const swatches = (p.colors || [])
      .map((k) => `<span class="swatch-dot" style="background:${COLORS[k].fabric}" title="${esc(COLORS[k].label)}"></span>`)
      .join("");
    const pr = p.sizePrices ? `od ${price(fromPrice(p))}` : price(p.price);
    return `<a class="card reveal" href="${url(p)}">
  <div class="card__media">
    ${badge}
    ${mockup(p)}
    <img class="card__flat" src="assets/img/designs/${p.image}-sm.webp" alt="" loading="lazy" decoding="async">
  </div>
  <div class="card__body">
    <span class="label label--olive">${esc(p.code)} // ${esc(p.meta)}</span>
    <h3 class="h3">${esc(p.name)}</h3>
    <span class="card__price">${pr}</span>
    <span class="card__fit">${esc(p.fit)}</span>
    ${swatches ? `<span class="card__swatches">${swatches}</span>` : ""}
  </div>
</a>`;
  }

  /* ---------- Cart ---------- */
  const Cart = {
    read() {
      try { return JSON.parse(localStorage.getItem(CART_KEY)) || []; } catch (e) { return []; }
    },
    write(items) {
      localStorage.setItem(CART_KEY, JSON.stringify(items));
      document.dispatchEvent(new CustomEvent("cart:change"));
    },
    key: (i) => `${i.id}|${i.color || ""}|${i.size}`,
    add(item) {
      const items = Cart.read();
      const k = Cart.key(item);
      const ex = items.find((i) => Cart.key(i) === k);
      if (ex) ex.qty = Math.min(10, ex.qty + item.qty);
      else items.push(item);
      Cart.write(items);
    },
    setQty(k, qty) {
      let items = Cart.read();
      items = items.map((i) => (Cart.key(i) === k ? { ...i, qty: Math.max(1, Math.min(10, qty)) } : i));
      Cart.write(items);
    },
    remove(k) { Cart.write(Cart.read().filter((i) => Cart.key(i) !== k)); },
    clear() { Cart.write([]); },
    lines() {
      return Cart.read()
        .map((i) => ({ ...i, p: byId(i.id) }))
        .filter((l) => l.p)
        .map((l) => ({ ...l, unit: unitPrice(l.p, l.size), total: unitPrice(l.p, l.size) * l.qty }));
    },
    count() { return Cart.read().reduce((s, i) => s + i.qty, 0); },
    subtotal() { return Cart.lines().reduce((s, l) => s + l.total, 0); }
  };

  function lineItem(l) {
    const k = Cart.key(l);
    const color = l.color ? ` / ${COLORS[l.color].label}` : "";
    return `<div class="line-item" data-key="${esc(k)}">
  <a class="line-item__img" href="${url(l.p)}">${mockup(l.p, l.color)}</a>
  <div>
    <a class="line-item__name" href="${url(l.p)}">${esc(l.p.name)}</a>
    <div class="line-item__meta">${esc(l.p.type === "poster" ? "Format" : "Rozmiar")}: ${esc(l.size)}${esc(color)}</div>
    <div class="line-item__ctrl">
      <div class="qty qty--sm">
        <button type="button" data-qty="-1" aria-label="Mniej">−</button>
        <input type="number" value="${l.qty}" min="1" max="10" aria-label="Ilość" readonly>
        <button type="button" data-qty="1" aria-label="Więcej">+</button>
      </div>
      <button type="button" class="line-item__remove" data-remove>Usuń</button>
    </div>
  </div>
  <div class="line-item__price">${price(l.total)}</div>
</div>`;
  }

  function bindLineControls(root) {
    root.addEventListener("click", (e) => {
      const row = e.target.closest(".line-item");
      if (!row) return;
      const k = row.dataset.key;
      const q = e.target.closest("[data-qty]");
      if (q) {
        const cur = Cart.read().find((i) => Cart.key(i) === k);
        if (cur) Cart.setQty(k, cur.qty + Number(q.dataset.qty));
      }
      if (e.target.closest("[data-remove]")) Cart.remove(k);
    });
  }

  function shipMeter(sub) {
    const left = FREE_SHIP - sub;
    const pct = Math.min(100, (sub / FREE_SHIP) * 100);
    const txt = left > 0
      ? `Brakuje <strong style="color:var(--cream)">${price(left)}</strong> do darmowej dostawy`
      : `<span style="color:var(--olive-hi)">Darmowa dostawa odblokowana</span>`;
    return `<div class="ship-meter">${txt}<div class="ship-meter__bar"><i style="width:${pct}%"></i></div></div>`;
  }

  /* ---------- Layout ---------- */
  const NAV = [
    { href: "sklep.html", label: "Sklep", page: "shop" },
    { href: "sklep.html?typ=tee", label: "Koszulki", page: "shop-tee" },
    { href: "sklep.html?typ=poster", label: "Plakaty", page: "shop-poster" },
    { href: "o-marce.html", label: "O marce", page: "about" }
  ];

  function renderLayout() {
    const page = document.body.dataset.page || "";
    const typ = new URLSearchParams(location.search).get("typ");
    const active = page === "shop" && typ ? `shop-${typ}` : page;
    const navLinks = NAV.map((n) => `<a href="${n.href}"${n.page === active ? ' aria-current="page"' : ""}>${n.label}</a>`).join("");
    const tick = `<span>Darmowa dostawa od ${FREE_SHIP} zł</span><b>Northbound / NB / 002 — Matterhorn // 4478M</b><span>Zwrot do 30 dni</span><b>Keep North.</b><span>Wysyłka w 48 h</span><b>Field Division / FD / 001</b>`;

    const h = $("#site-header");
    if (h) {
      h.outerHTML = `<a class="skip" href="#main">Przejdź do treści</a>
<div class="announce" aria-hidden="true"><div class="announce__track label">${tick}${tick}</div></div>
<header class="header">
  <div class="wrap header__in">
    <div class="header__left">
      <button class="burger" type="button" aria-label="Otwórz menu" aria-expanded="false" aria-controls="mobile-menu"><span></span></button>
      <nav class="nav" aria-label="Główna">${navLinks}</nav>
    </div>
    <a class="wordmark" href="index.html" aria-label="NORTHWAY — strona główna">NORTHWAY<sup>®</sup></a>
    <div class="nav nav--right">
      <a class="hide-m" href="kontakt.html"${page === "contact" ? ' aria-current="page"' : ""}>Kontakt</a>
      <button class="cart-btn" type="button" data-open-cart aria-label="Koszyk">
        <span class="hide-s">Koszyk</span><span class="cart-count" data-n="0">0</span>
      </button>
    </div>
  </div>
</header>
<div class="mobile-menu" id="mobile-menu" aria-hidden="true">
  <div class="mobile-menu__top">
    ${monogram("monogram")}
    <button class="close-x" type="button" data-close-menu aria-label="Zamknij menu">${closeIcon}</button>
  </div>
  <nav aria-label="Menu mobilne">
    ${NAV.map((n, i) => `<a href="${n.href}">${n.label}<small>0${i + 1}</small></a>`).join("")}
    <a href="kontakt.html">Kontakt<small>05</small></a>
  </nav>
  <div class="mobile-menu__foot">
    <span class="label label--olive">Northbound / NB / 001<br>Keep North.</span>
    ${scalebar()}
  </div>
</div>
<div class="scrim" data-close-cart></div>
<aside class="drawer" id="cart-drawer" aria-label="Koszyk" aria-hidden="true">
  <div class="drawer__head">
    <span class="label">Koszyk <span data-cart-n>(0)</span></span>
    <button class="close-x" type="button" data-close-cart aria-label="Zamknij koszyk">${closeIcon}</button>
  </div>
  <div class="drawer__body" data-drawer-items></div>
  <div class="drawer__foot" data-drawer-foot></div>
</aside>
<div class="toast" role="status" aria-live="polite"></div>`;
    }

    const f = $("#site-footer");
    if (f) {
      f.outerHTML = `<footer class="footer">
  <div class="wrap">
    <div class="footer__top">
      <div class="footer__brand">
        <a class="wordmark" href="index.html">NORTHWAY<sup>®</sup></a>
        <p>Odzież z kierunkiem. Projektowana w Polsce, numerowana seriami, robiona po to, żeby iść dalej.</p>
      </div>
      <div>
        <h4 class="label label--olive">Sklep</h4>
        <ul>
          <li><a href="sklep.html?typ=tee">Koszulki</a></li>
          <li><a href="sklep.html?typ=poster">Plakaty</a></li>
          <li><a href="sklep.html?kolekcja=NB/002">NB / 002 Matterhorn</a></li>
          <li><a href="sklep.html?kolekcja=FD/001">FD / 001 Field Division</a></li>
        </ul>
      </div>
      <div>
        <h4 class="label label--olive">Pomoc</h4>
        <ul>
          <li><a href="kontakt.html#dostawa">Dostawa</a></li>
          <li><a href="kontakt.html#zwroty">Zwroty i wymiany</a></li>
          <li><a href="kontakt.html#rozmiary">Tabela rozmiarów</a></li>
          <li><a href="kontakt.html">Kontakt</a></li>
        </ul>
      </div>
      <div>
        <h4 class="label label--olive">Northway</h4>
        <ul>
          <li><a href="o-marce.html">O marce</a></li>
          <li><a href="https://www.instagram.com/" target="_blank" rel="noopener">Instagram</a></li>
          <li><a href="https://www.tiktok.com/" target="_blank" rel="noopener">TikTok</a></li>
        </ul>
      </div>
    </div>
    <div class="footer__bottom">
      <span class="label label--dim">© ${new Date().getFullYear()} Northway® // Northbound / NB / 001</span>
      ${scalebar("scalebar--dim")}
      <span class="label">Keep North.</span>
      ${monogram("monogram")}
    </div>
  </div>
</footer>`;
    }
  }

  /* ---------- Drawer / menu ---------- */
  function openCart() {
    renderDrawer();
    $("#cart-drawer").classList.add("is-open");
    $("#cart-drawer").setAttribute("aria-hidden", "false");
    $(".scrim").classList.add("is-open");
    document.body.style.overflow = "hidden";
    setTimeout(() => $("#cart-drawer .close-x").focus(), 50);
  }
  function closeCart() {
    const d = $("#cart-drawer");
    if (!d) return;
    d.classList.remove("is-open");
    d.setAttribute("aria-hidden", "true");
    $(".scrim").classList.remove("is-open");
    document.body.style.overflow = "";
  }
  function toggleMenu(open) {
    const m = $("#mobile-menu");
    const b = $(".burger");
    m.classList.toggle("is-open", open);
    m.setAttribute("aria-hidden", String(!open));
    b.setAttribute("aria-expanded", String(open));
    document.body.style.overflow = open ? "hidden" : "";
  }

  function renderDrawer() {
    const box = $("[data-drawer-items]");
    const foot = $("[data-drawer-foot]");
    if (!box) return;
    const lines = Cart.lines();
    $("[data-cart-n]").textContent = `(${Cart.count()})`;
    if (!lines.length) {
      box.innerHTML = `<div class="empty" style="padding:64px 0;text-align:left">
        <p class="h3" style="margin:0 0 10px">Koszyk jest pusty.</p>
        <p style="margin:0 0 24px">Kierunek znasz. Wybierz sprzęt.</p>
        <a class="btn btn--ghost" href="sklep.html">Przejdź do sklepu <span class="arrow">→</span></a></div>`;
      foot.innerHTML = "";
      return;
    }
    box.innerHTML = lines.map(lineItem).join("");
    const sub = Cart.subtotal();
    foot.innerHTML = `${shipMeter(sub)}
      <div class="totals"><div class="totals__sum"><span>Suma częściowa</span><span>${price(sub)}</span></div></div>
      <a class="btn btn--primary btn--block" href="koszyk.html">Przejdź do kasy <span class="arrow">→</span></a>`;
  }

  function updateCount() {
    const n = Cart.count();
    $$(".cart-count").forEach((el) => { el.textContent = n; el.dataset.n = n; });
  }

  let toastT;
  function toast(html) {
    const t = $(".toast");
    if (!t) return;
    t.innerHTML = html;
    t.classList.add("is-on");
    clearTimeout(toastT);
    toastT = setTimeout(() => t.classList.remove("is-on"), 3800);
  }

  /* ---------- Reveal ---------- */
  let io;
  function observeReveals(root = document) {
    const els = $$(".reveal:not(.is-in)", root);
    if (!("IntersectionObserver" in window)) { els.forEach((e) => e.classList.add("is-in")); return; }
    io = io || new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });
    els.forEach((e, i) => { e.style.transitionDelay = `${(i % 4) * 70}ms`; io.observe(e); });
  }

  /* ---------- Simple forms (newsletter / contact) ---------- */
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  function bindSignup() {
    $$("[data-signup]").forEach((form) => {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const input = $("input[type=email]", form);
        const note = $(".form-note", form);
        if (!EMAIL_RE.test(input.value.trim())) {
          note.textContent = "Podaj poprawny adres e‑mail.";
          note.className = "form-note is-err";
          input.setAttribute("aria-invalid", "true");
          input.focus();
          return;
        }
        input.removeAttribute("aria-invalid");
        const list = JSON.parse(localStorage.getItem("nw_newsletter") || "[]");
        list.push({ email: input.value.trim(), at: new Date().toISOString() });
        localStorage.setItem("nw_newsletter", JSON.stringify(list));
        note.textContent = "Jesteś na liście. Pierwszy o dropie NB / 003 dowiesz się Ty.";
        note.className = "form-note is-ok";
        form.reset();
      });
    });
  }

  /* ---------- Init ---------- */
  function init() {
    renderLayout();
    updateCount();
    document.addEventListener("cart:change", () => {
      updateCount();
      if ($("#cart-drawer.is-open")) renderDrawer();
    });
    window.addEventListener("storage", (e) => { if (e.key === CART_KEY) document.dispatchEvent(new CustomEvent("cart:change")); });

    document.addEventListener("click", (e) => {
      if (e.target.closest("[data-open-cart]")) { e.preventDefault(); openCart(); }
      if (e.target.closest("[data-close-cart]")) closeCart();
      if (e.target.closest(".burger")) toggleMenu(true);
      if (e.target.closest("[data-close-menu]")) toggleMenu(false);
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") { closeCart(); if ($("#mobile-menu.is-open")) toggleMenu(false); }
    });
    const items = $("[data-drawer-items]");
    if (items) bindLineControls(items);

    // home grids
    $$("[data-products]").forEach((el) => {
      const f = el.dataset.products;
      let list = PRODUCTS;
      if (f.startsWith("collection:")) list = PRODUCTS.filter((p) => p.collection === f.split(":")[1] && p.type === "tee");
      else if (f.startsWith("type:")) list = PRODUCTS.filter((p) => p.type === f.split(":")[1]);
      else if (f.startsWith("ids:")) list = f.slice(4).split(",").map(byId).filter(Boolean);
      const lim = Number(el.dataset.limit || 0);
      if (lim) list = list.slice(0, lim);
      el.innerHTML = list.map(card).join("");
    });

    bindSignup();
    observeReveals();
  }

  window.NW = {
    PRODUCTS, COLORS, FREE_SHIP, $, $$, esc, price, byId, unitPrice, url, card, mockup, teeSVG,
    monogram, scalebar, crosshair, Cart, lineItem, bindLineControls, shipMeter, toast, openCart,
    observeReveals, EMAIL_RE
  };

  // Skrypty są ładowane na końcu <body>, więc DOM jest już gotowy.
  init();
})();
