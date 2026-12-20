/* NORTHWAY — katalog produktów.
   Edytuj tutaj ceny, opisy i dostępność rozmiarów.
   image = grafika w assets/img/designs   (bez -sm / .webp)
   photo = zdjęcie koszulki w assets/img/mockups (opcjonalne) */
window.NW_PRODUCTS = [
  {
    id: "keep-north-tee",
    type: "tee",
    collection: "SY",
    code: "SY / 001",
    name: "Keep North.",
    fit: "Heavyweight Tee",
    price: 159,
    image: "keep-north",
    photo: "keep-north",
    meta: "66°33′N // True North",
    badge: "Bestseller",
    colors: ["black"],
    sizes: { S: 1, M: 1, L: 1, XL: 1, XXL: 1 },
    desc: "Pierwszy projekt serii System. Pionowa linia północy, dwie ścieżki, które ją przecinają, i jedno polecenie: Keep North."
  },
  {
    id: "way-of-victory-ridge-tee",
    type: "tee",
    collection: "NB",
    code: "NB / 004",
    name: "The Way of Victory.",
    fit: "Oversized Tee",
    price: 179,
    image: "way-of-victory-ridge",
    photo: "way-of-victory-ridge",
    meta: "Elevation 2400M // Sector 01",
    colors: ["black"],
    sizes: { S: 1, M: 1, L: 1, XL: 1, XXL: 1 },
    desc: "Przekrój grzbietu z mapy Northern Survey: warstwy śniegu, mchu i rudej skały pod hasłem The Way of Victory. Krój oversized z opuszczonym ramieniem."
  },
  {
    id: "aurora-tee",
    type: "tee",
    collection: "NB",
    code: "NB / 001",
    name: "Northern Lights",
    fit: "Oversized Tee",
    price: 189,
    image: "aurora",
    photo: "aurora",
    meta: "Northbound // Keep North",
    colors: ["black"],
    sizes: { S: 1, M: 1, L: 1, XL: 1, XXL: 1 },
    desc: "Zorza rozpisana na setki pionowych kresek w kolorach kremu, słońca, oliwki i terakoty. Duży nadruk na plecach, tusz z efektem vintage, lekko sprany."
  },
  {
    id: "archive-tee",
    type: "tee",
    collection: "AR",
    code: "AR / 001",
    name: "Expedition Record",
    fit: "Oversized Tee",
    price: 189,
    image: "archive",
    photo: "archive",
    meta: "Archive Record 1978 // Northern Expedition",
    badge: "Nowość",
    colors: ["black"],
    sizes: { S: 1, M: 1, L: 1, XL: 1, XXL: 1 },
    desc: "Pierwszy projekt serii Archive. Wygląda jak zdjęcie z wyprawy z 1978 roku: klatka z kliszy, grzbiet w śniegu, znaczniki kadru."
  },
  {
    id: "matterhorn-lines-tee",
    type: "tee",
    collection: "NB",
    code: "NB / 002",
    name: "Matterhorn Lines",
    fit: "Oversized Tee",
    price: 189,
    image: "matterhorn-lines",
    photo: "matterhorn-lines",
    meta: "Matterhorn // 4478M",
    badge: "Nowość",
    colors: ["black"],
    sizes: { S: 1, M: 1, L: 1, XL: 0, XXL: 1 },
    desc: "Północna ściana Matterhornu zbudowana z linii, od kremowego śniegu przy szczycie po rudą skałę u podstawy. Pierwsza góra serii Northbound."
  },
  {
    id: "field-recon-tee",
    type: "tee",
    collection: "FD",
    code: "FD / 001",
    name: "Field Reconnaissance",
    fit: "Heavyweight Tee",
    price: 179,
    image: "field-recon",
    photo: "field-recon",
    meta: "Field Division // Recon",
    colors: ["black"],
    sizes: { S: 1, M: 1, L: 1, XL: 1, XXL: 1 },
    desc: "Pierwszy projekt linii Field Division. Trzy szewrony w kolorach terakoty, oliwki i kremu, ustawione na osi z podziałką."
  },
  {
    id: "way-of-victory-tee",
    type: "tee",
    collection: "SY",
    code: "SY / 003",
    name: "Victory Line",
    fit: "Heavyweight Tee",
    price: 159,
    image: "way-of-victory",
    photo: "way-of-victory",
    meta: "000° N // Field Directive",
    colors: ["black"],
    sizes: { S: 1, M: 1, L: 1, XL: 1, XXL: 0 },
    desc: "Hasło ułożone jak rozkaz terenowy i przebite na wylot linią północy."
  },
  {
    id: "forward-ever-tee",
    type: "tee",
    collection: "SY",
    code: "SY / 002",
    name: "Forward Ever.",
    fit: "Heavyweight Tee",
    price: 159,
    image: "forward-ever",
    photo: "forward-ever",
    meta: "Backward Never // SY 02",
    colors: ["black"],
    sizes: { S: 1, M: 1, L: 1, XL: 1, XXL: 1 },
    desc: "Hasło Forward ever, backward never i dwie linie biegnące w tę samą stronę."
  },
  {
    id: "matterhorn-alpenglow-tee",
    type: "tee",
    collection: "NB",
    code: "NB / 003",
    name: "Alpenglow",
    fit: "Heavyweight Tee",
    price: 189,
    image: "matterhorn-alpenglow",
    photo: "matterhorn-alpenglow",
    meta: "Matterhorn // 4478M",
    colors: ["black"],
    sizes: { S: 0, M: 1, L: 1, XL: 1, XXL: 0 },
    desc: "Matterhorn o świcie, kiedy pierwsze światło zapala tylko jedną ścianę. Ostry, rysunkowy nadruk. Alpenglow to pomarańczowa poświata, która o świcie pada na same szczyty."
  },

  /* ---------- Plakaty ---------- */
  {
    id: "aurora-print",
    type: "poster",
    collection: "NB",
    code: "NB / 001",
    name: "Northern Lights — Field Print",
    fit: "Plakat, papier matowy 250 g",
    price: 79,
    image: "aurora",
    meta: "Northbound // Print",
    sizes: { A3: 1, A2: 1 },
    sizePrices: { A3: 79, A2: 119 },
    desc: "Grafika Northern Lights w wersji ściennej. Druk giclée na matowym papierze 250 g/m², wysyłany w tubie."
  },
  {
    id: "archive-print",
    type: "poster",
    collection: "AR",
    code: "AR / 001",
    name: "Expedition Record — Field Print",
    fit: "Plakat, papier matowy 250 g",
    price: 79,
    image: "archive",
    meta: "Archive // Print",
    badge: "Nowość",
    sizes: { A3: 1, A2: 1 },
    sizePrices: { A3: 79, A2: 119 },
    desc: "Klatka z kliszy serii Archive w formacie plakatu. Druk giclée na matowym papierze 250 g/m², wysyłany w tubie."
  },
  {
    id: "matterhorn-print",
    type: "poster",
    collection: "NB",
    code: "NB / 002",
    name: "Matterhorn — Field Print",
    fit: "Plakat, papier matowy 250 g",
    price: 79,
    image: "matterhorn-lines",
    meta: "4478M // Print",
    sizes: { A3: 1, A2: 1 },
    sizePrices: { A3: 79, A2: 119 },
    desc: "Matterhorn Lines w formacie plakatu. Druk giclée na matowym papierze 250 g/m², wysyłany w tubie."
  },
  {
    id: "keep-north-print",
    type: "poster",
    collection: "SY",
    code: "SY / 001",
    name: "Keep North. — Field Print",
    fit: "Plakat, papier matowy 250 g",
    price: 79,
    image: "keep-north",
    meta: "True North // Print",
    sizes: { A3: 1, A2: 1 },
    sizePrices: { A3: 79, A2: 119 },
    desc: "Grafika Keep North. w formacie plakatu. Druk giclée na matowym papierze 250 g/m², wysyłany w tubie."
  },
  {
    id: "field-recon-print",
    type: "poster",
    collection: "FD",
    code: "FD / 001",
    name: "Field Recon — Field Print",
    fit: "Plakat, papier matowy 250 g",
    price: 79,
    image: "field-recon",
    meta: "Field Division // Print",
    sizes: { A3: 1, A2: 0 },
    sizePrices: { A3: 79, A2: 119 },
    desc: "Szewrony Field Division w formacie plakatu. Druk giclée na matowym papierze 250 g/m², wysyłany w tubie."
  }
];

window.NW_COLORS = {
  black: { label: "Vintage Black", fabric: "#1b1b1a" }
};

window.NW_COLLECTIONS = {
  "NB": { name: "Northbound", code: "NB", note: "Góry i kierunek północny." },
  "SY": { name: "System", code: "SY", note: "Typografia i linia północy." },
  "FD": { name: "Field Division", code: "FD", note: "Field Reconnaissance." },
  "AR": { name: "Archive", code: "AR", note: "Expedition Record // 01" }
};
