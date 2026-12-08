// De geheime code staat niet leesbaar in de broncode: hij is versleuteld met de oplossing.
// Alleen wie alle leerlingen juist zet, kan hem ontcijferen.
// Nieuwe code maken:  node tools/code.mjs "NIEUWECODE"  -> zet de uitvoer in js/config.js (CODE_GEHEIM).

// sleutel = de plekken van alle leerlingen, in de volgorde van de puzzel
export const sleutelUit = (puzzle, pos) => puzzle.people.map(p => `${p.id}:${pos[p.id].join(",")}`).join(";");

// eenvoudige sleutelstroom (FNV-1a + xorshift); werkt ook zonder https
function stroom(sleutel, lengte) {
  let h = 0x811c9dc5;
  for (const ch of sleutel) { h ^= ch.charCodeAt(0); h = Math.imul(h, 0x01000193) >>> 0; }
  const uit = [];
  for (let i = 0; i < lengte; i++) {
    h ^= h << 13; h >>>= 0; h ^= h >>> 17; h ^= h << 5; h >>>= 0;
    uit.push(h & 0xff);
  }
  return uit;
}

export function versleutel(tekst, sleutel) {
  const bytes = [...new TextEncoder().encode(tekst)];
  const s = stroom(sleutel, bytes.length);
  return bytes.map((b, i) => (b ^ s[i]).toString(16).padStart(2, "0")).join("");
}

export function ontcijfer(hex, sleutel) {
  const bytes = hex.match(/../g).map(x => parseInt(x, 16));
  const s = stroom(sleutel, bytes.length);
  return new TextDecoder().decode(new Uint8Array(bytes.map((b, i) => b ^ s[i])));
}
