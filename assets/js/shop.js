/* NORTHWAY — lista produktów z filtrami (stan w adresie URL). */
(function () {
  "use strict";
  const { $, $$, PRODUCTS, card, observeReveals } = window.NW;
  const COLL = window.NW_COLLECTIONS;
  const grid = $("[data-shop-grid]");
  const params = new URLSearchParams(location.search);
  // stare linki typu ?kolekcja=NB/002 prowadzą do całej serii NB
  const collKey = (k) => (!k || COLL[k] ? k || "" : COLL[k.split("/")[0]] ? k.split("/")[0] : k);
  const state = { typ: params.get("typ") || "", kolekcja: collKey(params.get("kolekcja")), sort: params.get("sort") || "" };

  // Filtry serii z katalogu (tylko serie, w których coś jest) — nowa seria z panelu pojawi się sama.
  const collGroup = $('[data-filter="kolekcja"]');
  Object.keys(COLL)
    .filter((k) => PRODUCTS.some((p) => p.collection === k))
    .forEach((k) => collGroup.insertAdjacentHTML("beforeend",
      `<button class="chip" type="button" data-value="${k}" aria-pressed="false">${COLL[k].name.split(" — ")[0]}</button>`));

  const plural =(n) => (n === 1 ? "produkt" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? "produkty" : "produktów");

  function render() {
    let list = PRODUCTS.filter((p) => (!state.typ || p.type === state.typ) && (!state.kolekcja || p.collection === state.kolekcja));
    const fp = (p) => (p.sizePrices ? Math.min(...Object.values(p.sizePrices)) : p.price);
    if (state.sort === "asc") list = [...list].sort((a, b) => fp(a) - fp(b));
    if (state.sort === "desc") list = [...list].sort((a, b) => fp(b) - fp(a));
    if (state.sort === "name") list = [...list].sort((a, b) => a.name.localeCompare(b.name, "pl"));

    grid.innerHTML = list.length
      ? list.map(card).join("")
      : `<div class="empty" style="grid-column:1/-1"><p class="h3">Nic tu nie ma.</p><p>Ten kierunek jest jeszcze pusty. Zmień filtry.</p></div>`;
    $("[data-count]").textContent = `${list.length} ${plural(list.length)}`;

    // chips
    $$("[data-filter]").forEach((g) => {
      const key = g.dataset.filter;
      $$(".chip", g).forEach((c) => c.setAttribute("aria-pressed", String(c.dataset.value === state[key])));
    });
    $("[data-sort]").value = state.sort;

    // headline
    const title = $("[data-shop-title]");
    const kicker = $("[data-shop-kicker]");
    if (state.kolekcja && COLL[state.kolekcja]) {
      title.textContent = COLL[state.kolekcja].name;
      kicker.textContent = `Seria ${COLL[state.kolekcja].code}`;
    } else if (state.typ === "tee") { title.textContent = "Koszulki"; kicker.textContent = "Heavyweight i oversized"; }
    else if (state.typ === "poster") { title.textContent = "Field Prints"; kicker.textContent = "Plakaty A3 i A2"; }
    else { title.textContent = "Sklep"; kicker.textContent = "Wszystkie serie"; }
    document.title = `${title.textContent} — NORTHWAY`;

    // url + nav state
    const q = new URLSearchParams();
    Object.entries(state).forEach(([k, v]) => v && q.set(k, v));
    history.replaceState(null, "", q.toString() ? `?${q}` : location.pathname);
    $$(".nav a").forEach((a) => {
      const href = a.getAttribute("href");
      const on = (href === "sklep.html" && !state.typ) || href === `sklep.html?typ=${state.typ}`;
      if (href.startsWith("sklep.html")) on ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current");
    });
    observeReveals(grid);
  }

  $$("[data-filter]").forEach((g) =>
    g.addEventListener("click", (e) => {
      const c = e.target.closest(".chip");
      if (!c) return;
      state[g.dataset.filter] = c.dataset.value;
      render();
    })
  );
  $("[data-sort]").addEventListener("change", (e) => { state.sort = e.target.value; render(); });

  // nav links to the same page should just re-filter
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="sklep.html"]');
    if (!a || e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    const q = new URLSearchParams(a.getAttribute("href").split("?")[1] || "");
    state.typ = q.get("typ") || "";
    state.kolekcja = collKey(q.get("kolekcja"));
    render();
    const m = $("#mobile-menu.is-open");
    if (m) $("[data-close-menu]").click();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  render();
})();
