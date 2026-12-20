/* NORTHWAY — panel admina (admin.html).
   Czyta katalog z repozytorium na GitHubie, pozwala go edytować w szkicu i publikuje
   wszystkie zmiany (products.js + nowe zdjęcia) jednym commitem przez GitHub API.
   Token zostaje wyłącznie w przeglądarce administratora. */
(function () {
  "use strict";

  const REPO = { owner: "Bvt0n", repo: "northway", branch: "main" };
  const API = "https://api.github.com";
  const PRODUCTS_PATH = "assets/js/products.js";
  const DIR = { design: "assets/img/designs/", photo: "assets/img/mockups/" };
  // warianty plików tworzone z wgranego obrazka — takie same jak istniejące na stronie
  const VARIANTS = {
    design: [["", 1400], ["-sm", 640]],
    photo: [["", 1200], ["-sm", 600], ["-xl", 1760]]
  };
  const TEE_SIZES = ["S", "M", "L", "XL", "XXL"];
  const POSTER_SIZES = ["A3", "A2"];
  const BADGES = ["", "Nowość", "Bestseller", "Ostatnie sztuki"];
  const FITS = { tee: ["Heavyweight Tee", "Oversized Tee"], poster: ["Plakat, papier matowy 250 g"] };
  const TOKEN_KEY = "nw_admin_token";
  const IS_LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = new Intl.NumberFormat("pl-PL", { style: "currency", currency: "PLN" });
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const slug = (s) => String(s).toLowerCase()
    .replace(/[ąàá]/g, "a").replace(/ć/g, "c").replace(/[ęé]/g, "e").replace(/ł/g, "l").replace(/ń/g, "n")
    .replace(/[óö]/g, "o").replace(/ś/g, "s").replace(/[źż]/g, "z")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

  const S = {
    token: null,
    demo: false,
    products: [], colors: {}, collections: {},
    base: null,            // stan z repozytorium — do liczenia zmian
    productsSha: null,     // sha pliku products.js przy wczytaniu (wykrywanie konfliktów)
    files: { design: new Set(), photo: new Set() },
    pending: new Map(),    // ścieżka w repo -> { blob, url }
    typeFilter: "", query: "",
    ed: null,              // stan otwartego edytora
    newColl: false
  };

  /* ---------- GitHub API ---------- */
  async function gh(path, opts = {}) {
    const headers = { Accept: "application/vnd.github+json", Authorization: `Bearer ${S.token}`, "X-GitHub-Api-Version": "2022-11-28" };
    if (opts.body) headers["Content-Type"] = "application/json";
    const res = await fetch(`${API}/repos/${REPO.owner}/${REPO.repo}${path}`, { ...opts, headers, cache: "no-store" });
    if (!res.ok) {
      let msg = "";
      try { msg = (await res.json()).message || ""; } catch (e) { /* brak treści */ }
      const err = new Error(explain(res.status, msg));
      err.status = res.status;
      throw err;
    }
    return res.status === 204 ? null : res.json();
  }
  function explain(status, msg) {
    if (status === 401) return "Token jest nieprawidłowy albo wygasł. Zrób nowy i zaloguj się ponownie.";
    if (status === 403 && /personal access token/i.test(msg)) return "Token nie ma uprawnienia Contents: Read and write dla repozytorium northway.";
    if (status === 403 && /rate limit/i.test(msg)) return "GitHub chwilowo ogranicza liczbę zapytań. Spróbuj za kilka minut.";
    if (status === 404) return "Token nie ma dostępu do repozytorium northway (Repository access → Only select repositories → northway).";
    if (status === 409 || status === 422) return `GitHub odrzucił zapis (${msg || status}). Odśwież panel i spróbuj ponownie.`;
    return `Błąd GitHuba ${status}${msg ? ": " + msg : ""}.`;
  }
  const b64ToText = (b64) => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, "")), (c) => c.charCodeAt(0)));
  const blobToB64 = (blob) => new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(",")[1]);
    r.onerror = reject;
    r.readAsDataURL(blob);
  });

  /* ---------- Katalog: wczytanie i zapis ---------- */
  function parseCatalog(text) {
    const w = {};
    // products.js to nasz własny plik z repozytorium — wykonujemy go na atrapie obiektu window
    new Function("window", text)(w); // eslint-disable-line no-new-func
    if (!Array.isArray(w.NW_PRODUCTS)) throw new Error("Nie udało się odczytać listy produktów z products.js.");
    S.products = w.NW_PRODUCTS;
    S.colors = w.NW_COLORS || { black: { label: "Vintage Black", fabric: "#1b1b1a" } };
    S.collections = w.NW_COLLECTIONS || {};
    S.base = clone({ products: S.products, collections: S.collections });
  }

  function serialize() {
    return [
      "/* NORTHWAY — katalog produktów.",
      "   Ten plik zapisuje panel admina (admin.html). Można go też edytować ręcznie, byle został poprawnym JS.",
      "   image  = grafika w assets/img/designs (bez -sm / .webp)",
      "   photo  = zdjęcie koszulki w assets/img/mockups (opcjonalne)",
      "   hidden = produkt ukryty w sklepie */",
      "window.NW_PRODUCTS = " + JSON.stringify(S.products, null, 2) + ";",
      "",
      "window.NW_COLORS = " + JSON.stringify(S.colors, null, 2) + ";",
      "",
      "window.NW_COLLECTIONS = " + JSON.stringify(S.collections, null, 2) + ";",
      ""
    ].join("\n");
  }

  async function loadFromGitHub() {
    const ref = await gh(`/git/ref/heads/${REPO.branch}`);
    const tree = await gh(`/git/trees/${ref.object.sha}?recursive=1`);
    const entry = tree.tree.find((t) => t.path === PRODUCTS_PATH);
    if (!entry) throw new Error(`W repozytorium nie ma pliku ${PRODUCTS_PATH}.`);
    const blob = await gh(`/git/blobs/${entry.sha}`);
    parseCatalog(b64ToText(blob.content));
    S.productsSha = entry.sha;
    S.files.design.clear(); S.files.photo.clear();
    tree.tree.forEach((t) => {
      for (const kind of ["design", "photo"]) {
        if (t.path.startsWith(DIR[kind]) && t.path.endsWith(".webp")) {
          const name = t.path.slice(DIR[kind].length, -5);
          if (!/-(sm|xl)$/.test(name) && !name.includes("/")) S.files[kind].add(name);
        }
      }
    });
  }

  async function loadDemo() {
    const res = await fetch(PRODUCTS_PATH, { cache: "no-store" });
    parseCatalog(await res.text());
    S.files.design.clear(); S.files.photo.clear();
    S.products.forEach((p) => { if (p.image) S.files.design.add(p.image); if (p.photo) S.files.photo.add(p.photo); });
  }

  /* ---------- Zmiany ---------- */
  function changes() {
    const out = [];
    const baseById = new Map(S.base.products.map((p) => [p.id, p]));
    const curIds = new Set(S.products.map((p) => p.id));
    S.products.forEach((p) => {
      const b = baseById.get(p.id);
      if (!b) out.push({ id: p.id, kind: "new", text: `Nowy: ${p.name}` });
      else if (JSON.stringify(b) !== JSON.stringify(p)) out.push({ id: p.id, kind: "edit", text: `Zmieniony: ${p.name}` });
    });
    S.base.products.forEach((b) => { if (!curIds.has(b.id)) out.push({ id: b.id, kind: "del", text: `Usunięty: ${b.name}` }); });
    const baseOrder = S.base.products.map((p) => p.id).filter((id) => curIds.has(id));
    const curOrder = S.products.map((p) => p.id).filter((id) => baseById.has(id));
    if (baseOrder.join() !== curOrder.join()) out.push({ kind: "order", text: "Zmieniona kolejność produktów" });
    if (JSON.stringify(S.base.collections) !== JSON.stringify(S.collections)) out.push({ kind: "coll", text: "Zmienione serie" });
    if (S.pending.size) out.push({ kind: "img", text: `Nowe pliki zdjęć: ${S.pending.size}` });
    return out;
  }

  function refreshStatus() {
    const ch = changes();
    const st = $("[data-status]");
    st.textContent = ch.length ? `Szkic: ${ch.length} ${ch.length === 1 ? "zmiana" : ch.length < 5 ? "zmiany" : "zmian"} — kliknij „Opublikuj”, żeby wysłać na stronę` : "Brak zmian — wszystko jest na stronie";
    st.classList.toggle("is-dirty", ch.length > 0);
    $("[data-publish]").disabled = !ch.length;
    $("[data-discard]").disabled = !ch.length;
    return ch;
  }

  /* ---------- Widok listy ---------- */
  // podgląd wgranych plików z pamięci przeglądarki — działa też tuż po publikacji, zanim GitHub je wystawi
  const previews = new Map();
  const fileUrl = (path) => previews.get(path) || path;
  const thumbFor = (p) => fileUrl(p.photo ? `${DIR.photo}${p.photo}-sm.webp` : `${DIR.design}${p.image}-sm.webp`);
  const collLabel = (k) => (S.collections[k] ? `${S.collections[k].code} · ${S.collections[k].name}` : k || "—");

  function renderList() {
    const ch = changes();
    const flag = new Map(ch.filter((c) => c.id).map((c) => [c.id, c.kind]));
    const q = S.query.trim().toLowerCase();
    const list = S.products
      .map((p, i) => ({ p, i }))
      .filter(({ p }) => (!S.typeFilter || p.type === S.typeFilter) && (!q || `${p.name} ${p.id} ${p.code}`.toLowerCase().includes(q)));
    $("[data-count]").textContent = `(${S.products.length})`;
    $("[data-list]").innerHTML = list.length ? list.map(({ p, i }) => {
      const sizes = Object.entries(p.sizes || {});
      const soldOut = sizes.length && !sizes.some(([, v]) => v);
      const f = flag.get(p.id);
      const price = p.sizePrices
        ? Object.entries(p.sizePrices).map(([k, v]) => `<div><small>${esc(k)}</small> ${fmt.format(v)}</div>`).join("")
        : fmt.format(p.price);
      return `<div class="adm-row${p.hidden ? " is-hidden" : ""}">
        <div class="adm-row__thumb"><img src="${esc(thumbFor(p))}" alt="" loading="lazy"></div>
        <div class="adm-row__name">
          <strong>${esc(p.name)}</strong>
          <span>${esc(p.code || "")} · ${esc((S.collections[p.collection] || {}).name || p.collection)} · ${esc(p.fit)}</span>
          <div class="adm-flags">
            ${f === "new" ? '<span class="adm-flag adm-flag--new">Nowy — w szkicu</span>' : ""}
            ${f === "edit" ? '<span class="adm-flag adm-flag--edit">Zmieniony — w szkicu</span>' : ""}
            ${p.hidden ? '<span class="adm-flag">Ukryty</span>' : ""}
            ${soldOut ? '<span class="adm-flag">Wyprzedany</span>' : ""}
            ${p.badge ? `<span class="adm-flag adm-flag--terra">${esc(p.badge)}</span>` : ""}
          </div>
        </div>
        <div class="adm-row__price">${price}</div>
        <div class="adm-sizes">${sizes.map(([k, v]) => `<span class="adm-size${v ? "" : " is-out"}">${esc(k)}</span>`).join("")}</div>
        <div class="adm-row__act">
          <button class="adm-icon" type="button" data-move="-1" data-i="${i}" aria-label="Wyżej" title="Wyżej" ${i === 0 ? "disabled" : ""}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m6 14 6-6 6 6"/></svg></button>
          <button class="adm-icon" type="button" data-move="1" data-i="${i}" aria-label="Niżej" title="Niżej" ${i === S.products.length - 1 ? "disabled" : ""}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m6 10 6 6 6-6"/></svg></button>
          <button class="adm-icon" type="button" data-dup="${i}" aria-label="Duplikuj" title="Duplikuj"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="8" y="8" width="12" height="12"/><path d="M16 8V4H4v12h4"/></svg></button>
          <button class="btn btn--ghost adm-btn" type="button" data-edit="${i}">Edytuj</button>
        </div>
      </div>`;
    }).join("") : `<p class="adm-empty">Brak produktów dla tego filtra.</p>`;
    renderColls();
    refreshStatus();
  }

  function renderColls() {
    const count = (k) => S.products.filter((p) => p.collection === k).length;
    const rows = Object.entries(S.collections).map(([k, c]) => `<tr data-coll="${esc(k)}">
      <td>${esc(k)}</td>
      <td><input class="input" data-cf="code" value="${esc(c.code)}" aria-label="Kod ${esc(k)}"></td>
      <td><input class="input" data-cf="name" value="${esc(c.name)}" aria-label="Nazwa ${esc(k)}"></td>
      <td><input class="input" data-cf="note" value="${esc(c.note || "")}" aria-label="Dopisek ${esc(k)}"></td>
      <td>${count(k)}</td>
      <td>${count(k) ? "" : `<button class="btn btn--ghost adm-btn adm-danger" type="button" data-del-coll="${esc(k)}">Usuń</button>`}</td>
    </tr>`).join("");
    const add = S.newColl ? `<tr data-coll-new>
      <td><input class="input" data-nc="key" placeholder="MT" aria-label="Skrót nowej serii"></td>
      <td><input class="input" data-nc="code" placeholder="MT" aria-label="Kod nowej serii"></td>
      <td><input class="input" data-nc="name" placeholder="Mountain" aria-label="Nazwa nowej serii"></td>
      <td><input class="input" data-nc="note" placeholder="opcjonalnie" aria-label="Dopisek nowej serii"></td>
      <td></td>
      <td style="white-space:nowrap"><button class="btn btn--primary adm-btn" type="button" data-nc-add>Dodaj</button> <button class="btn btn--ghost adm-btn" type="button" data-nc-cancel>×</button></td>
    </tr>` : "";
    $("[data-colls]").innerHTML = rows + add;
  }

  /* ---------- Obrazki ---------- */
  async function makeVariants(file, kind, base) {
    if (!/^image\//.test(file.type)) throw new Error("To nie jest plik graficzny.");
    const src = URL.createObjectURL(file);
    const img = new Image();
    img.src = src;
    try { await img.decode(); } catch (e) { throw new Error("Nie udało się otworzyć obrazka."); }
    if (img.naturalWidth < 600) throw new Error(`Obrazek ma tylko ${img.naturalWidth} px szerokości — potrzeba co najmniej 600 px, najlepiej 1800+.`);
    const out = [];
    for (const [suffix, maxW] of VARIANTS[kind]) {
      const w = Math.min(maxW, img.naturalWidth);
      const h = Math.round((img.naturalHeight * w) / img.naturalWidth);
      const c = document.createElement("canvas");
      c.width = w; c.height = h;
      const ctx = c.getContext("2d");
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, 0, 0, w, h);
      const blob = await new Promise((r) => c.toBlob(r, "image/webp", suffix === "-xl" ? 0.84 : 0.86));
      if (!blob || blob.type !== "image/webp") throw new Error("Ta przeglądarka nie zapisuje WebP — wgraj zdjęcie w Chrome, Edge albo Firefoksie.");
      out.push({ path: `${DIR[kind]}${base}${suffix}.webp`, blob, url: URL.createObjectURL(blob) });
    }
    URL.revokeObjectURL(src);
    return out;
  }

  /* ---------- Edytor ---------- */
  function openEditor(index, opts = {}) {
    const isNew = index < 0;
    const type = isNew ? opts.type : S.products[index].type;
    const p = isNew
      ? (opts.copy ? { ...clone(opts.copy), id: "", code: opts.copy.type === type ? "" : opts.copy.code, name: `${opts.copy.name} (kopia)`, badge: "" } : {
          type, collection: Object.keys(S.collections)[0] || "", name: "", fit: FITS[type][0],
          price: type === "tee" ? 159 : 79, meta: "", badge: "Nowość", desc: "",
          sizes: Object.fromEntries((type === "tee" ? TEE_SIZES : POSTER_SIZES).map((s) => [s, 1])),
          ...(type === "poster" ? { sizePrices: { A3: 79, A2: 119 } } : {})
        })
      : clone(S.products[index]);
    S.ed = { index, isNew, type, p, uploads: {}, idTouched: !isNew };

    $("[data-ed-kicker]").textContent = isNew ? (opts.copy ? "Kopia produktu" : "Nowy produkt") : `Edycja // ${p.id}`;
    $("[data-ed-title]").textContent = isNew ? (type === "tee" ? "Koszulka" : "Plakat") : p.name;
    $("[data-delete]").hidden = isNew;
    $("[data-ed-body]").innerHTML = editorBody(p, isNew, type);
    syncImagePreview("design"); syncImagePreview("photo");
    $("[data-editor]").hidden = false;
    $(".adm-scrim").hidden = false;
    document.documentElement.style.overflow = "hidden";
    setTimeout(() => $("#e-name").focus(), 30);
  }
  function closeEditor() {
    if (S.ed) Object.values(S.ed.uploads).forEach((up) => up.files.forEach((f) => { if (!previews.has(f.path)) URL.revokeObjectURL(f.url); }));
    S.ed = null;
    $("[data-editor]").hidden = true;
    $(".adm-scrim").hidden = true;
    document.documentElement.style.overflow = "";
  }

  // kolejny wolny numer w serii: NB / 004 → NB / 005 (liczą się koszulki; plakat dzieli kod z koszulką)
  function nextCode(coll, exceptId) {
    const c = S.collections[coll];
    if (!c) return "";
    const prefix = (c.code || coll).split("/")[0].trim();
    const nums = S.products.filter((p) => p.collection === coll && p.id !== exceptId)
      .map((p) => parseInt(String(p.code || "").split("/").pop(), 10)).filter((n) => n > 0);
    return `${prefix} / ${String((nums.length ? Math.max(...nums) : 0) + 1).padStart(3, "0")}`;
  }

  function options(list, cur, labelOf = (x) => x) {
    return list.map((v) => `<option value="${esc(v)}"${v === cur ? " selected" : ""}>${esc(labelOf(v))}</option>`).join("");
  }

  function editorBody(p, isNew, type) {
    const sizes = Object.keys(p.sizes || {}).length ? Object.keys(p.sizes) : (type === "tee" ? TEE_SIZES : POSTER_SIZES);
    const designs = [...S.files.design].sort();
    const photos = [...S.files.photo].sort();
    return `
      <div class="adm-group">
        <div class="field"><label for="e-name">Nazwa *</label><input class="input" id="e-name" name="name" value="${esc(p.name)}" required maxlength="80"><span class="adm-err" data-err="name"></span></div>
        <div class="field"><label for="e-id">Adres produktu (id) *</label>
          <input class="input" id="e-id" name="id" value="${esc(p.id || "")}" ${isNew ? "" : "readonly"} pattern="[a-z0-9-]+" spellcheck="false">
          <span class="adm-hint">${isNew ? "Tworzy się z nazwy. Tylko małe litery, cyfry i myślniki — trafi do linku produkt.html?id=…" : "Nie da się zmienić — zepsułoby to istniejące linki do produktu."}</span>
          <span class="adm-err" data-err="id"></span></div>
      </div>

      <div class="adm-group">
        <span class="label">Seria i opis</span>
        <div class="fields">
          <div class="field"><label for="e-coll">Seria *</label><select class="input" id="e-coll" name="collection">${options(Object.keys(S.collections), p.collection, collLabel)}</select></div>
          <div class="field"><label for="e-code">Kod projektu</label><input class="input" id="e-code" name="code" value="${esc(p.code || "")}" placeholder="${esc(nextCode(p.collection))}" maxlength="16" spellcheck="false"><span class="adm-hint">Jak na nadruku, np. NB / 004. Puste = kolejny numer w serii.</span></div>
          <div class="field"><label for="e-fit">Krój / format</label><input class="input" id="e-fit" name="fit" value="${esc(p.fit)}" list="fits-${type}"><datalist id="fits-${type}">${FITS[type].map((f) => `<option value="${esc(f)}">`).join("")}</datalist></div>
          <div class="field full"><label for="e-meta">Linijka techniczna</label><input class="input" id="e-meta" name="meta" value="${esc(p.meta)}" placeholder="np. Matterhorn // 4478M"><span class="adm-hint">Mały napis nad nazwą na karcie produktu.</span></div>
          <div class="field full"><label for="e-desc">Opis</label><textarea class="textarea" id="e-desc" name="desc" maxlength="600">${esc(p.desc)}</textarea></div>
        </div>
      </div>

      <div class="adm-group">
        <span class="label">Cena</span>
        <div class="fields">${type === "tee"
          ? `<div class="field"><label for="e-price">Cena (zł) *</label><input class="input" id="e-price" name="price" type="number" min="1" step="1" inputmode="numeric" value="${esc(p.price)}"><span class="adm-err" data-err="price"></span></div>`
          : POSTER_SIZES.map((s) => `<div class="field"><label for="e-pr-${s}">Cena ${s} (zł) *</label><input class="input" id="e-pr-${s}" name="pr-${s}" type="number" min="1" step="1" inputmode="numeric" value="${esc((p.sizePrices || {})[s] || "")}"><span class="adm-err" data-err="pr-${s}"></span></div>`).join("")}
          <div class="field"><label for="e-badge">Plakietka</label><select class="input" id="e-badge" name="badge">${options(BADGES.includes(p.badge || "") ? BADGES : [...BADGES, p.badge], p.badge || "", (b) => b || "— brak —")}</select></div>
        </div>
      </div>

      <div class="adm-group">
        <span class="label">${type === "tee" ? "Dostępne rozmiary" : "Dostępne formaty"}</span>
        <div class="adm-sizepick">${sizes.map((s) => `<label><input type="checkbox" name="size" value="${esc(s)}" ${(p.sizes || {})[s] ? "checked" : ""}> ${esc(s)}</label>`).join("")}</div>
        <span class="adm-hint">Odznaczony = wyprzedany. Gdy odznaczysz wszystkie, sklep pokaże „Wyprzedane”.</span>
      </div>

      <div class="adm-group">
        <span class="label">Grafika nadruku *</span>
        ${imageControl("design", designs, p.image, false)}
        <span class="adm-err" data-err="image"></span>
      </div>

      ${type === "tee" ? `<div class="adm-group">
        <span class="label">Zdjęcie koszulki</span>
        ${imageControl("photo", photos, p.photo || "", true)}
        <span class="adm-hint">Bez zdjęcia sklep pokaże samą grafikę.</span>
      </div>` : ""}

      <label class="adm-check"><input type="checkbox" name="hidden" ${p.hidden ? "checked" : ""}> Ukryj w sklepie (produkt zostaje w panelu)</label>`;
  }

  function imageControl(kind, existing, cur, allowNone) {
    const opts = (allowNone ? [""] : []).concat(existing);
    if (cur && !opts.includes(cur)) opts.push(cur);
    return `<div class="adm-img">
      <div class="adm-img__prev" data-prev="${kind}"></div>
      <div class="adm-img__ctl">
        <select class="input" name="${kind}" data-img-select="${kind}">${options(opts, cur, (v) => v || "— brak zdjęcia —")}</select>
        <label class="adm-file"><input type="file" accept="image/*" data-img-file="${kind}"><span>Wgraj nowy plik (JPG, PNG, WebP)…</span></label>
        <span class="adm-hint" data-img-note="${kind}">${kind === "photo" ? "Najlepiej pionowe 4:5, min. 1800 px szerokości." : "Najlepiej pionowa grafika na czarnym tle, min. 1400 px szerokości."}</span>
      </div>
    </div>`;
  }

  function syncImagePreview(kind) {
    const box = $(`[data-prev="${kind}"]`);
    if (!box) return;
    const sel = $(`[data-img-select="${kind}"]`);
    const up = S.ed.uploads[kind];
    let src = "";
    if (up && sel.value === up.base) src = up.files[1].url; // wersja -sm
    else if (sel.value) src = fileUrl(`${DIR[kind]}${sel.value}-sm.webp`);
    box.innerHTML = src ? `<img src="${esc(src)}" alt="">` : "brak";
  }

  async function onImageFile(input) {
    const kind = input.dataset.imgFile;
    const file = input.files[0];
    if (!file) return;
    const form = $("[data-form]");
    const note = $(`[data-img-note="${kind}"]`);
    const idVal = slug(form.elements.id.value || form.elements.name.value);
    if (!idVal) { note.textContent = "Najpierw wpisz nazwę produktu."; note.style.color = "var(--terra)"; input.value = ""; return; }
    note.textContent = "Przetwarzam obrazek…"; note.style.color = "";
    try {
      const files = await makeVariants(file, kind, idVal);
      const prev = S.ed.uploads[kind];
      if (prev) prev.files.forEach((f) => URL.revokeObjectURL(f.url));
      S.ed.uploads[kind] = { base: idVal, files };
      const sel = $(`[data-img-select="${kind}"]`);
      if (![...sel.options].some((o) => o.value === idVal)) sel.insertAdjacentHTML("beforeend", `<option value="${esc(idVal)}">${esc(idVal)} (nowy)</option>`);
      sel.value = idVal;
      const kb = Math.round(files.reduce((s, f) => s + f.blob.size, 0) / 1024);
      note.textContent = `Gotowe: ${files.length} wersje WebP (${kb} KB łącznie). Wyślą się przy publikacji.`;
      syncImagePreview(kind);
    } catch (e) {
      note.textContent = e.message;
      note.style.color = "var(--terra)";
    }
    input.value = "";
  }

  function saveEditor(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const ed = S.ed;
    const v = (n) => (form.elements[n] ? form.elements[n].value.trim() : "");
    const errs = {};
    const name = v("name");
    const id = ed.isNew ? slug(v("id") || name) : ed.p.id;
    if (!name) errs.name = "Podaj nazwę.";
    if (!id) errs.id = "Podaj adres produktu.";
    else if (ed.isNew && S.products.some((p) => p.id === id)) errs.id = "Produkt z takim adresem już istnieje — zmień go.";
    const collection = v("collection");
    const image = v("design");
    if (!image) errs.image = "Wybierz albo wgraj grafikę.";
    let price, sizePrices;
    if (ed.type === "tee") {
      price = Math.round(Number(v("price")));
      if (!(price > 0)) errs.price = "Podaj cenę większą od zera.";
    } else {
      sizePrices = {};
      POSTER_SIZES.forEach((s) => {
        const n = Math.round(Number(v(`pr-${s}`)));
        if (!(n > 0)) errs[`pr-${s}`] = "Podaj cenę.";
        sizePrices[s] = n;
      });
      price = Math.min(...Object.values(sizePrices));
    }
    $$("[data-err]", form).forEach((el) => (el.textContent = errs[el.dataset.err] || ""));
    if (Object.keys(errs).length) {
      const first = form.elements[Object.keys(errs)[0]] || form.elements.name;
      if (first && first.focus) first.focus();
      return;
    }

    const checked = new Set($$('input[name="size"]:checked', form).map((i) => i.value));
    const sizes = Object.fromEntries($$('input[name="size"]', form).map((i) => [i.value, checked.has(i.value) ? 1 : 0]));
    const photo = ed.type === "tee" ? v("photo") : "";
    const badge = v("badge");

    // kolejność pól jak w pliku; nieznane pola zostają
    const known = ["id", "type", "collection", "code", "name", "fit", "price", "image", "photo", "meta", "badge", "colors", "sizes", "sizePrices", "desc", "hidden"];
    const o = {
      id, type: ed.type, collection, code: v("code").toUpperCase().replace(/\s*\/\s*/g, " / ") || nextCode(collection, ed.p.id),
      name, fit: v("fit"), price, image
    };
    if (photo) o.photo = photo;
    o.meta = v("meta");
    if (badge) o.badge = badge;
    if (ed.type === "tee") o.colors = ed.p.colors && ed.p.colors.length ? ed.p.colors : ["black"];
    o.sizes = sizes;
    if (sizePrices) o.sizePrices = sizePrices;
    o.desc = v("desc");
    if (form.elements.hidden.checked) o.hidden = true;
    Object.keys(ed.p).forEach((k) => { if (!known.includes(k)) o[k] = ed.p[k]; });

    // wgrane obrazki trafiają do kolejki publikacji tylko jeśli są użyte
    for (const kind of ["design", "photo"]) {
      const up = ed.uploads[kind];
      const used = kind === "design" ? image : photo;
      if (up && up.base === used) {
        up.files.forEach((f) => {
          const old = previews.get(f.path);
          if (old) URL.revokeObjectURL(old);
          S.pending.set(f.path, { blob: f.blob, url: f.url });
          previews.set(f.path, f.url);
        });
        S.files[kind].add(up.base);
        delete ed.uploads[kind];
      }
    }

    if (ed.isNew) S.products.unshift(o);
    else S.products[ed.index] = o;
    const wasNew = ed.isNew;
    closeEditor();
    renderList();
    toast(wasNew ? `Dodano „${name}” do szkicu. Opublikuj, żeby pokazać na stronie.` : `Zapisano „${name}” w szkicu.`);
  }

  function deleteProduct() {
    const p = S.products[S.ed.index];
    if (!confirm(`Usunąć „${p.name}”? Zniknie ze sklepu po publikacji. Jeśli chcesz go tylko schować, zaznacz „Ukryj w sklepie”.`)) return;
    S.products.splice(S.ed.index, 1);
    closeEditor();
    renderList();
    toast(`Usunięto „${p.name}” ze szkicu.`);
  }

  /* ---------- Publikacja ---------- */
  function openPublish() {
    const ch = changes();
    if (!ch.length) return;
    $("[data-changes]").innerHTML = ch.map((c) => `<li>${esc(c.text)}</li>`).join("");
    const names = ch.filter((c) => c.id).map((c) => c.text.replace(/^[^:]+: /, ""));
    $("[data-pub-msg]").value = names.length === 1 && ch.length === 1 ? `Panel: ${ch[0].text}` : `Panel: aktualizacja katalogu (${ch.length} ${ch.length < 5 ? "zmiany" : "zmian"})`;
    $("[data-pub-note]").textContent = "";
    $("[data-pub-note]").className = "form-note";
    $("[data-pub-preview]").hidden = true;
    $("[data-pub-go]").disabled = false;
    $("[data-pub-dialog]").showModal();
  }

  async function publish() {
    const note = $("[data-pub-note]");
    const go = $("[data-pub-go]");
    const message = $("[data-pub-msg]").value.trim() || "Panel: aktualizacja katalogu";
    go.disabled = true;
    note.className = "form-note";
    const step = (t) => (note.textContent = t);

    if (S.demo) {
      const pre = $("[data-pub-preview]");
      pre.textContent = `Tryb demo — nic nie zostało wysłane.\n\nPliki, które poszłyby na GitHuba:\n${[PRODUCTS_PATH, ...S.pending.keys()].join("\n")}\n\n--- ${PRODUCTS_PATH} ---\n${serialize()}`;
      pre.hidden = false;
      window.NW_ADMIN_LAST = { message, products: serialize(), files: [...S.pending.keys()] };
      markPublished();
      step("Demo: zmiany „opublikowane” tylko w tym oknie.");
      note.className = "form-note is-ok";
      return;
    }

    try {
      step("Sprawdzam aktualną wersję strony…");
      const ref = await gh(`/git/ref/heads/${REPO.branch}`);
      const baseSha = ref.object.sha;
      const commit = await gh(`/git/commits/${baseSha}`);
      const tree = await gh(`/git/trees/${commit.tree.sha}?recursive=1`);
      const cur = tree.tree.find((t) => t.path === PRODUCTS_PATH);
      if (cur && cur.sha !== S.productsSha &&
        !confirm("Katalog na GitHubie zmienił się od czasu otwarcia panelu (ktoś edytował go w międzyczasie). Opublikować mimo to i nadpisać tamte zmiany?\n\nAnuluj = przerwij, odśwież panel i wprowadź zmiany jeszcze raz.")) {
        step("Przerwano. Odśwież panel, żeby wczytać najnowszą wersję.");
        go.disabled = false;
        return;
      }

      const entries = [{ path: PRODUCTS_PATH, content: serialize() }];
      // przeglądarki trzymają products.js w pamięci — nowy numer wersji w HTML wymusza świeżą kopię
      const ver = Date.now().toString(36);
      step("Przygotowuję strony…");
      for (const t of tree.tree.filter((x) => x.type === "blob" && /^[^/]+\.html$/.test(x.path))) {
        const b = await gh(`/git/blobs/${t.sha}`);
        const html = b64ToText(b.content);
        const next = html.replace(/(assets\/js\/products\.js)\?v=[\w-]+/g, `$1?v=${ver}`);
        if (next !== html) entries.push({ path: t.path, content: next });
      }
      for (const [path, f] of S.pending) entries.push({ path, blob: f.blob });

      const items = [];
      let n = 0;
      for (const e of entries) {
        step(`Wysyłam pliki… ${++n}/${entries.length}`);
        const body = e.blob ? { content: await blobToB64(e.blob), encoding: "base64" } : { content: e.content, encoding: "utf-8" };
        const b = await gh("/git/blobs", { method: "POST", body: JSON.stringify(body) });
        items.push({ path: e.path, mode: "100644", type: "blob", sha: b.sha });
      }
      step("Zapisuję commit…");
      const newTree = await gh("/git/trees", { method: "POST", body: JSON.stringify({ base_tree: commit.tree.sha, tree: items }) });
      const newCommit = await gh("/git/commits", { method: "POST", body: JSON.stringify({ message, tree: newTree.sha, parents: [baseSha] }) });
      await gh(`/git/refs/heads/${REPO.branch}`, { method: "PATCH", body: JSON.stringify({ sha: newCommit.sha }) });

      S.productsSha = items[0].sha;
      markPublished();
      note.className = "form-note is-ok";
      note.innerHTML = `Opublikowane. Strona zaktualizuje się za ok. minutę. <a href="https://github.com/${REPO.owner}/${REPO.repo}/commit/${newCommit.sha}" target="_blank" rel="noopener">Zobacz commit ↗</a>`;
    } catch (err) {
      note.className = "form-note is-err";
      note.textContent = err.message;
      go.disabled = false;
      if (err.status === 401) setTimeout(logout, 2500);
    }
  }

  function markPublished() {
    S.base = clone({ products: S.products, collections: S.collections });
    S.pending.clear(); // adresy podglądu zostają ważne do odświeżenia strony
    renderList();
  }

  function discard() {
    if (!confirm("Odrzucić wszystkie niezapisane zmiany i wrócić do wersji ze strony?")) return;
    S.products = clone(S.base.products);
    S.collections = clone(S.base.collections);
    S.pending.forEach((f, path) => { URL.revokeObjectURL(f.url); previews.delete(path); });
    S.pending.clear();
    renderList();
    toast("Zmiany odrzucone.");
  }

  /* ---------- Logowanie ---------- */
  async function start(token, remember) {
    const msg = $("[data-login-msg]");
    msg.className = "form-note";
    msg.textContent = "Łączę z GitHubem…";
    S.token = token;
    try {
      const repo = await gh("");
      if (repo.permissions && !repo.permissions.push) throw new Error("To konto nie ma prawa zapisu w repozytorium northway.");
      await loadFromGitHub();
      (remember ? localStorage : sessionStorage).setItem(TOKEN_KEY, token);
      showApp();
    } catch (e) {
      S.token = null;
      localStorage.removeItem(TOKEN_KEY); sessionStorage.removeItem(TOKEN_KEY);
      msg.className = "form-note is-err";
      msg.textContent = e.message === "Failed to fetch" ? "Brak połączenia z GitHubem. Sprawdź internet." : e.message;
    }
  }
  async function startDemo() {
    S.demo = true;
    await loadDemo();
    $("[data-mode]").hidden = false;
    showApp();
  }
  function showApp() {
    $('[data-view="login"]').hidden = true;
    $('[data-view="app"]').hidden = false;
    $("#tok").value = "";
    renderList();
  }
  function logout() {
    if (changes().length && !confirm("Masz nieopublikowane zmiany. Wylogować i je stracić?")) return;
    localStorage.removeItem(TOKEN_KEY); sessionStorage.removeItem(TOKEN_KEY);
    S.token = null;
    location.reload();
  }

  /* ---------- Drobne ---------- */
  let toastT;
  function toast(text) {
    const t = $(".toast");
    t.textContent = text;
    t.classList.add("is-on");
    clearTimeout(toastT);
    toastT = setTimeout(() => t.classList.remove("is-on"), 3600);
  }

  /* ---------- Zdarzenia ---------- */
  function bind() {
    $("[data-login]").addEventListener("submit", (e) => {
      e.preventDefault();
      const t = $("#tok").value.trim();
      if (!t) { $("[data-login-msg]").textContent = "Wklej token."; return; }
      start(t, $("[data-remember]").checked);
    });
    if (IS_LOCAL) { $("[data-demo]").hidden = false; $("[data-demo]").addEventListener("click", startDemo); }

    $("[data-logout]").addEventListener("click", logout);
    $("[data-discard]").addEventListener("click", discard);
    $("[data-publish]").addEventListener("click", openPublish);
    $("[data-pub-go]").addEventListener("click", publish);

    $("[data-type-filter]").addEventListener("click", (e) => {
      const c = e.target.closest(".chip");
      if (!c) return;
      S.typeFilter = c.dataset.value;
      $$(".chip", e.currentTarget).forEach((x) => x.setAttribute("aria-pressed", String(x === c)));
      renderList();
    });
    $("[data-search]").addEventListener("input", (e) => { S.query = e.target.value; renderList(); });

    document.addEventListener("click", (e) => {
      const t = e.target;
      const nw = t.closest("[data-new]");
      if (nw) return openEditor(-1, { type: nw.dataset.new });
      const ed = t.closest("[data-edit]");
      if (ed) return openEditor(Number(ed.dataset.edit));
      const dup = t.closest("[data-dup]");
      if (dup) { const src = S.products[Number(dup.dataset.dup)]; return openEditor(-1, { type: src.type, copy: src }); }
      const mv = t.closest("[data-move]");
      if (mv) {
        const i = Number(mv.dataset.i), j = i + Number(mv.dataset.move);
        if (j < 0 || j >= S.products.length) return;
        [S.products[i], S.products[j]] = [S.products[j], S.products[i]];
        return renderList();
      }
      if (t.closest("[data-close-editor]")) return closeEditor();
      if (t.closest("[data-delete]")) return deleteProduct();
      if (t.closest("[data-new-coll]")) { S.newColl = true; renderColls(); $('[data-nc="key"]').focus(); return; }
      if (t.closest("[data-nc-cancel]")) { S.newColl = false; return renderColls(); }
      if (t.closest("[data-nc-add]")) return addCollection();
      const dc = t.closest("[data-del-coll]");
      if (dc && confirm(`Usunąć serię ${dc.dataset.delColl}?`)) { delete S.collections[dc.dataset.delColl]; renderList(); }
    });

    // edycja serii w tabeli
    $("[data-colls]").addEventListener("change", (e) => {
      const row = e.target.closest("[data-coll]");
      const f = e.target.dataset.cf;
      if (!row || !f) return;
      const k = row.dataset.coll;
      S.collections[k] = { ...S.collections[k], [f]: e.target.value.trim() };
      renderList();
    });

    const form = $("[data-form]");
    form.addEventListener("submit", saveEditor);
    form.addEventListener("input", (e) => {
      if (e.target.name === "name" && S.ed && S.ed.isNew && !S.ed.idTouched) {
        form.elements.id.value = slug(e.target.value) + (e.target.value ? (S.ed.type === "tee" ? "-tee" : "-print") : "");
      }
      if (e.target.name === "id") S.ed.idTouched = true;
    });
    form.addEventListener("change", (e) => {
      if (e.target.dataset.imgFile) onImageFile(e.target);
      if (e.target.dataset.imgSelect) syncImagePreview(e.target.dataset.imgSelect);
      if (e.target.name === "collection" && S.ed) form.elements.code.placeholder = nextCode(e.target.value, S.ed.p.id);
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && S.ed && !$("[data-pub-dialog]").open) closeEditor();
    });
    window.addEventListener("beforeunload", (e) => {
      if (S.base && changes().length) { e.preventDefault(); e.returnValue = ""; }
    });
  }

  function addCollection() {
    const val = (n) => $(`[data-nc="${n}"]`).value.trim();
    const key = val("key").toUpperCase().replace(/\s+/g, "");
    if (!/^[A-Z]{1,4}(\/\d{1,4})?$/.test(key)) { alert("Skrót serii to 1–4 litery, np. MT."); return; }
    if (S.collections[key]) { alert("Taka seria już istnieje."); return; }
    S.collections[key] = { name: val("name") || key, code: val("code") || key.replace("/", " / "), note: val("note") };
    S.newColl = false;
    renderList();
    toast(`Dodano serię ${key}. Wybierzesz ją w edytorze produktu.`);
  }

  bind();
  const saved = localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY);
  if (saved) start(saved, !!localStorage.getItem(TOKEN_KEY));
})();
