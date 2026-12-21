/* NORTHWAY — wspólny kod: layout, koszyk, mockupy, karty produktów. */
(function () {
  "use strict";

  // `hidden: true` (ustawiane w panelu admina) chowa produkt w całym sklepie.
  const PRODUCTS = (window.NW_PRODUCTS || []).filter((p) => !p.hidden);
  const COLORS = window.NW_COLORS || {};
  const FREE_SHIP = 300;
  const CART_KEY = "nw_cart_v1";
  const IG = "https://www.instagram.com/northway.apparel/";
  const igIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.3" cy="6.7" r=".9" fill="currentColor" stroke="none"/></svg>';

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

  /* ---------- Product imagery ----------
     photo  -> zdjęcie koszulki (assets/img/mockups)
     brak   -> sama grafika (assets/img/designs)
     poster -> grafika w ramie na papierze */
  function posterFrame(p, opts = {}) {
    const size = opts.large ? "" : "-sm";
    return `<div class="frame"><img class="frame__img" src="assets/img/designs/${p.image}${size}.webp" alt="${esc(p.name)} — plakat" loading="lazy" decoding="async"></div>`;
  }

  function mockup(p, _color, opts = {}) {
    if (p.type === "poster") return posterFrame(p, opts);
    const size = opts.large ? "" : "-sm";
    const src = p.photo ? `assets/img/mockups/${p.photo}${size}.webp` : `assets/img/designs/${p.image}${size}.webp`;
    const alt = p.photo ? `${p.name} — koszulka, nadruk na plecach` : `${p.name} — grafika nadruku`;
    return `<img class="shot${p.photo ? " shot--photo" : ""}" src="${src}" alt="${esc(alt)}" loading="lazy" decoding="async" onload="this.classList.add('is-loaded')">`;
  }

  /* ---------- Product helpers ---------- */
  const byId = (id) => PRODUCTS.find((p) => p.id === id);
  const unitPrice = (p, size) => (p.sizePrices && p.sizePrices[size]) || p.price;
  const fromPrice = (p) => (p.sizePrices ? Math.min(...Object.values(p.sizePrices)) : p.price);
  const url = (p) => `produkt.html?id=${encodeURIComponent(p.id)}`;
  const collName = (p) => ((window.NW_COLLECTIONS || {})[p.collection] || { name: "" }).name.split(" — ")[0];

  function card(p) {
    const soldOut = p.sizes && !Object.values(p.sizes).some(Boolean);
    const badge = soldOut
      ? `<span class="card__badge label card__badge--out">Wyprzedane</span>`
      : p.badge
        ? `<span class="card__badge label ${p.badge === "Nowość" ? "card__badge--terra" : ""}">${esc(p.badge)}</span>`
        : "";
    const swatches = (p.colors && p.colors.length > 1 ? p.colors : [])
      .map((k) => `<span class="swatch-dot" style="background:${COLORS[k].fabric}" title="${esc(COLORS[k].label)}"></span>`)
      .join("");
    const pr = p.sizePrices ? `od ${price(fromPrice(p))}` : price(p.price);
    return `<a class="card reveal" href="${url(p)}">
  <div class="card__media">
    ${badge}
    ${mockup(p)}
    ${p.photo || p.type === "poster" ? `<img class="card__flat" src="assets/img/designs/${p.image}-sm.webp" alt="" loading="lazy" decoding="async">` : ""}
  </div>
  <div class="card__body">
    <span class="label label--olive">${esc(p.code)} · ${esc(collName(p))}</span>
    <h3 class="h3" lang="en" style="--chars:${longestWord(p.name)}">${esc(p.name)}</h3>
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
    const color = l.color && COLORS[l.color] ? ` / ${COLORS[l.color].label}` : "";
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
    const h = $("#site-header");
    if (h) {
      h.outerHTML = `<a class="skip" href="#main">Przejdź do treści</a>
<div class="announce label"><span>Darmowa dostawa od ${FREE_SHIP} zł</span><span class="hide-s">Wysyłka w 2 dni robocze</span><span class="hide-s">30 dni na zwrot</span></div>
<header class="header">
  <div class="wrap header__in">
    <div class="header__left">
      <button class="burger" type="button" aria-label="Otwórz menu" aria-expanded="false" aria-controls="mobile-menu"><span></span></button>
      <nav class="nav" aria-label="Główna">${navLinks}</nav>
    </div>
    <a class="wordmark" href="index.html" aria-label="NORTHWAY — strona główna">NORTHWAY</a>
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
    ${NAV.map((n) => `<a href="${n.href}">${n.label}</a>`).join("")}
    <a href="kontakt.html">Kontakt</a>
  </nav>
  <div class="mobile-menu__foot">
    <a class="ig-link" href="${IG}" target="_blank" rel="noopener">${igIcon}<span>@northway.apparel</span></a>
    <a class="label label--dim" href="kontakt.html#faq">Pomoc i FAQ</a>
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
        <a class="wordmark" href="index.html">NORTHWAY</a>
        <p>Koszulki i plakaty projektowane w Polsce. Krótkie, numerowane serie, które po wyprzedaniu nie wracają.</p>
        <a class="ig-link" href="${IG}" target="_blank" rel="noopener">${igIcon}<span>@northway.apparel</span></a>
      </div>
      <div>
        <h4 class="label label--olive">Sklep</h4>
        <ul>
          <li><a href="sklep.html?typ=tee">Koszulki</a></li>
          <li><a href="sklep.html?typ=poster">Plakaty</a></li>
          <li><a href="sklep.html?kolekcja=NB">NB · Northbound</a></li>
          <li><a href="sklep.html?kolekcja=SY">SY · System</a></li>
          <li><a href="sklep.html?kolekcja=FD">FD · Field Division</a></li>
          <li><a href="sklep.html?kolekcja=AR">AR · Archive</a></li>
        </ul>
      </div>
      <div>
        <h4 class="label label--olive">Pomoc</h4>
        <ul>
          <li><a href="kontakt.html#dostawa">Dostawa</a></li>
          <li><a href="kontakt.html#zwroty">Zwroty i wymiany</a></li>
          <li><a href="regulamin.html#reklamacje">Reklamacje</a></li>
          <li><a href="kontakt.html#rozmiary">Tabela rozmiarów</a></li>
          <li><a href="kontakt.html">Kontakt</a></li>
        </ul>
      </div>
      <div>
        <h4 class="label label--olive">Northway</h4>
        <ul>
          <li><a href="o-marce.html">O marce</a></li>
          <li><a href="${IG}" target="_blank" rel="noopener">Instagram</a></li>
          <li><a href="regulamin.html">Regulamin</a></li>
          <li><a href="prywatnosc.html">Polityka prywatności</a></li>
        </ul>
      </div>
    </div>
    <div class="footer__bottom">
      <span class="label label--dim">© ${new Date().getFullYear()} Northway</span>
      <span class="label label--dim">Keep North.</span>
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
        <p style="margin:0 0 24px">Od ${FREE_SHIP} zł dostawa jest darmowa.</p>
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
        note.textContent = "Zapisane. Napiszemy przed następną serią.";
        note.className = "form-note is-ok";
        form.reset();
      });
    });
  }

  /* ---------- Lightbox ----------
     Pełny ekran, zoom do 8×: kółko myszy, szczypanie, podwójne kliknięcie / tapnięcie,
     przyciski +/−, klawiatura (+ − 0 ← → Esc). Przeciąganie przesuwa powiększone zdjęcie,
     a przy 100% przesunięcie w bok przełącza zdjęcie.
     item = { src, full?, alt, label?, href? } — `full` to wersja w pełnej rozdzielczości. */
  const fullSrc = (p) => (p.photo ? `assets/img/mockups/${p.photo}-xl.webp` : null);

  const Lightbox = (() => {
    const MAX = 8;
    let el, stage, img, items = [], idx = 0, lastFocus = null;
    let s = 1, tx = 0, ty = 0;
    const ptrs = new Map();
    let gesture = null, hideTimer = 0;

    function build() {
      el = document.createElement("div");
      el.className = "lb";
      el.hidden = true;
      el.setAttribute("role", "dialog");
      el.setAttribute("aria-modal", "true");
      el.setAttribute("aria-label", "Podgląd zdjęcia");
      el.innerHTML = `
        <div class="lb__bar">
          <span class="label lb__count" data-lb-count></span>
          <span class="label label--olive lb__cap" data-lb-cap></span>
          <div class="lb__tools">
            <button class="lb__btn" type="button" data-lb-zoom="-1" aria-label="Pomniejsz"><svg viewBox="0 0 18 18" aria-hidden="true"><path d="M3 9h12" stroke="currentColor" stroke-width="1.5"/></svg></button>
            <button class="label lb__pct" type="button" data-lb-reset data-lb-pct aria-label="Dopasuj do ekranu">100%</button>
            <button class="lb__btn" type="button" data-lb-zoom="1" aria-label="Powiększ"><svg viewBox="0 0 18 18" aria-hidden="true"><path d="M3 9h12M9 3v12" stroke="currentColor" stroke-width="1.5"/></svg></button>
            <button class="lb__btn lb__close" type="button" data-lb-close aria-label="Zamknij (Esc)">${closeIcon}</button>
          </div>
        </div>
        <div class="lb__stage" data-lb-stage><img class="lb__img" alt="" draggable="false"></div>
        <button class="lb__nav lb__nav--prev" type="button" data-lb-go="-1" aria-label="Poprzednie zdjęcie"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4 7 12l8 8" stroke="currentColor" stroke-width="1.5" fill="none"/></svg></button>
        <button class="lb__nav lb__nav--next" type="button" data-lb-go="1" aria-label="Następne zdjęcie"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 4 8 8-8 8" stroke="currentColor" stroke-width="1.5" fill="none"/></svg></button>
        <div class="lb__foot">
          <div class="lb__thumbs" data-lb-thumbs></div>
          <a class="link lb__link" data-lb-link hidden>Zobacz produkt <span>→</span></a>
          <span class="label label--dim lb__hint">Klik: przybliż / oddal · scroll lub szczypnięcie: zoom · przeciągnij: przesuń</span>
        </div>`;
      document.body.appendChild(el);
      stage = $("[data-lb-stage]", el);
      img = $(".lb__img", el);

      el.addEventListener("click", (e) => {
        if (e.target.closest("[data-lb-close]")) return close();
        const go = e.target.closest("[data-lb-go]");
        if (go) return show(idx + Number(go.dataset.lbGo));
        const z = e.target.closest("[data-lb-zoom]");
        if (z) return zoomAt(Number(z.dataset.lbZoom) > 0 ? s * 1.6 : s / 1.6, 0, 0, true);
        if (e.target.closest("[data-lb-reset]")) return reset(true);
        const t = e.target.closest("[data-lb-thumb]");
        if (t) return show(Number(t.dataset.lbThumb));
      });
      stage.addEventListener("wheel", (e) => {
        e.preventDefault();
        const c = local(e);
        const k = Math.exp(-(e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY) * 0.0016);
        zoomAt(s * k, c.x, c.y);
      }, { passive: false });
      stage.addEventListener("pointerdown", onDown);
      stage.addEventListener("pointermove", onMove);
      stage.addEventListener("pointerup", onUp);
      stage.addEventListener("pointercancel", onUp);
      window.addEventListener("resize", () => { if (!el.hidden) clamp(), apply(); });
    }

    // pozycja kursora względem środka zdjęcia (bez transformacji)
    function local(e) {
      const r = stage.getBoundingClientRect();
      return {
        x: e.clientX - r.left - (img.offsetLeft + img.offsetWidth / 2),
        y: e.clientY - r.top - (img.offsetTop + img.offsetHeight / 2)
      };
    }
    function clamp() {
      const mx = Math.max(0, (img.offsetWidth * s - stage.clientWidth) / 2);
      const my = Math.max(0, (img.offsetHeight * s - stage.clientHeight) / 2);
      tx = Math.min(mx, Math.max(-mx, tx));
      ty = Math.min(my, Math.max(-my, ty));
    }
    function apply(animate) {
      img.classList.toggle("is-anim", !!animate);
      img.style.transform = `translate(${tx}px, ${ty}px) scale(${s})`;
      stage.classList.toggle("is-zoomed", s > 1.01);
      $("[data-lb-pct]", el).textContent = `${Math.round(s * 100)}%`;
    }
    function zoomAt(ns, cx, cy, animate) {
      ns = Math.min(MAX, Math.max(1, ns));
      // punkt pod kursorem zostaje w miejscu
      tx = cx - (cx - tx) * (ns / s);
      ty = cy - (cy - ty) * (ns / s);
      s = ns;
      if (s === 1) tx = ty = 0;
      clamp();
      apply(animate);
    }
    function reset(animate) { s = 1; tx = ty = 0; apply(animate); }

    function onDown(e) {
      try { stage.setPointerCapture(e.pointerId); } catch (err) { /* np. zdarzenie syntetyczne */ }
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (ptrs.size === 2) {
        const [a, b] = [...ptrs.values()];
        gesture = { type: "pinch", d: Math.hypot(a.x - b.x, a.y - b.y), s, tx, ty, mid: local({ clientX: (a.x + b.x) / 2, clientY: (a.y + b.y) / 2 }) };
      } else {
        gesture = { type: "drag", x0: e.clientX, y0: e.clientY, tx, ty, moved: false };
      }
    }
    function onMove(e) {
      if (!ptrs.has(e.pointerId) || !gesture) return;
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (gesture.type === "pinch" && ptrs.size >= 2) {
        const [a, b] = [...ptrs.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        s = gesture.s; tx = gesture.tx; ty = gesture.ty;
        zoomAt(gesture.s * (d / gesture.d), gesture.mid.x, gesture.mid.y);
        return;
      }
      if (gesture.type !== "drag") return;
      const dx = e.clientX - gesture.x0, dy = e.clientY - gesture.y0;
      if (Math.abs(dx) + Math.abs(dy) > 6) gesture.moved = true;
      if (s > 1.01) {
        tx = gesture.tx + dx; ty = gesture.ty + dy;
        clamp(); apply();
      } else if (items.length > 1) {
        img.style.transform = `translateX(${dx}px)`;
      }
    }
    function onUp(e) {
      if (!ptrs.has(e.pointerId)) return;
      ptrs.delete(e.pointerId);
      const g = gesture;
      if (ptrs.size > 0) {
        // po szczypaniu zostaje jeden palec — przechodzimy płynnie w przesuwanie
        const [p] = [...ptrs.values()];
        gesture = { type: "drag", x0: p.x, y0: p.y, tx, ty, moved: true };
        return;
      }
      gesture = null;
      if (!g || g.type !== "drag") return;
      const dx = e.clientX - g.x0;
      if (s <= 1.01 && g.moved) {
        if (Math.abs(dx) > 60 && items.length > 1) return show(idx + (dx < 0 ? 1 : -1));
        return apply(true);
      }
      if (g.moved) return;
      // jedno kliknięcie: przybliża w tym miejscu, a przy przybliżeniu wraca do całości
      if (s > 1.01) return reset(true);
      // przy setPointerCapture celem jest zawsze scena, więc sprawdzamy położenie kursora
      const ir = img.getBoundingClientRect();
      const onImg = e.clientX >= ir.left && e.clientX <= ir.right && e.clientY >= ir.top && e.clientY <= ir.bottom;
      if (onImg) zoomAt(2.5, local(e).x, local(e).y, true);
      else close();
    }

    function show(i) {
      if (!items.length) return;
      idx = (i + items.length) % items.length;
      const it = items[idx];
      reset();
      img.classList.remove("is-loaded");
      img.alt = it.alt || "";
      let first = true;
      img.onload = () => {
        img.classList.add("is-loaded");
        // np. „Detal nadruku” otwiera się od razu przybliżony
        if (first && it.zoom) zoomAt(it.zoom, 0, -img.offsetHeight * 0.04, true);
        first = false;
      };
      img.src = it.src;
      if (it.full && it.full !== it.src) {
        const hi = new Image();
        hi.onload = () => { if (items[idx] === it) img.src = it.full; };
        hi.src = it.full;
      }
      $("[data-lb-count]", el).textContent = `${String(idx + 1).padStart(2, "0")} / ${String(items.length).padStart(2, "0")}`;
      $("[data-lb-cap]", el).textContent = it.label || "";
      const link = $("[data-lb-link]", el);
      link.hidden = !it.href;
      if (it.href) link.href = it.href;
      el.classList.toggle("is-single", items.length < 2);
      $$("[data-lb-thumb]", el).forEach((t) => t.setAttribute("aria-current", String(Number(t.dataset.lbThumb) === idx)));
      const cur = $(`[data-lb-thumb="${idx}"]`, el);
      if (cur) cur.scrollIntoView({ block: "nearest", inline: "center" });
    }

    function onKey(e) {
      if (el.hidden) return;
      if (e.key === "Escape") { e.stopPropagation(); close(); }
      else if (e.key === "ArrowRight") show(idx + 1);
      else if (e.key === "ArrowLeft") show(idx - 1);
      else if (e.key === "+" || e.key === "=") zoomAt(s * 1.6, 0, 0, true);
      else if (e.key === "-") zoomAt(s / 1.6, 0, 0, true);
      else if (e.key === "0") reset(true);
      else if (e.key === "Tab") {
        // fokus zostaje w oknie
        const f = $$("button:not([hidden]), a:not([hidden])", el).filter((n) => n.offsetParent);
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    }

    function open(list, i = 0) {
      if (!el) build();
      clearTimeout(hideTimer);
      items = list;
      lastFocus = document.activeElement;
      $("[data-lb-thumbs]", el).innerHTML = list.length > 1
        ? list.map((it, n) => `<button class="lb__thumb" type="button" data-lb-thumb="${n}" aria-label="Zdjęcie ${n + 1}"><img src="${esc(it.thumb || it.src)}" alt="" loading="lazy"></button>`).join("")
        : "";
      el.hidden = false;
      document.documentElement.classList.add("is-locked");
      requestAnimationFrame(() => el.classList.add("is-open"));
      document.addEventListener("keydown", onKey, true);
      show(i);
      $("[data-lb-close]", el).focus({ preventScroll: true });
    }
    function close() {
      el.classList.remove("is-open");
      document.removeEventListener("keydown", onKey, true);
      document.documentElement.classList.remove("is-locked");
      hideTimer = setTimeout(() => { el.hidden = true; img.removeAttribute("src"); }, 220);
      if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    }
    return { open, close };
  })();

  // Dowolny element z [data-zoom] otwiera lightbox; elementy z tym samym data-zoom tworzą galerię.
  function bindZoomables() {
    document.addEventListener("click", (e) => {
      const t = e.target.closest("[data-zoom]");
      if (!t) return;
      e.preventDefault();
      const group = $$(`[data-zoom="${t.dataset.zoom}"]`);
      const list = group.map((n) => ({
        src: n.dataset.src, full: n.dataset.full, thumb: n.dataset.thumb,
        alt: n.dataset.alt || "", label: n.dataset.label, href: n.dataset.href
      }));
      Lightbox.open(list, group.indexOf(t));
    });
  }

  // Taśma zdjęć z terenu na stronie głównej — wszystkie koszulki ze zdjęciem.
  function renderLookbook() {
    const el = $("[data-lookbook]");
    if (!el) return;
    const list = PRODUCTS.filter((p) => p.type === "tee" && p.photo);
    const track = $("[data-lookbook-track]", el);
    track.innerHTML = list.map((p) => `
      <figure class="look__item">
        <button class="look__btn" type="button" data-zoom="look"
          data-src="assets/img/mockups/${p.photo}.webp" data-full="${fullSrc(p)}" data-thumb="assets/img/mockups/${p.photo}-sm.webp"
          data-alt="${esc(p.name)} — koszulka, nadruk na plecach" data-label="${esc(p.code)} // ${esc(p.name)}" data-href="${url(p)}"
          aria-label="Powiększ zdjęcie: ${esc(p.name)}">
          <img class="shot shot--photo" src="assets/img/mockups/${p.photo}-sm.webp" srcset="assets/img/mockups/${p.photo}-sm.webp 600w, assets/img/mockups/${p.photo}.webp 1200w" sizes="(max-width: 700px) 78vw, 30vw" alt="${esc(p.name)} — koszulka" loading="lazy" decoding="async" onload="this.classList.add('is-loaded')">
          <span class="look__zoom" aria-hidden="true">${zoomIcon}</span>
        </button>
        <figcaption>
          <a class="look__name" href="${url(p)}"><span class="label label--olive">${esc(p.code)} · ${esc(p.fit)}</span><span>${esc(p.name)}</span></a>
          <span class="look__price">${price(p.price)}</span>
        </figcaption>
      </figure>`).join("");
    const step = () => Math.max(260, track.clientWidth * 0.8);
    el.addEventListener("click", (e) => {
      const b = e.target.closest("[data-look-go]");
      if (b) track.scrollBy({ left: step() * Number(b.dataset.lookGo), behavior: "smooth" });
    });
    const sync = () => {
      const max = track.scrollWidth - track.clientWidth - 2;
      $("[data-look-go='-1']", el).disabled = track.scrollLeft <= 2;
      $("[data-look-go='1']", el).disabled = track.scrollLeft >= max;
    };
    track.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync);
    sync();
  }
  // Wszystkie grafiki nadruków (strona „O marce”) — klik = pełny ekran.
  function renderDesigns() {
    const el = $("[data-designs]");
    if (!el) return;
    const list = PRODUCTS.filter((p) => p.type === "tee");
    el.innerHTML = list.map((p) => `
      <figure class="design">
        <button class="design__btn" type="button" data-zoom="designs"
          data-src="assets/img/designs/${p.image}.webp" data-thumb="assets/img/designs/${p.image}-sm.webp"
          data-alt="Grafika ${esc(p.name)}" data-label="${esc(p.code)} // ${esc(p.name)}" data-href="${url(p)}"
          aria-label="Powiększ grafikę: ${esc(p.name)}">
          <img src="assets/img/designs/${p.image}-sm.webp" alt="Grafika ${esc(p.name)}" loading="lazy" decoding="async">
        </button>
        <figcaption class="label"><span class="label--olive">${esc(p.code)}</span> ${esc(p.name)}</figcaption>
      </figure>`).join("");
  }
  const zoomIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5M10.5 7.5v6M7.5 10.5h6"/></svg>';

  /* ---------- Init ---------- */
  // Najdłuższe słowo nagłówka (np. PRYWATNOŚCI) ustala górną granicę rozmiaru czcionki w CSS,
  // żeby duży nagłówek na telefonie nie wychodził poza ekran.
  const longestWord = (s) => Math.max(...String(s).trim().split(/[\s\u00AD]+/).map((w) => w.length));

  function init() {
    renderLayout();
    $$(".page-head .h1, .feature .h2").forEach((h) => h.style.setProperty("--chars", longestWord(h.innerText)));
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

    renderLookbook();
    renderDesigns();
    bindZoomables();
    bindSignup();
    observeReveals();
  }

  window.NW = {
    PRODUCTS, COLORS, FREE_SHIP, $, $$, esc, price, byId, unitPrice, url, card, mockup,
    monogram, scalebar, crosshair, Cart, lineItem, bindLineControls, shipMeter, toast, openCart,
    observeReveals, EMAIL_RE, Lightbox, fullSrc, zoomIcon, longestWord
  };

  // Skrypty są ładowane na końcu <body>, więc DOM jest już gotowy.
  init();
})();
