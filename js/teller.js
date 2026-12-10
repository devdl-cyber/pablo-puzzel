// Telt bezoeken en oplossingen met GoatCounter (zie GOATCOUNTER in config.js).
import { GOATCOUNTER } from "./config.js";

export function startTeller() {
  if (!GOATCOUNTER) return;
  const s = document.createElement("script");
  s.async = true;
  s.src = "https://gc.zgo.at/count.js";
  s.dataset.goatcounter = `https://${GOATCOUNTER}.goatcounter.com/count`;
  document.head.appendChild(s);
}

// Eén keer per toestel: wie herlaadt of opnieuw speelt, telt niet dubbel.
export function telOpgelost() {
  if (!GOATCOUNTER) return;
  try { if (localStorage.getItem("pablo-opgelost-geteld")) return; } catch { }
  const stuur = () => {
    if (!window.goatcounter?.count) return false;
    window.goatcounter.count({ path: "opgelost", title: "Puzzel opgelost", event: true });
    try { localStorage.setItem("pablo-opgelost-geteld", "1"); } catch { }
    return true;
  };
  if (stuur()) return;
  // script nog niet geladen: even later opnieuw proberen
  let pogingen = 0;
  const t = setInterval(() => { if (stuur() || ++pogingen > 20) clearInterval(t); }, 500);
}
