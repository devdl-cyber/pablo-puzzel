// Wie heeft Pablo ontvoerd? - gsm-versie van een orcdoku-puzzel voor GO! Atheneum Heist.
// De puzzel zelf (puzzle/pablo.json) wordt gemaakt en gecontroleerd in het orcdoku-project;
// solver.js en clues.js zijn daar een kopie van.
import { makeBoard, solve, findKiller, loadTheme, objectsOf, unaryOk, ruleOk } from "./solver.js";
import { clueText, factText } from "./clues.js";
import { CODE_GEHEIM, PUZZLE_FILE } from "./config.js";
import { sleutelUit, ontcijfer } from "./geheim.js";
import { startTeller, telOpgelost } from "./teller.js";

const $ = (id) => document.getElementById(id);
const DIR = "assets/school";
let puzzle, B, OBJ, solution, n;

// toestand: wie staat waar, kruisjes, gekozen leerling, notitiemodus
let state = { pos: {}, bol: {}, kruis: {}, solved: false };
let gekozen = null;
let notities = false;
const history = [];
const KEY = () => `pablo-${puzzle.id}-${puzzle.generated ?? ""}`;

// eigen kleur per leerling (bolletjes, lettertje, kaart); geen blauw/groen/rood: die betekenen al iets
const KLEUREN = ["#e67700", "#7b3fb5", "#0e9f9a", "#d6336c", "#8d5a2b", "#b8860b"];
const kleur = (p) => KLEUREN[puzzle.people.indexOf(p) % KLEUREN.length];
const portret = (p) => `${DIR}/portraits/leerling-${String(p.avatar + 1).padStart(2, "0")}.png`;
const kamerZin = (id) => {
  const k = puzzle.rooms[id];
  return `${k.prep ?? "in"} ${k.article ?? "de"} ${k.name}`;
};

// ---------- opslaan ----------
function save() { try { localStorage.setItem(KEY(), JSON.stringify(state)); } catch { /* privé-modus */ } }
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY()));
    if (s && s.pos) state = { bol: {}, kruis: {}, solved: false, ...s };
  } catch { /* niets bewaard */ }
}
function remember() {
  history.push(JSON.stringify(state));
  if (history.length > 200) history.shift();
}

// ---------- controles ----------
// Klopt de plek van p met zijn eigen aanwijzing (voor zover we dat nu al kunnen weten)?
function pastNiet(p) {
  const pos = state.pos;
  if (!pos[p.id]) return false;
  const [r, c] = pos[p.id];
  // twee leerlingen in dezelfde rij of kolom
  if (puzzle.people.some(q => q !== p && pos[q.id] && (pos[q.id][0] === r || pos[q.id][1] === c))) return true;
  const allen = puzzle.people.every(q => pos[q.id]);
  return (p.rules ?? []).some(rule => {
    const u = unaryOk(rule, r, c, B);
    if (u !== null && u !== undefined) return !u;
    if (rule.other) return pos[rule.other] ? !ruleOk(rule, p.id, pos, puzzle, B) : false;
    return allen ? !ruleOk(rule, p.id, pos, puzzle, B) : false;
  });
}

