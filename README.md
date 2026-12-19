# NORTHWAY® — strona marki

Statyczna strona sklepu (HTML / CSS / JS, bez frameworków i bez builda) — działa na GitHub Pages.

## Struktura

```
index.html        strona główna
sklep.html        lista produktów + filtry (?typ=tee|poster, ?kolekcja=NB/001…)
produkt.html      karta produktu (?id=…)
koszyk.html       koszyk i kasa (tryb testowy)
o-marce.html      manifest
kontakt.html      kontakt, FAQ, tabela rozmiarów
404.html          strona błędu
DESIGN.md         system wizualny (kolory, typografia, komponenty)
assets/
  css/style.css
  js/products.js  ← katalog: ceny, opisy, rozmiary, dostępność
  js/app.js       layout, koszyk (localStorage), mockupy koszulek
  js/shop.js      filtry sklepu
  js/product.js   karta produktu
  js/checkout.js  kasa
  img/designs/    grafiki produktów (WebP 1400 px + -sm 640 px)
  img/brand/      zorza do hero, obrazek OG
```

## Jak dodać produkt

1. Wrzuć grafikę jako `assets/img/designs/<nazwa>.webp` i `<nazwa>-sm.webp`.
2. Dopisz obiekt w `assets/js/products.js` (`image: "<nazwa>"`).

## Uruchomienie lokalnie

```
python -m http.server 8080
```

## Uwaga

Kasa działa w trybie testowym: zamówienia, newsletter i wiadomości zapisują się tylko w
`localStorage` przeglądarki. Do prawdziwej sprzedaży trzeba podpiąć płatności (np. Stripe /
Przelewy24) albo przenieść katalog na Shopify / WooCommerce.
