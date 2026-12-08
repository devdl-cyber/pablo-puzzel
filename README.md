# Wie heeft Pablo ontvoerd? - promopuzzel GO! Atheneum Heist

Een logische puzzel voor op de gsm. Leerlingen scannen de QR-code op de folder, lossen de puzzel op
krijgen daarna een geheime code. Die vullen ze in op hun brochure om kans te maken op een prijs op de infoavond (26 januari).

Het is een statische site (HTML, CSS, JavaScript), zonder server, database of cookies.
De voortgang wordt alleen bewaard in de browser van de speler (localStorage).

## Bestanden

| Pad | Wat |
|---|---|
| `index.html`, `css/style.css`, `js/app.js` | de gsm-app (schoolkleuren #0077B8 en #7AC142) |
| `js/config.js` | welke puzzel geladen wordt en de **versleutelde geheime code** (`CODE_GEHEIM`) |
| `js/geheim.js`, `tools/code.mjs` | versleutelen en ontcijferen van de code |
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

## Online

De puzzel staat op **https://pablo.atheneumheist.be** (GitHub Pages met een eigen domein).
Het DNS van atheneumheist.be heeft een CNAME-record `pablo` -> `devdl-cyber.github.io`.
Het bestand `CNAME` in deze map hoort daarbij: niet verwijderen.
Het oude adres devdl-cyber.github.io/pablo-puzzel stuurt vanzelf door.

## Online zetten (algemeen)

1. **GitHub Pages:** zet deze map in een eigen repository en kies *Settings > Pages > Deploy from branch (main, / root)*.
2. **Later op de schoolsite:** kopieer gewoon de hele map. Er is geen build-stap.

**QR-code:** laat de code naar een adres wijzen dat je zelf kunt doorsturen, bijvoorbeeld een pagina of korte link op de schoolsite.
Zo blijft de folder werken wanneer de puzzel van GitHub naar de schoolsite verhuist.

## Geheime code

Wie de puzzel oplost, krijgt een geheime code om op de brochure te schrijven.
De code staat **niet leesbaar** in de broncode. Hij is versleuteld met de oplossing van de puzzel,
en de app ontcijfert hem pas wanneer alle leerlingen juist staan.

Nieuwe code, of een nieuwe puzzel (dan verandert de oplossing en dus de sleutel)?

```
node tools/code.mjs "NIEUWECODE"
```

Zet de uitvoer in `js/config.js` in plaats van de oude `CODE_GEHEIM`-regel.
Zet de code zelf nooit in een bestand of commitboodschap: de repository is openbaar.