// ---------- tekenen ----------
function buildBoard() {
  const bord = $("board");
  bord.style.gridTemplateColumns = bord.style.gridTemplateRows = `repeat(${n}, 1fr)`;
  bord.innerHTML = "";
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const room = B.room(r, c);
    const cell = document.createElement("button");
    cell.className = "cell";
    if (r > 0 && B.room(r - 1, c) !== room) cell.classList.add("bt");
    if (c > 0 && B.room(r, c - 1) !== room) cell.classList.add("bl");
    cell.style.backgroundImage = `url('${DIR}/floors/${puzzle.rooms[room].floor}.png')`;
    cell.dataset.r = r; cell.dataset.c = c;
    const t = B.obj(r, c);
    cell.setAttribute("aria-label", `rij ${r + 1}, kolom ${c + 1}, ${puzzle.rooms[room].name}${t ? ", " + OBJ[t].name : ""}`);
    if (t) {
      const img = document.createElement("img");
      img.className = "obj"; img.src = `${DIR}/objects/${t}.png`; img.alt = "";
      cell.append(img);
    }
    drukbaar(cell, r, c);
    bord.append(cell);
  }
  // naam van elk lokaal: onderaan, op het middelste vakje van de onderste rij
  const labels = document.createElement("div");
  labels.id = "labels";
  for (const [id, k] of Object.entries(puzzle.rooms)) {
    const cells = [];
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (B.room(r, c) === id) cells.push([r, c]);
    if (!cells.length) continue;
    const onder = Math.max(...cells.map(([r]) => r));
    const rij = cells.filter(([r]) => r === onder).map(([, c]) => c);
    const midden = (Math.min(...rij) + Math.max(...rij) + 1) / 2;
    const el = document.createElement("span");
    el.className = "label"; el.textContent = k.name;
    el.style.left = `${midden / n * 100}%`;
    el.style.top = `calc(${(onder + 1) / n * 100}% - 3px)`;
    labels.append(el);
  }
  bord.append(labels);
}

// Kort tikken = tik(), ingedrukt houden (of rechtsklik) = houd().
const HOUD_MS = 450;
function drukbaar(cell, r, c) {
  let timer = null, start = null, gehouden = false;
  const stop = () => { clearTimeout(timer); timer = null; cell.classList.remove("druk"); };
  cell.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    gehouden = false; start = [e.clientX, e.clientY];
    cell.classList.add("druk");
    timer = setTimeout(() => {
      timer = null; gehouden = true; cell.classList.remove("druk");
      navigator.vibrate?.(30);
      houd(r, c);
    }, HOUD_MS);
  });
  // wie sleept of scrolt, tikt niet
  cell.addEventListener("pointermove", (e) => {
    if (timer && start && Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 12) { stop(); start = null; }
  });
  cell.addEventListener("pointerup", () => {
    if (timer) { stop(); if (start) tik(r, c); }
    start = null;
  });
  cell.addEventListener("pointercancel", () => { stop(); start = null; });
  cell.addEventListener("pointerleave", () => { stop(); start = null; });
  // lang drukken op een gsm opent anders een menu; rechtsklik met de muis = plaatsen
  cell.addEventListener("contextmenu", (e) => {
    e.preventDefault();
    if (!gehouden && e.pointerType !== "touch" && !e.sourceCapabilities?.firesTouchEvents) { stop(); houd(r, c); }
    gehouden = false;
  });
  // toetsenbord: Enter = bolletje, spatie = plaatsen
  cell.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { e.preventDefault(); tik(r, c); }
    if (e.key === " ") { e.preventDefault(); houd(r, c); }
  });
}

