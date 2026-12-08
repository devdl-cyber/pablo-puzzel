// Versleutelt een geheime code met de oplossing van de puzzel.
// Gebruik:  node tools/code.mjs "CODE"
// Zet de uitvoer in js/config.js als CODE_GEHEIM. Zet de code zelf nooit in de repository.
import { readFileSync } from "node:fs";
import { loadTheme, solve } from "../js/solver.js";
import { PUZZLE_FILE } from "../js/config.js";
import { sleutelUit, versleutel, ontcijfer } from "../js/geheim.js";

const code = process.argv[2];
if (!code) { console.error('Gebruik: node tools/code.mjs "CODE"'); process.exit(1); }
const puzzle = JSON.parse(readFileSync(new URL(`../${PUZZLE_FILE}`, import.meta.url), "utf8"));
await loadTheme(puzzle);
const opl = solve(puzzle, 2);
if (opl.length !== 1) { console.error(`De puzzel heeft ${opl.length} oplossingen, niet precies 1.`); process.exit(1); }
const sleutel = sleutelUit(puzzle, opl[0]);
const hex = versleutel(code, sleutel);
if (ontcijfer(hex, sleutel) !== code) { console.error("Controle mislukt."); process.exit(1); }
console.log(`export const CODE_GEHEIM = "${hex}";`);
