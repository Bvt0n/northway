# NORTHWAY® — DESIGN.md

Kierunek wzięty wprost z grafik na koszulkach (kolekcja NORTHBOUND / NB / 001–002,
FIELD DIVISION / FD / 001). Strona ma wyglądać jak kolejny plakat z tej serii,
nie jak szablon sklepu. Bez referencji z UXKIN — źródłem są wyłącznie pliki marki.

## Kolor

| Token | Wartość | Rola |
|---|---|---|
| `--ink` | `#000000` | tło strony (jak tło każdej grafiki) |
| `--ink-2` | `#0E0E0D` | podniesione powierzchnie: karty, szuflada koszyka |
| `--ink-3` | `#1A1A18` | pola formularzy, hover kart |
| `--line` | `#2A2A27` | cienkie linie, ramki, podziałki |
| `--cream` | `#F7EFDC` | tekst główny, logo, przyciski główne (krem z nadruków) |
| `--cream-dim` | `#B9B3A4` | tekst drugorzędny (kontrast 9:1 na czerni) |
| `--olive` | `#81895A` | etykiety techniczne, stany „dostępne”, linie topograficzne |
| `--terra` | `#D36536` | jeden akcent: cena promocyjna, licznik koszyka, błędy, focus |
| `--sun` | `#FBF08F` | tylko w grafice (zorza) — nie w UI |

Zasada: UI jest czarno‑kremowe. Oliwka i terakota pojawiają się tak, jak na
nadrukach — cienką linią, małą etykietą, jedną kropką. Nigdy jako duże plamy tła.
Brak gradientów w UI; kolor „gradientowy” niosą wyłącznie grafiki.

## Typografia

Jedna rodzina: **Archivo** (variable, osie `wdth` 62–125, `wght` 100–900).

| Styl | Ustawienia | Użycie |
|---|---|---|
| Display | wdth 125, wght 800, tracking −0.02em, lh 0.88, uppercase | hasła („KEEP NORTH.”) |
| H2 | wdth 125, wght 800, 40–64px, uppercase | nagłówki sekcji |
| H3 | wdth 112, wght 700, 20–24px, uppercase | nazwy produktów |
| Label | wdth 100, wght 500, 12–13px, tracking 0.08em, uppercase, cyfry tabelaryczne | „NORTHBOUND / NB / 001”, „66°33′N” |
| Body | wdth 100, wght 400, 16–17px, lh 1.6 | opisy, max 64ch |

Separator w etykietach: ` / ` i ` // ` — dokładnie jak na grafikach.

## Siatka i odstępy

- Skala 4px: 4, 8, 12, 16, 24, 32, 48, 64, 96, 128.
- Kontener: max 1440px, marginesy boczne `clamp(16px, 4vw, 56px)`.
- 12 kolumn; sekcje oddzielone 96–128px na desktopie, 64px na mobile.
- Treść często wyrównana do lewej, pionowa „linia północy” jako oś kompozycji.

## Kształt i głębia

- Radius: **0** wszędzie (plakat, nadruk, metka). Wyjątek: kropki statusu.
- Cienie: brak. Głębię robi kontrast `--ink` / `--ink-2` i linia 1px `--line`.

## Motywy graficzne (z koszulek)

- **Podziałka** (scale bar) |‒‒|‒‒|‒‒| — pod nagłówkami, w stopce, jako separator.
- **Celownik** (crosshair) — ikona „szczegóły / zoom”.
- **Linia północy** ze strzałką ↑ i wijącymi się liniami oliwka/terakota.
- **Monogram NTW** ze strzałką — favicon, logo w nawigacji na mobile.
- Kody: NB/001, FD/001, współrzędne, wysokości (4478M) — jako metadane produktów.

## Komponenty

- **Przycisk główny**: tło `--cream`, tekst `--ink`, uppercase label, 52px wys.;
  hover: tło `--ink`, ramka i tekst `--cream`. Focus: obrys 2px `--terra`, offset 3px.
- **Przycisk drugi**: przezroczysty, ramka 1px `--cream`; hover: wypełnienie kremem.
- **Cichy**: tylko tekst z podkreśleniem 1px, strzałka →.
- **Wybór rozmiaru**: kwadraty 48×48, ramka `--line`; wybrany: krem; niedostępny: przekreślony.
- **Karta produktu**: mockup na `--ink-2`, pod spodem kod (label oliwkowy), nazwa (H3), cena.
  Hover: mockup zamienia się na płaską grafikę.
- **Nawigacja**: wordmark NORTHWAY® na środku (jak na grafikach), linki po bokach.
- **Stopka**: podziałka, kody kolekcji, „KEEP NORTH.”.

## Obrazy

- Grafiki produktów = oryginalne pliki marki, WebP 1200 / 600 px.
- Mockupy koszulek rysowane w SVG; nadruk nakładany `mix-blend-mode: screen`,
  żeby czarne tło grafiki zlewało się z materiałem.
- Wariant „Washed Black” = materiał `#2B2A27` (jak `make_washed.py`).