function render() {
  const pos = state.pos;
  const fout = new Set(puzzle.people.filter(pastNiet).map(p => p.id));
  const rijBezet = new Set(Object.values(pos).map(([r]) => r));
  const kolBezet = new Set(Object.values(pos).map(([, c]) => c));
  const wie = {};
  for (const p of puzzle.people) if (pos[p.id]) wie[pos[p.id].join(",")] = p;

  for (const cell of $("board").querySelectorAll(".cell")) {
    const r = +cell.dataset.r, c = +cell.dataset.c, k = `${r},${c}`;
    cell.querySelector(".token")?.remove();
    cell.querySelector(".kruis")?.remove();
    cell.querySelector(".notitie")?.remove();
    const p = wie[k];
    cell.classList.toggle("bezet", !p && (rijBezet.has(r) || kolBezet.has(c)));
    if (p) {
      const t = document.createElement("span");
      t.className = "token" + (fout.has(p.id) ? " fout" : "") + (gekozen === p.id ? " gekozen" : "");
      t.style.backgroundImage = `url('${portret(p)}')`; t.style.setProperty("--kl", kleur(p));
      t.innerHTML = `<span class="letter">${p.name[0]}</span>`;
      cell.append(t);
    } else if (state.bol[k]?.length) {
      const d = document.createElement("span");
      d.className = "notitie";
      d.innerHTML = puzzle.people.filter(q => state.bol[k].includes(q.id)).map(q =>
        `<span class="${q.id === gekozen ? "gekozen" : ""}${pos[q.id] ? " weg" : ""}" style="--kl:${kleur(q)}">${q.name[0]}</span>`).join("");
      cell.append(d);
    }
    if (!p && state.kruis[k]) {
      const x = document.createElement("span");
      x.className = "kruis"; x.textContent = "✕";
      cell.append(x);
    }
  }

  // strook met leerlingen
  for (const b of $("strip").children) {
    const id = b.dataset.id;
    b.classList.toggle("geplaatst", !!pos[id]);
    b.classList.toggle("fout", fout.has(id));
    b.classList.toggle("gekozen", gekozen === id);
    b.setAttribute("aria-pressed", gekozen === id);
  }

  // aanwijzing van de gekozen leerling
  const cur = $("current");
  const g = puzzle.people.find(p => p.id === gekozen);
  cur.className = notities ? "notities" : g ? "" : "leeg";
  cur.innerHTML = notities
    ? "✏️ <span><b>Notities:</b> tik op een vakje om een kruisje te zetten (hier staat niemand). Tik op ✏️ om te stoppen.</span>"
    : g ? `<span>${clueText(g, puzzle, { html: true })}</span>`
    : "<span>👆 Kies een leerling. Dan op een vakje: <b>tikken</b> = bolletje, <b>ingedrukt houden</b> = definitief.</span>";

  // kaarten onder het bord
  for (const li of $("people").children) {
    const id = li.dataset.id, kaart = li.firstElementChild;
    kaart.classList.toggle("geplaatst", !!pos[id]);
    kaart.classList.toggle("fout", fout.has(id));
    kaart.classList.toggle("gekozen", gekozen === id);
    kaart.querySelector(".status").textContent = fout.has(id) ? "✗ Klopt nog niet"
      : pos[id] ? "✓ Op het bord" : "Nog niet geplaatst";
  }
  const aantal = Object.keys(pos).length;
  $("progress").textContent = `${aantal} van ${puzzle.people.length} geplaatst`;
  $("btn-undo").disabled = !history.length;
  $("mode").classList.toggle("aan", notities);
  $("mode").setAttribute("aria-pressed", notities);
}

