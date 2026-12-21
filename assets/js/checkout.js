/* NORTHWAY — koszyk i kasa (wersja testowa: zamówienie zapisywane lokalnie, bez płatności). */
(function () {
  "use strict";
  const { $, $$, esc, price, Cart, lineItem, bindLineControls, shipMeter, FREE_SHIP, EMAIL_RE } = window.NW;
  const root = $("[data-checkout]");

  const SHIPPING = [
    { id: "inpost", name: "Paczkomat InPost", note: "1–2 dni robocze", cost: 14.99 },
    { id: "dpd", name: "Kurier DPD", note: "1–2 dni robocze", cost: 19.99 }
  ];
  const PAYMENTS = [
    { id: "blik", name: "BLIK", note: "Kod z aplikacji bankowej" },
    { id: "p24", name: "Szybki przelew", note: "Przelewy24" },
    { id: "card", name: "Karta płatnicza", note: "Visa / Mastercard" }
  ];
  // AMBSH100 — kod testowy: produkty za 0 zł, dostawa płatna normalnie. Usunąć przed startem sprzedaży.
  const PROMOS = { KEEPNORTH: 0.1, AMBSH100: 1 };

  // Dane z formularza przeżywają odświeżenie i powrót z karty produktu (do zamknięcia karty).
  const saved = (() => { try { return JSON.parse(sessionStorage.getItem("nw_checkout")) || {}; } catch (e) { return {}; } })();
  const state = {
    ship: SHIPPING.some((s) => s.id === saved.ship) ? saved.ship : "inpost",
    pay: saved.pay || "blik",
    promo: sessionStorage.getItem("nw_promo") || "",
    form: saved.form || {}
  };
  const save = () => sessionStorage.setItem("nw_checkout", JSON.stringify({ ship: state.ship, pay: state.pay, form: state.form }));

  function calc() {
    const sub = Cart.subtotal();
    const rate = PROMOS[state.promo] || 0;
    const disc = Math.round(sub * rate * 100) / 100;
    const s = SHIPPING.find((x) => x.id === state.ship);
    const ship = sub - disc >= FREE_SHIP || s.cost === 0 ? 0 : s.cost;
    return { sub, disc, ship, total: Math.max(0, sub - disc + ship) };
  }

  function totalsHTML() {
    const t = calc();
    return `<div class="totals">
      <div><span>Suma częściowa</span><span>${price(t.sub)}</span></div>
      ${t.disc ? `<div class="is-discount"><span>Rabat ${esc(state.promo)} (−${PROMOS[state.promo] * 100}%)</span><span>−${price(t.disc)}</span></div>` : ""}
      <div><span>Dostawa</span><span>${t.ship ? price(t.ship) : "0,00 zł"}</span></div>
      <div class="totals__sum"><span>Do zapłaty</span><span>${price(t.total)}</span></div>
    </div>`;
  }

  function field(name, label, opts = {}) {
    const v = esc(state.form[name] || "");
    return `<div class="field ${opts.full ? "full" : ""}">
      <label for="f-${name}">${label}</label>
      <input class="input" id="f-${name}" name="${name}" type="${opts.type || "text"}" value="${v}"
        ${opts.auto ? `autocomplete="${opts.auto}"` : ""} ${opts.required === false ? "" : "required"} ${opts.attrs || ""}>
      <span class="field__err" id="e-${name}"></span>
    </div>`;
  }

  function render() {
    const lines = Cart.lines();
    if (!lines.length) {
      root.innerHTML = `<div class="done">
        <p class="label">Koszyk</p>
        <p class="done__code">Koszyk jest pusty.</p>
        <p class="lead">Nie masz jeszcze nic w koszyku. Od ${price(FREE_SHIP)} dostawa jest darmowa.</p>
        <div style="margin-top:32px"><a class="btn btn--primary" href="sklep.html">Przejdź do sklepu <span class="arrow">→</span></a></div>
      </div>`;
      return;
    }

    root.innerHTML = `<form class="checkout" novalidate data-form>
      <div>
        <fieldset class="fieldset">
          <legend><span class="label">01</span><span class="h3">Twoje produkty</span></legend>
          <div data-lines>${lines.map(lineItem).join("")}</div>
        </fieldset>

        <fieldset class="fieldset">
          <legend><span class="label">02</span><span class="h3">Dane do wysyłki</span></legend>
          <div class="fields">
            ${field("email", "E‑mail", { type: "email", auto: "email", full: true })}
            ${field("first", "Imię", { auto: "given-name" })}
            ${field("last", "Nazwisko", { auto: "family-name" })}
            ${field("street", "Ulica i numer", { auto: "address-line1", full: true })}
            ${field("zip", "Kod pocztowy", { auto: "postal-code", attrs: 'inputmode="numeric" placeholder="00-000" maxlength="6"' })}
            ${field("city", "Miasto", { auto: "address-level2" })}
            ${field("phone", "Telefon", { type: "tel", auto: "tel", full: true, attrs: 'placeholder="+48"' })}
          </div>
        </fieldset>

        <fieldset class="fieldset">
          <legend><span class="label">03</span><span class="h3">Dostawa</span></legend>
          ${SHIPPING.map((s) => `<label class="radio-card">
            <input type="radio" name="ship" value="${s.id}" ${s.id === state.ship ? "checked" : ""}>
            <div><strong>${s.name}</strong><span>${s.note}</span></div>
            <span>${s.cost ? price(s.cost) : "0,00 zł"}</span>
          </label>`).join("")}
        </fieldset>

        <fieldset class="fieldset">
          <legend><span class="label">04</span><span class="h3">Płatność</span></legend>
          ${PAYMENTS.map((s) => `<label class="radio-card">
            <input type="radio" name="pay" value="${s.id}" ${s.id === state.pay ? "checked" : ""}>
            <div><strong>${s.name}</strong><span>${s.note}</span></div><span></span>
          </label>`).join("")}
        </fieldset>
      </div>

      <aside class="summary" aria-label="Podsumowanie">
        <h2 class="h3">Podsumowanie</h2>
        <div style="margin:18px 0">${shipMeter(calc().sub - calc().disc)}</div>
        <div class="promo">
          <label class="sr-only" for="promo">Kod rabatowy</label>
          <input class="input" id="promo" placeholder="Kod rabatowy" value="${esc(state.promo)}" data-promo-input>
          <button class="btn btn--ghost" type="button" data-promo>Użyj</button>
        </div>
        <p class="form-note" data-promo-msg style="margin:-8px 0 16px"></p>
        <div data-totals>${totalsHTML()}</div>
        <label style="display:flex;gap:10px;margin-top:20px;font-size:13px;color:var(--cream-dim);align-items:flex-start">
          <input type="checkbox" name="terms" required style="accent-color:var(--terra);margin-top:3px">
          <span>Akceptuję <a href="regulamin.html" target="_blank">regulamin sklepu</a> i zapoznałem/am się z <a href="prywatnosc.html" target="_blank">polityką prywatności</a>.</span>
        </label>
        <span class="field__err" id="e-terms"></span>
        <button class="btn btn--primary btn--block" type="submit" style="margin-top:16px">Zamawiam i płacę <span class="arrow">→</span></button>
        <p class="test-note"><b>TEST</b><span>Sklep działa w trybie testowym. Zamówienie zapisze się tylko w tej przeglądarce i żadna płatność nie zostanie pobrana.</span></p>
      </aside>
    </form>`;

    const form = $("[data-form]");
    bindLineControls($("[data-lines]"));
    form.addEventListener("input", (e) => {
      if (e.target.name && e.target.type !== "radio" && e.target.type !== "checkbox") {
        // 00000 → 00-000
        if (e.target.name === "zip" && /^\d{3,5}$/.test(e.target.value)) e.target.value = e.target.value.replace(/^(\d{2})(\d+)$/, "$1-$2");
        state.form[e.target.name] = e.target.value;
        save();
        if (e.target.getAttribute("aria-invalid")) validateField(e.target);
      }
    });
    // błąd pokazujemy po wyjściu z pola, nie w trakcie pisania
    form.addEventListener("focusout", (e) => { if (RULES[e.target.name] && e.target.value.trim()) validateField(e.target); });
    form.addEventListener("change", (e) => {
      if (e.target.name === "ship") { state.ship = e.target.value; save(); $("[data-totals]").innerHTML = totalsHTML(); }
      if (e.target.name === "pay") { state.pay = e.target.value; save(); }
    });
    $("[data-promo]").addEventListener("click", applyPromo);
    $("[data-promo-input]").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); applyPromo(); } });
    form.addEventListener("submit", submit);
  }

  function applyPromo() {
    const code = $("[data-promo-input]").value.trim().toUpperCase();
    const msg = $("[data-promo-msg]");
    if (!code) { state.promo = ""; sessionStorage.removeItem("nw_promo"); msg.textContent = ""; }
    else if (PROMOS[code]) {
      state.promo = code;
      sessionStorage.setItem("nw_promo", code);
      msg.textContent = `Kod ${code} aktywny: −${PROMOS[code] * 100}%.`;
      msg.className = "form-note is-ok";
    } else {
      msg.textContent = "Nie ma takiego kodu. Sprawdź pisownię.";
      msg.className = "form-note is-err";
    }
    $("[data-totals]").innerHTML = totalsHTML();
    const meter = $(".summary .ship-meter");
    if (meter) meter.outerHTML = shipMeter(calc().sub - calc().disc);
  }

  const RULES = {
    email: (v) => EMAIL_RE.test(v) || "Podaj poprawny e‑mail.",
    first: (v) => v.length > 1 || "Podaj imię.",
    last: (v) => v.length > 1 || "Podaj nazwisko.",
    street: (v) => v.length > 3 || "Podaj ulicę i numer.",
    zip: (v) => /^\d{2}-?\d{3}$/.test(v) || "Format: 00-000.",
    city: (v) => v.length > 1 || "Podaj miasto.",
    phone: (v) => v.replace(/\D/g, "").length >= 9 || "Podaj numer telefonu (9 cyfr)."
  };
  function validateField(input) {
    const rule = RULES[input.name];
    if (!rule) return true;
    const res = rule(input.value.trim());
    const err = $(`#e-${input.name}`);
    if (res === true) { input.removeAttribute("aria-invalid"); err.textContent = ""; return true; }
    input.setAttribute("aria-invalid", "true");
    input.setAttribute("aria-describedby", `e-${input.name}`);
    err.textContent = res;
    return false;
  }

  function submit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    let firstBad = null;
    Object.keys(RULES).forEach((n) => {
      const el = form.elements[n];
      if (!validateField(el) && !firstBad) firstBad = el;
    });
    const terms = form.elements.terms;
    $("#e-terms").textContent = terms.checked ? "" : "Zaznacz akceptację regulaminu.";
    if (!terms.checked && !firstBad) firstBad = terms;
    if (firstBad) { firstBad.focus(); return; }

    const t = calc();
    const order = {
      // same cyfry: w numerze dyktowanym przez telefon albo przepisywanym z maila nie pomyli się 0 z O
      no: "NW-" + String(Date.now()).slice(-8),
      at: new Date().toISOString(),
      items: Cart.read(),
      ship: state.ship, pay: state.pay, promo: state.promo || null,
      totals: t,
      customer: { ...state.form }
    };
    const orders = JSON.parse(localStorage.getItem("nw_orders") || "[]");
    orders.push(order);
    localStorage.setItem("nw_orders", JSON.stringify(orders));
    Cart.clear();
    sessionStorage.removeItem("nw_promo");
    sessionStorage.removeItem("nw_checkout");

    $$(".crumbs li").forEach((li, i) => (li.style.color = i === 4 ? "var(--cream)" : ""));
    root.innerHTML = `<div class="done">
      <p class="label">Zamówienie przyjęte // ${new Date().toLocaleDateString("pl-PL")}</p>
      <p class="done__code">${order.no}</p>
      <p class="lead">Dzięki, ${esc(order.customer.first || "")}. Potwierdzenie wyślemy na <strong style="color:var(--cream)">${esc(order.customer.email)}</strong>. Do zapłaty: ${price(t.total)}.</p>
      <p class="test-note" style="max-width:520px"><b>TEST</b><span>To zamówienie testowe: zostało zapisane tylko w tej przeglądarce, nic nie wysłaliśmy i nic nie pobraliśmy.</span></p>
      <div style="margin-top:32px;display:flex;gap:12px;flex-wrap:wrap">
        <a class="btn btn--primary" href="sklep.html">Wróć do sklepu <span class="arrow">→</span></a>
        <a class="btn btn--ghost" href="index.html">Strona główna</a>
      </div>
      <p class="label label--olive" style="margin-top:56px">Keep North.</p>
    </div>`;
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  document.addEventListener("cart:change", () => {
    if (!$("[data-form]")) { if (!$(".done__code") || Cart.count()) render(); return; }
    if (!Cart.count()) return render();
    $("[data-lines]").innerHTML = Cart.lines().map(lineItem).join("");
    $("[data-totals]").innerHTML = totalsHTML();
    const meter = $(".summary .ship-meter");
    if (meter) meter.outerHTML = shipMeter(calc().sub - calc().disc);
  });

  render();
})();
