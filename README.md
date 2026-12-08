# Wie heeft Pablo ontvoerd? - promopuzzel GO! Atheneum Heist

Een logische puzzel voor op de gsm. Leerlingen scannen de QR-code op de folder, lossen de puzzel op
en worden daarna naar het inschrijfformulier gestuurd om kans te maken op een prijs op de infoavond (26 januari).

Het is een statische site (HTML, CSS, JavaScript), zonder server, database of cookies.
De voortgang wordt alleen bewaard in de browser van de speler (localStorage).

## Bestanden

| Pad | Wat |
|---|---|
| `index.html`, `css/style.css`, `js/app.js` | de gsm-app (schoolkleuren #0077B8 en #7AC142) |
| `js/config.js` | **link naar het formulier** (`FORM_URL`) en welke puzzel geladen wordt |
| `puzzle/pablo.json` | de puzzel |
| `js/solver.js`, `js/clues.js` | kopie uit het orcdoku-project: de oplosser en de tekst van de aanwijzingen |
| `assets/` | logo, vloeren, voorwerpen en portretten (alleen wat de puzzel gebruikt) |
| `tools/serve.mjs` | kleine webserver om lokaal te testen |

## Lokaal testen

```
node tools/serve.mjs
```

Open daarna http://localhost:8080. Met `?zonderuitleg` achter het adres sla je de uitleg bij de start over.

## De puzzel aanpassen

De puzzel wordt gemaakt en gecontroleerd in het orcdoku-project (`puzzles/school/specs/promo-001.json`, generator `tools/generate.mjs`).
Kopieer daarna:

- `orcdoku/puzzles/school/promo-001.json` naar `puzzle/pablo.json`
- `orcdoku/js/solver.js` en `orcdoku/js/clues.js` naar `js/`, als die veranderd zijn
- nieuwe voorwerpen of vloeren uit `orcdoku/assets/school/`, plus `thema.json`

## Online zetten

1. **GitHub Pages:** zet deze map in een eigen repository en kies *Settings > Pages > Deploy from branch (main, / root)*.
2. **Later op de schoolsite:** kopieer gewoon de hele map. Er is geen build-stap.

**QR-code:** laat de code naar een adres wijzen dat je zelf kunt doorsturen, bijvoorbeeld een pagina of korte link op de schoolsite.
Zo blijft de folder werken wanneer de puzzel van GitHub naar de schoolsite verhuist.

## Formulier

Zet de link in `js/config.js`. Zolang `FORM_URL` leeg is, toont het eindscherm "Formulier volgt binnenkort".

**Tip:** laat het formulier vragen wie de ontvoerder is. Wie heeft gegokt of de puzzel niet heeft opgelost, valt zo af.
Vraag zo weinig mogelijk gegevens: het gaat om minderjarigen.
