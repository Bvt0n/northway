/* NORTHWAY — karta produktu. */
(function () {
  "use strict";
  const { $, $$, esc, price, byId, unitPrice, mockup, card, COLORS, PRODUCTS, Cart, toast, openCart, crosshair, observeReveals, FREE_SHIP } = window.NW;
  const root = $("[data-pdp]");
  const id = new URLSearchParams(location.search).get("id");
  const p = byId(id);

  if (!p) {
    root.innerHTML = `<div class="lost" style="grid-column:1/-1">
      <p class="label label--olive">Błąd nawigacji // 404</p>
      <h1 class="h1 fit" style="--fs:clamp(44px,7vw,112px);--chars:8">Zgubiony<br>szlak.</h1>
      <p class="lead">Tego produktu nie ma na mapie. Może seria się skończyła.</p>
      <div><a class="btn btn--primary" href="sklep.html">Wróć do sklepu <span class="arrow">→</span></a></div></div>`;
    $("[data-related]").closest("section").remove();
    return;
  }

  const isTee = p.type === "tee";
  const sizes = Object.keys(p.sizes);
  const state = {
    color: isTee ? p.colors[0] : null,
    size: null,
    qty: 1,
    view: "mock"
  };

  document.title = `${p.name} — NORTHWAY`;
  const md = document.querySelector('meta[name="description"]');
  if (md) md.setAttribute("content", `${p.name} — ${p.fit}. ${p.desc}`);
  $("[data-crumbs]").insertAdjacentHTML("beforeend", `<span>/</span><span aria-current="page">${esc(p.name)}</span>`);

  const views = [
    ...(p.photo || !isTee ? [{ key: "mock", label: isTee ? "Koszulka" : "Plakat w ramie" }] : []),
    { key: "flat", label: "Grafika" },
    { key: "detail", label: "Detal nadruku" }
  ];
  state.view = views[0].key;
  const multiColor = isTee && p.colors.length > 1;

  const perkIcon = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">${d}</svg>`;

  const sizeTable = isTee
    ? `<table class="table"><thead><tr><th>Rozmiar</th><th>Szer. klatki</th><th>Długość</th></tr></thead><tbody>
       ${[["S", 54, 70], ["M", 57, 72], ["L", 60, 74], ["XL", 63, 76], ["XXL", 66, 78]]
         .map(([s, w, l]) => {
           const add = /oversized/i.test(p.fit) ? 4 : 0;
           return `<tr><td>${s}</td><td>${w + add} cm</td><td>${l + (add ? 2 : 0)} cm</td></tr>`;
         }).join("")}
       </tbody></table><p style="margin:12px 0 0">Wymiary na płasko. ${/oversized/i.test(p.fit) ? "Krój oversized. Jeśli wolisz klasyczny, weź rozmiar mniej." : "Krój regularny, prosty."}</p>`
    : `<table class="table"><thead><tr><th>Format</th><th>Wymiary</th><th>Cena</th></tr></thead><tbody>
       <tr><td>A3</td><td>297 × 420 mm</td><td>${price(p.sizePrices.A3)}</td></tr>
       <tr><td>A2</td><td>420 × 594 mm</td><td>${price(p.sizePrices.A2)}</td></tr></tbody></table>`;

  root.innerHTML = `
  <div class="gallery">
    <div class="gallery__thumbs" role="group" aria-label="Widoki produktu">
      ${views.map((v, i) => `<button class="gallery__thumb" type="button" data-view="${v.key}" aria-pressed="${i === 0}" aria-label="${v.label}"></button>`).join("")}
    </div>
    <div class="gallery__main" data-main></div>
  </div>

  <div class="buy">
    <p class="label label--olive"><span>${esc(p.code)}</span><span>//</span><span>${esc(p.meta)}</span></p>
    <h1 class="h1 buy__title" lang="en" style="--chars:${NW.longestWord(p.name)}">${esc(p.name)}</h1>
    <p class="buy__fit">${esc(p.fit)}${isTee ? `, ${COLORS[state.color].label}, 100% bawełna, 240 g/m²` : ""}</p>
    <p class="buy__price" data-price>${price(p.sizePrices ? Math.min(...Object.values(p.sizePrices)) : p.price)}</p>

    ${multiColor ? `<div class="buy__group">
      <div class="buy__group-head"><span class="label">Kolor: <span data-color-label>${COLORS[state.color].label}</span></span></div>
      <div class="colors" role="group" aria-label="Kolor">
        ${p.colors.map((c) => `<button class="color-opt" type="button" data-color="${c}" aria-pressed="${c === state.color}"><span class="swatch-dot" style="background:${COLORS[c].fabric}"></span>${COLORS[c].label}</button>`).join("")}
      </div>
    </div>` : ""}

    <div class="buy__group">
      <div class="buy__group-head">
        <span class="label">${isTee ? "Rozmiar" : "Format"}</span>
        <button class="label" type="button" data-open-sizes>${isTee ? "Tabela rozmiarów" : "Wymiary"}</button>
      </div>
      <div class="sizes" role="group" aria-label="${isTee ? "Rozmiar" : "Format"}">
        ${sizes.map((s) => `<button class="size-opt" type="button" data-size="${s}" aria-pressed="false" ${p.sizes[s] ? "" : 'disabled aria-label="' + s + ', wyprzedane"'}>${s}</button>`).join("")}
      </div>
      ${(() => { const out = sizes.filter((s) => !p.sizes[s]); return out.length && out.length < sizes.length ? `<p class="label label--dim sizes__note">Wyprzedane: ${out.join(", ")}</p>` : ""; })()}
    </div>

    <div class="buy__actions">
      <div class="qty">
        <button type="button" data-q="-1" aria-label="Mniej">−</button>
        <input type="number" value="1" min="1" max="10" aria-label="Ilość" data-qty>
        <button type="button" data-q="1" aria-label="Więcej">+</button>
      </div>
      <button class="btn btn--primary" type="button" data-add>Dodaj do koszyka</button>
    </div>
    <p class="buy__msg" data-msg aria-live="polite"></p>

    <ul class="buy__perks">
      <li>${perkIcon('<path d="M3 7h11v9H3zM14 10h4l3 3v3h-7z"/><circle cx="7" cy="17.5" r="1.5"/><circle cx="17" cy="17.5" r="1.5"/>')}Darmowa dostawa od ${FREE_SHIP} zł, wysyłka w 2 dni robocze</li>
      <li>${perkIcon('<path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4"/>')}30 dni na zwrot lub wymianę rozmiaru</li>
      <li>${crosshair(18)}Projekt ${esc(p.code)} nie wraca po wyprzedaniu</li>
    </ul>

    <p class="buy__desc">${esc(p.desc)}</p>

    <div class="acc">
      <details>
        <summary>${isTee ? "Materiał i pielęgnacja" : "Papier i druk"}</summary>
        <div class="acc__body">${isTee
          ? `<ul><li>100% bawełna czesana, 240 g/m²</li><li>${/oversized/i.test(p.fit) ? "Krój oversized, opuszczone ramię" : "Krój regularny, prosty"}</li><li>Ściągacz przy szyi 2 cm, podwójne szwy</li><li>Pranie w 30°C na lewej stronie, bez suszarki</li></ul>`
          : `<ul><li>Druk giclée, tusze pigmentowe</li><li>Papier matowy 250 g/m², lekko kremowy</li><li>Wysyłka w sztywnej tubie</li><li>Rama nie jest częścią zestawu</li></ul>`}</div>
      </details>
      <details id="sizes-acc">
        <summary>${isTee ? "Tabela rozmiarów" : "Wymiary"}</summary>
        <div class="acc__body">${sizeTable}</div>
      </details>
      <details>
        <summary>Dostawa i zwroty</summary>
        <div class="acc__body"><ul><li>Paczkomat InPost: 14,99 zł, kurier DPD: 19,99 zł</li><li>Darmowa dostawa od ${FREE_SHIP} zł, wysyłka w ciągu 2 dni roboczych</li><li>30 dni na zwrot bez podania przyczyny (ustawowo 14)</li><li>2 lata odpowiedzialności za wady, szczegóły w <a href="regulamin.html#reklamacje">regulaminie</a></li></ul></div>
      </details>
    </div>
  </div>`;

  /* ---------- Gallery ---------- */
  const main = $("[data-main]");
  const flatSrc = () => `assets/img/designs/${p.image}.webp`;
  function viewHTML(v, large) {
    if (v === "mock") return mockup(p, state.color, { large });
    if (v === "flat") return `<img src="${flatSrc()}" alt="${esc(p.name)} — grafika" decoding="async">`;
    return `<img class="is-detail" src="${flatSrc()}" alt="${esc(p.name)} — detal nadruku" decoding="async">`;
  }
  function renderGallery() {
    // Na widoku grafiki nadruk ma własny podpis w lewym dolnym rogu — nie nakładamy drugiego.
    main.innerHTML = viewHTML(state.view, true)
      + (state.view === "flat" ? "" : `<span class="gallery__tag label">${esc(p.code)} // ${views.find((v) => v.key === state.view).label}</span>`)
      + `<span class="gallery__zoom label" aria-hidden="true">${window.NW.zoomIcon}<span>Powiększ</span></span>`;
    main.classList.toggle("is-dark", !(state.view === "mock" && !isTee));
    $$(".gallery__thumb").forEach((t) => {
      t.innerHTML = viewHTML(t.dataset.view, false);
      t.setAttribute("aria-pressed", String(t.dataset.view === state.view));
    });
  }
  function setView(key) {
    state.view = key;
    renderGallery();
  }
  $(".gallery__thumbs").addEventListener("click", (e) => {
    const t = e.target.closest("[data-view]");
    if (t) setView(t.dataset.view);
  });

  /* ---------- Powiększanie ---------- */
  const viewLabel = (v) => `${p.code} // ${v.label}`;
  const lbItems = () => views.map((v) => {
    if (v.key === "mock" && isTee) {
      return { src: `assets/img/mockups/${p.photo}.webp`, full: window.NW.fullSrc(p), thumb: `assets/img/mockups/${p.photo}-sm.webp`, alt: `${p.name} — koszulka`, label: viewLabel(v) };
    }
    // grafika, detal i plakat pokazujemy jako pełną grafikę — detal od razu przybliżony
    return { src: flatSrc(), thumb: `assets/img/designs/${p.image}-sm.webp`, alt: `${p.name} — grafika`, label: viewLabel(v), zoom: v.key === "detail" ? 2.2 : 0 };
  });
  const openZoom = () => window.NW.Lightbox.open(lbItems(), views.findIndex((v) => v.key === state.view));

  main.setAttribute("role", "button");
  main.setAttribute("tabindex", "0");
  main.setAttribute("aria-label", "Powiększ zdjęcie na pełny ekran");
  main.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openZoom(); }
  });

  // Komputer: lupa podąża za kursorem. Telefon: przesunięcie w bok zmienia widok.
  const fine = matchMedia("(hover: hover) and (pointer: fine)");
  main.addEventListener("pointermove", (e) => {
    if (!fine.matches || e.pointerType !== "mouse" || state.view === "detail") return;
    const im = main.querySelector("img");
    if (!im) return;
    const r = main.getBoundingClientRect();
    im.style.transformOrigin = `${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`;
    main.classList.add("is-loupe");
  });
  main.addEventListener("pointerleave", () => main.classList.remove("is-loupe"));

  let swipe = null, swiped = false;
  main.addEventListener("pointerdown", (e) => {
    swiped = false;
    if (e.pointerType !== "mouse") swipe = { x: e.clientX, y: e.clientY };
  });
  main.addEventListener("pointerup", (e) => {
    if (!swipe) return;
    const dx = e.clientX - swipe.x, dy = e.clientY - swipe.y;
    swipe = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      swiped = true;
      const i = views.findIndex((v) => v.key === state.view);
      setView(views[(i + (dx < 0 ? 1 : -1) + views.length) % views.length].key);
    }
  });
  main.addEventListener("pointercancel", () => (swipe = null));
  main.addEventListener("click", () => {
    if (swiped) { swiped = false; return; }
    main.classList.remove("is-loupe");
    openZoom();
  });

  /* ---------- Options ---------- */
  function syncPrice() {
    $("[data-price]").textContent = state.size ? price(unitPrice(p, state.size)) : $("[data-price]").textContent;
  }
  root.addEventListener("click", (e) => {
    const c = e.target.closest("[data-color]");
    if (c) {
      state.color = c.dataset.color;
      $$("[data-color]").forEach((b) => b.setAttribute("aria-pressed", String(b === c)));
      $("[data-color-label]").textContent = COLORS[state.color].label;
      renderGallery();
    }
    const s = e.target.closest("[data-size]");
    if (s && !s.disabled) {
      state.size = s.dataset.size;
      $$("[data-size]").forEach((b) => b.setAttribute("aria-pressed", String(b === s)));
      $("[data-msg]").textContent = "";
      syncPrice();
    }
    const q = e.target.closest("[data-q]");
    if (q) {
      state.qty = Math.max(1, Math.min(10, state.qty + Number(q.dataset.q)));
      $("[data-qty]").value = state.qty;
    }
    if (e.target.closest("[data-open-sizes]")) {
      const d = $("#sizes-acc");
      d.open = true;
      d.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    if (e.target.closest("[data-add]")) addToCart();
  });
  $("[data-qty]").addEventListener("change", (e) => {
    state.qty = Math.max(1, Math.min(10, parseInt(e.target.value, 10) || 1));
    e.target.value = state.qty;
  });

  function addToCart() {
    if (soldOut) return;
    if (!state.size) {
      $("[data-msg]").textContent = isTee ? "Wybierz rozmiar." : "Wybierz format.";
      $(".sizes button:not(:disabled)").focus();
      return;
    }
    Cart.add({ id: p.id, color: state.color, size: state.size, qty: state.qty });
    const btn = $("[data-add]");
    btn.textContent = "Dodano ✓";
    setTimeout(() => (btn.textContent = "Dodaj do koszyka"), 1600);
    toast(`<span>${esc(p.name)} / ${esc(state.size)} — w koszyku</span><a href="#" data-open-cart>Zobacz koszyk</a>`);
  }

  renderGallery();

  // Wszystkie rozmiary wyprzedane — przycisk nieaktywny, jasny komunikat zamiast „wybierz rozmiar”.
  const soldOut = !Object.values(p.sizes).some(Boolean);
  if (soldOut) {
    const btn = $("[data-add]");
    btn.textContent = "Wyprzedane";
    btn.disabled = true;
    $("[data-msg]").textContent = "Ten projekt się wyprzedał. Zapisz się do newslettera, żeby nie przegapić następnego.";
  }

  /* ---------- Related ---------- */
  const related = PRODUCTS.filter((x) => x.id !== p.id && x.type === p.type)
    .sort((a, b) => (b.collection === p.collection) - (a.collection === p.collection))
    .slice(0, 4);
  $("[data-related]").innerHTML = related.map(card).join("");
  observeReveals($("[data-related]"));
})();
