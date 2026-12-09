# Mini Design Tools

Cztery małe narzędzia do designu w jednej stronie. Czysty HTML, CSS i JS, bez bundlera i bez zależności.
Wystarczy otworzyć `index.html` w przeglądarce.

| Narzędzie | Co robi |
|-----------|---------|
| **Gradient** | Liniowy, radialny i stożkowy gradient CSS, do 6 punktów koloru, presety, losowanie |
| **Cień** | `box-shadow` z wieloma warstwami, `inset`, presety (m.in. neumorfizm), regulowane tło i zaokrąglenie |
| **Kontrast** | Kontrast WCAG 2.x (AA/AAA, tekst normalny i duży, elementy UI), podgląd, automatyczna poprawka koloru tekstu |
| **Paleta** | 5 kolorów z harmonii (analogiczna, komplementarna, triadyczna, split, tetradyczna, mono), eksport jako zmienne CSS |

Wynik każdego narzędzia kopiuje się jednym kliknięciem. Adres `#gradient`, `#shadow`, `#contrast` i `#palette` otwiera wybraną zakładkę.

## Struktura

```
index.html        szkielet strony i zakładki
css/style.css     style (jasny i ciemny motyw według systemu)
js/util.js        wspólne: konwersje kolorów, kontrast WCAG, schowek, toast
js/gradient.js    generator gradientów
js/shadow.js      generator cieni
js/contrast.js    checker kontrastu
js/palette.js     generator palet
js/app.js         zakładki i nawigacja klawiaturą
tests/smoke.js    test w prawdziwej przeglądarce (Playwright)
```

## Testy

```sh
npm test                        # wymaga zainstalowanego pakietu `playwright` i Chromium
SHOTS=./shots npm test          # dodatkowo zapisuje zrzuty ekranu
```

Test przechodzi przez wszystkie narzędzia, sprawdza wygenerowany CSS, wartości kontrastu, układ na telefonie (brak poziomego przewijania) i brak błędów w konsoli.