function buildLists() {
  // strook bovenaan
  $("strip").innerHTML = "";
  for (const p of puzzle.people) {
    const b = document.createElement("button");
    b.className = "kies-ll"; b.dataset.id = p.id;
    b.style.backgroundImage = `url('${portret(p)}')`; b.style.setProperty("--kl", kleur(p));
    b.setAttribute("aria-label", p.name); b.title = p.name;
    b.innerHTML = `<span class="letter">${p.name[0]}</span>`;
    b.addEventListener("click", () => kies(p.id));
    $("strip").append(b);
  }
  // kaarten
  $("people").innerHTML = "";
  for (const p of puzzle.people) {
    const li = document.createElement("li");
    li.dataset.id = p.id;
    li.innerHTML = `<button class="persoon" style="--kl:${kleur(p)}">
      <span class="pf" style="background-image:url('${portret(p)}')"></span>
      <span><span class="tekst">${clueText(p, puzzle, { html: true })}</span>
      <span class="status"></span></span></button>`;
    li.firstElementChild.addEventListener("click", () => {
      kies(p.id, true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
    $("people").append(li);
  }
  // legende: eerst Pablo, dan waar je op kan, dan wat in de weg staat
  const soorten = [...new Set(puzzle.objects.map(o => o.type))]
    .sort((a, b) => (a === "pablo" ? -1 : b === "pablo" ? 1 : (OBJ[b].walkable ? 1 : 0) - (OBJ[a].walkable ? 1 : 0)));
  $("legend").innerHTML = soorten.map(t => {
    const o = OBJ[t];
    const cls = t === "pablo" ? "pablo" : o.walkable ? "ja" : "nee";
    const tag = t === "pablo" ? "de alpaca" : o.walkable ? (o.houding === "lig" ? "je kan erop liggen" : "je kan erop zitten") : "niemand kan hier staan";
    return `<li class="${cls}"><img src="${DIR}/objects/${t}.png" alt=""><span>${o.name}<span class="tag">${tag}</span></span></li>`;
  }).join("");
}

// ---------- bediening ----------
function kies(id, altijd = false) {
  if (notities) notities = false;
  gekozen = (gekozen === id && !altijd) ? null : id;
  render();
}

function tik(r, c) {
  if (state.solved) return toast("Opgelost! Tik op ‘Opnieuw beginnen’ om nog eens te spelen.");
  const k = `${r},${c}`;
  const hier = puzzle.people.find(p => state.pos[p.id]?.join(",") === k);
  const t = B.obj(r, c);

  if (notities) {
    if (hier) return toast(`Hier staat ${hier.name} al.`);
    remember();
    if (state.kruis[k]) delete state.kruis[k]; else state.kruis[k] = 1;
    save(); return render();
  }
  if (hier) {
    // kort tikken op een leerling op het bord = die leerling kiezen
    if (gekozen === hier.id) toast(`Hou ${hier.name} ingedrukt om van het bord te halen.`);
    gekozen = hier.id;
    return render();
  }
  if (!gekozen) return toast("Kies eerst een leerling: tik op een gezichtje onder het bord.");
  if (t && !OBJ[t].walkable) return toast(geenPlek(t));
  // bolletje met de beginletter: mogelijke plek (nog eens tikken = weg)
  remember();
  const bol = state.bol[k] ?? [];
  state.bol[k] = bol.includes(gekozen) ? bol.filter(id => id !== gekozen) : [...bol, gekozen];
  if (!state.bol[k].length) delete state.bol[k];
  save(); render();
}

// Ingedrukt houden: de gekozen leerling definitief plaatsen (of weghalen als hij er al staat).
function houd(r, c) {
  if (state.solved) return toast("Opgelost! Tik op ‘Opnieuw beginnen’ om nog eens te spelen.");
  const k = `${r},${c}`;
  const hier = puzzle.people.find(p => state.pos[p.id]?.join(",") === k);
  const t = B.obj(r, c);
  if (notities) return tik(r, c);
  if (hier && (!gekozen || gekozen === hier.id)) {
    remember(); delete state.pos[hier.id]; gekozen = hier.id; save(); render();
    return toast(`${hier.name} is van het bord gehaald.`);
  }
  if (hier) return toast(`Hier staat ${hier.name} al. Hou ${hier.name} eerst ingedrukt om weg te halen.`);
  if (!gekozen) return toast("Kies eerst een leerling: tik op een gezichtje onder het bord.");
  if (t && !OBJ[t].walkable) return toast(geenPlek(t));
  remember();
  state.pos[gekozen] = [r, c];
  delete state.kruis[k];
  // bolletjes opruimen: niemand anders kan nog in deze rij of kolom,
  // en de eigen bolletjes van deze leerling elders zijn nu overbodig
  for (const [plek, ids] of Object.entries(state.bol)) {
    const [pr, pc] = plek.split(",").map(Number);
    const over = (pr === r || pc === c) ? [] : ids.filter(id => id !== gekozen);
    if (over.length) state.bol[plek] = over; else delete state.bol[plek];
  }
  save(); render();
  check();
}
const geenPlek = (t) => t === "pablo" ? "Daar staat Pablo zelf!" : `Op een ${OBJ[t].name} kan niemand staan.`;

function check() {
  if (Object.keys(state.pos).length !== puzzle.people.length) return;
  const fout = puzzle.people.filter(p => state.pos[p.id][0] !== solution[p.id][0] || state.pos[p.id][1] !== solution[p.id][1]);
  if (fout.length) {
    return toast(fout.length === 1
      ? "Bijna! Iedereen staat op het bord, maar 1 leerling staat nog fout."
      : `Iedereen staat op het bord, maar ${fout.length} leerlingen staan nog fout. Lees de aanwijzingen nog eens!`, 4500);
  }
  state.solved = true; gekozen = null; save(); render();
  telOpgelost();
  setTimeout(toonWinst, 400);
}

function toonWinst() {
  const dief = findKiller(puzzle, solution, B);
  const kamer = kamerZin(puzzle.thief.room);
  $("win-text").innerHTML = `<b>${dief.name}</b> was als enige bij Pablo ${kamer}. <b>${dief.name}</b> is de ontvoerder!`;
  // de code wordt pas hier ontcijferd, met de plekken van de speler (die kloppen nu)
  $("win-code").textContent = ontcijfer(CODE_GEHEIM, sleutelUit(puzzle, state.pos));
  $("dlg-win").showModal();
}

let toastTimer;
function toast(tekst, ms = 2600) {
  const t = $("toast");
  t.textContent = tekst; t.classList.add("toon");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("toon"), ms);
}

// ---------- uitleg (tutorial) ----------
function mini(cellen) {
  // klein 4x4-bordje: "P" = leerling, "x" = bezet, "." = leeg
  return `<div class="mini">${cellen.split("").map(ch =>
    ch === "P" ? `<span class="p">🙂</span>` : ch === "x" ? `<span class="x"></span>` : "<span></span>").join("")}</div>`;
}
const STAPPEN = () => [
  { art: `<img src="${DIR}/objects/pablo.png" alt="Pablo">`, titel: "Help! Pablo is ontvoerd!",
    tekst: `<p>${puzzle.story}</p>` },
  { art: mini("xPxxx.x.x.x.x.x."), titel: "Eén per rij en kolom",
    tekst: `<p>Er staan <b>${puzzle.people.length} leerlingen</b> op de plattegrond.</p>
      <ul><li>In elke <b>rij</b> staat precies één leerling.</li>
      <li>In elke <b>kolom</b> staat precies één leerling.</li></ul>
      <p>Op een bezette rij of kolom kleuren de vakjes vanzelf grijs.</p>` },
  { art: `<img src="${DIR}/objects/schoolbank.png" alt=""><img src="${DIR}/objects/boekenkast.png" alt="">`, titel: "Waar kan je staan?",
    tekst: `<ul><li>Op een <b>schoolbank</b>, <b>kappersstoel</b> of <b>massagetafel</b> kan je zitten of liggen.</li>
      <li>Op een <b>boekenkast</b>, <b>voerbak</b> of ander voorwerp kan niemand staan.</li></ul>
      <p>Onderaan de pagina staat een legende met alle voorwerpen.</p>` },
  { art: "🔎", titel: "Lees de aanwijzingen",
    tekst: `<p>Elke leerling heeft een aanwijzing. Een paar woordjes:</p>
      <ul><li><b>naast</b>: links, rechts, boven of onder, in hetzelfde lokaal.</li>
      <li><b>in een hoek van de kamer</b>: in een hoek van dat lokaal.</li>
      <li><b>ergens links van</b>: in een kolom meer naar links, maakt niet uit hoeveel.</li></ul>` },
  { art: `<div class="mini"><span></span><span class="p">🙂</span><span></span><span></span><span><i class="bolv">A</i></span><span></span><span></span><span><i class="bolv">A</i></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span></div>`, titel: "Zo speel je",
    tekst: `<ul><li>Tik op een <b>gezichtje</b> onder het bord om een leerling te kiezen.</li>
      <li><b>Kort tikken</b> op een vakje zet een <b>bolletje</b> met de beginletter: "misschien hier". Nog eens tikken haalt het weg.</li>
      <li><b>Ingedrukt houden</b> zet de leerling <b>definitief</b> op die plek. Nog eens ingedrukt houden haalt hem of haar weg.</li>
      <li>Met ✏️ zet je <b>kruisjes</b> op plekken waar niemand kan staan.</li>
      <li>Met ↶ maak je een zet ongedaan.</li></ul>` },
  { art: `<img src="${DIR}/objects/pablo.png" alt="">🕵️`, titel: "Ontmasker de ontvoerder",
    tekst: `<p>De ontvoerder was als <b>enige</b> bij Pablo ${kamerZin(puzzle.thief.room)}.</p>
      <p>Zet iedereen op de juiste plek. Klopt alles, dan weet je wie het was en krijg je een <b>geheime code</b>. Vul die in op je brochure en maak kans op een <b>prijs</b> op onze infoavond op 26 januari!</p>` },
];
let stap = 0;
function toonStap() {
  const s = STAPPEN(), cur = s[stap];
  $("help-art").innerHTML = cur.art;
  $("help-title").textContent = cur.titel;
  $("help-text").innerHTML = cur.tekst;
  $("help-dots").innerHTML = s.map((_, i) => `<span class="${i === stap ? "on" : ""}"></span>`).join("");
  $("help-prev").disabled = stap === 0;
  $("help-next").textContent = stap === s.length - 1 ? "Aan de slag!" : "Volgende";
}
function openUitleg() { stap = 0; toonStap(); $("dlg-help").showModal(); }

// ---------- start ----------
async function start() {
  puzzle = await fetch(PUZZLE_FILE).then(r => r.json());
  await loadTheme(puzzle);
  OBJ = objectsOf(puzzle);
  B = makeBoard(puzzle);
  n = puzzle.size;
  solution = solve(puzzle, 1)[0];

  document.title = `${puzzle.title} - GO! Atheneum Heist`;
  $("title").textContent = puzzle.title;
  $("story").textContent = puzzle.story;
  $("mission").innerHTML = `Pablo de alpaca is ontvoerd! Op het moment van de ontvoering was de ontvoerder als <b>enige</b> bij Pablo ${kamerZin(puzzle.thief.room)}. Zet alle leerlingen op hun plek en ontdek wie het was.`;
  $("facts").innerHTML = (puzzle.facts ?? []).map(f => `<li>${factText(f, puzzle, { html: true })}</li>`).join("");

  load();
  buildBoard(); buildLists(); render();

  $("mode").addEventListener("click", () => { notities = !notities; render(); });
  $("btn-undo").addEventListener("click", () => {
    if (!history.length) return;
    state = JSON.parse(history.pop()); save(); render();
  });
  const reset = $("btn-reset");
  let zeker = null;
  reset.addEventListener("click", () => {
    if (!zeker) {
      reset.textContent = "Zeker? Tik nog eens"; reset.classList.add("zeker");
      zeker = setTimeout(() => { zeker = null; reset.textContent = "Opnieuw beginnen"; reset.classList.remove("zeker"); }, 3000);
      return;
    }
    clearTimeout(zeker); zeker = null; reset.textContent = "Opnieuw beginnen"; reset.classList.remove("zeker");
    remember(); state = { pos: {}, bol: {}, kruis: {}, solved: false }; gekozen = null; save(); render();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  $("btn-help").addEventListener("click", openUitleg);
  $("help-prev").addEventListener("click", () => { stap = Math.max(0, stap - 1); toonStap(); });
  $("help-next").addEventListener("click", () => {
    if (stap === STAPPEN().length - 1) { $("dlg-help").close(); return; }
    stap++; toonStap();
  });
  $("dlg-help").addEventListener("close", () => { try { localStorage.setItem("pablo-uitleg-gezien", "1"); } catch { } });
  $("win-close").addEventListener("click", () => $("dlg-win").close());

  startTeller();
  if (state.solved) telOpgelost(); // ook wie eerder (of vóór de teller) oploste; 1x per toestel
  if (state.solved) toonWinst();
  else if (!localStorage.getItem("pablo-uitleg-gezien") && !new URLSearchParams(location.search).has("zonderuitleg")) openUitleg();
}

start().catch(err => {
  console.error(err);
  document.querySelector("main").insertAdjacentHTML("afterbegin",
    `<p class="card">De puzzel kon niet geladen worden. Probeer de pagina opnieuw te laden.</p>`);
});
