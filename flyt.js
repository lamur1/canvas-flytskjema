// Flytskjema for tag-sett – tegner flytskjemaet fra det les.js leste i Canvas.
// Samme modell som de offentlige flytskjemaene (skolens fusjonsarbeid), men uten minutter,
// lengdevarsler og beskrivelser – bare veien en elev med et gitt tag-sett går gjennom modulene.
// Ingen inline-skript eller onclick (utvidelsens CSP tillater dem ikke): alt er koblet opp her.
(async () => {
const $ = id => document.getElementById(id);
const AR = ["👀", "📝", "📚", "💬"], NAVN = {"👀": "Lesing", "📝": "Skriving", "📚": "Lærestoff", "💬": "Muntlig"};
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));

// data: fra testen (globalThis.FLYT_DATA) eller fra utvidelsens lager (nøkkelen står i adressen)
let D = globalThis.FLYT_DATA;
if (!D) {
  const key = new URLSearchParams(location.search).get("k");
  D = key && (await chrome.storage.local.get(key))[key];
}
if (!D) {
  $("hva").textContent = "";
  $("feil").hidden = false;
  $("feil").textContent = "Fant ingen lesing. Gå til kurset i Canvas og klikk på knappen «Flytskjema for tag-sett» på nytt.";
  return;
}
const DATA = D.leksjoner;
document.title = "Flytskjema – " + D.navn;
$("topp").textContent = "Flytskjema – " + D.navn;
$("hva").innerHTML = `<b>Slik kurset er bygget i Canvas (lest ${esc(D.lest)}).</b> Flytskjemaet viser nøyaktig hva en elev med et gitt tag-sett ser. ` +
  `Elementene står i samme rekkefølge som i modulene. Det er et øyeblikksbilde fra tidspunktet kurset ble lest.`;
const ulest = DATA.reduce((n, l) => n + l.e.filter(e => e.ulest).length, 0);
if (!D.tagger || ulest) {
  $("feil").hidden = false;
  $("feil").textContent = !D.tagger ? "Fant ingen tagger med spor- og område-ikon i dette kurset. Da er alt felles innhold."
    : `${ulest} element kunne ikke leses og vises som felles med ⚠. Prøv igjen senere for et sikkert bilde.`;
}

let P = {"👀": "F", "📝": "F", "📚": "F", "💬": "F"}, ALT = false;
// upubliserte elementer: regnes med som standard (kurset bygges), eller bare det elevene ser nå
let UPUB = true;
// starten av innholdet (første tekst læreren skrev i elementet): på som standard, kan slås av
let TEKST = true;

// struktur per leksjon: felles-kjeder og sporstrekk; ny gaffel hver gang området skifter (Canvas-rekkefølgen)
for (const l of DATA) {
  l.b = [];
  for (const e of l.e) {
    const k = e.s === "A" ? "A" : "S";
    if (!l.b.length || l.b.at(-1).k !== k) l.b.push(k === "A" ? {k, e: []} : {k, g: []});
    const b = l.b.at(-1);
    if (k === "A") { b.e.push(e); continue; }
    const o = e.o || "?";
    let g = b.g.at(-1);
    if (!g || g.o !== o) b.g.push(g = {o, F: [], O: []});
    g[e.s].push(e);
  }
}
// eleven ser elementet: publisert, og felles eller tagget med elevens spor i området (ikke tildelt ingen/navneliste)
const aktiv = (e, p) => !e.ingen && (UPUB || !e.upub) && (e.s === "A" || (e.o && p[e.o] === e.s));
const SP = {F: "🔷", O: "🟦"};
const pkode = p => AR.map(a => p[a]).join("");
const pvis = p => AR.map(a => a + (p[a] === "X" ? "–" : SP[p[a]])).join("  ");

const box = (e, p) => {
  const ik = e.s !== "A" && e.o ? e.o + " " : "";
  const t = e.u ? `<a href="${esc(e.u)}" target="_blank" rel="noopener">${ik}${esc(e.t)}</a>` : `<b>${ik}${esc(e.t)}</b>`;
  const ch = (e.todo ? '<b class="chip todo">🛠️</b>' : "") + (e.upub ? '<b class="chip todo">upublisert</b>' : "") +
    (e.endr.length ? `<b class="chip avvik" title="${esc(e.endr.join("; "))}">⚠</b>` : "");
  const meta = [e.s !== "A" && !e.o ? "område mangler" : "", e.type].filter(Boolean).join(" · ");
  // felles: ingen vei-markering, men upublisert dempes (eleven ser det ikke)
  const st = ALT ? "" : e.s === "A" ? (e.upub && !UPUB ? " av" : "") : aktiv(e, p) ? " on" : " av";
  return `<div class="box ${e.s}${st}${e.ingen ? " ingen" : ""}">${t}${ch}` +
    (TEKST && e.k ? `<span class="d start" title="${esc(e.k)}">${esc(e.k)}</span>` : "") +
    (TEKST && e.st && e.st.length ? `<span class="d stikk" title="Overskrifter i elementet">↳ ${esc(e.st.join(" · "))}</span>` : "") +
    (TEKST && e.f && e.f.length ? `<span class="fakta">${e.f.map(x => `<b>${esc(x)}</b>`).join("")}</span>` : "") +
    `<span class="m">${esc(meta)}</span>` +
    (e.endr.length ? `<span class="m">⚠ ${esc(e.endr.join(" · "))}</span>` : "") + `</div>`;
};
const pos = (g, p) => !ALT && g.o !== "?" && p[g.o] !== "X" ? p[g.o] : null;
function kurve(fra, til, aFra, aTil) {
  const ps = [];
  const fl = fra === "M" ? [["M", 50]] : [["F", 25], ["O", 75]], tl = til === "M" ? [["M", 50]] : [["F", 25], ["O", 75]];
  for (const [fn, fx] of fl) for (const [tn, tx] of tl) {
    const on = (fn === "M" || fn === aFra) && (tn === "M" || tn === aTil) && (fn !== "M" || aTil) && (tn !== "M" || aFra);
    const kryss = fn !== "M" && tn !== "M" && fn !== tn;
    ps.push({d: fx === tx ? `M${fx} 0 L${tx} 28` : `M${fx} 0 C${fx} 16 ${tx} 12 ${tx} 28`, c: (kryss ? "x" : "") + (on ? " on" : ""), on});
  }
  ps.sort((a, b) => a.on - b.on);
  return `<svg class="k" viewBox="0 0 100 28" preserveAspectRatio="none" aria-hidden="true">${ps.map(q => `<path class="${q.c}" d="${q.d}"/>`).join("")}</svg>`;
}
function leksjon(l, p) {
  let h = "";
  l.b.forEach((b, i) => {
    if (b.k === "A") { h += `<div class="kjede">${b.e.map(e => box(e, p)).join("")}</div>`; return; }
    b.g.forEach((g, j) => {
      const a = pos(g, p);
      if (j === 0) { if (i > 0) h += kurve("M", "L", null, a); }
      else h += kurve("L", "L", pos(b.g[j - 1], p), a);
      // tom boks på sporet eleven IKKE går, dempes som innholdsboksene der
      const lane = s => g[s].length ? g[s].map(e => box(e, p)).join("") : `<div class="box tom${a && a !== s ? " av" : ""}">ingen ${s === "F" ? "🔷" : "🟦"} ${g.o === "?" ? "" : g.o}</div>`;
      h += `<div class="gaffel"><div class="omr">${g.o === "?" ? "Område mangler" : g.o + " " + NAVN[g.o]}</div><div class="ln"><div>${lane("F")}</div><div>${lane("O")}</div></div></div>`;
    });
    if (i < l.b.length - 1) h += kurve("L", "M", pos(b.g.at(-1), p), null);
  });
  return h;
}
const antall = (l, p) => l.e.filter(e => aktiv(e, p)).length;
function render() {
  const p = P;
  $("valg").innerHTML = AR.map(a => `<div class="rad"><span class="navn">${a} ${NAVN[a]}</span><span class="seg">${["F", "O", "X"].map(v =>
    `<button class="${v}" data-a="${a}" data-v="${v}"${v === "X" ? ' title="Ingen tag" aria-label="Ingen tag"' : ""} aria-pressed="${p[a] === v}">${v === "F" ? "🔷 F" : v === "O" ? "🟦 O" : "–"}</button>`).join("")}</span></div>`).join("") +
    `<div class="snar">Sett alle:<button data-alle="F">🔷 F</button><button data-alle="O">🟦 O</button><button data-alle="X">ingen tag</button></div>`;
  const sum = DATA.reduce((n, l) => n + antall(l, p), 0);
  const nUpub = DATA.reduce((n, l) => n + l.e.filter(e => e.upub).length, 0);
  $("tall").innerHTML = `Eleven møter <b>${sum}</b> elementer i ${DATA.length} leksjoner.` + (nUpub ?
    ` <label style="margin-left:12px"><input type="checkbox" id="upub"${UPUB ? " checked" : ""}> Regn med upubliserte (${nUpub})</label>` : "") +
    ` <label style="margin-left:12px"><input type="checkbox" id="tekst"${TEKST ? " checked" : ""}> Vis innhold (tekst, stikkord, fakta)</label>`;
  $("prof").textContent = pvis(p);
  $("nav").innerHTML = '<a class="topp" href="#topp" title="Til toppen av siden">↑ Topp</a>' +
    DATA.map(l => `<a href="#L${l.L}">L${l.L}</a>`).join("");
  const tid = l => ALT ? `<span class="tid">${l.e.length} elementer</span>` : `<span class="tid">${antall(l, p)} elementer</span>`;
  $("bord").innerHTML = DATA.map(l => `<section class="l" id="L${l.L}"><h2>L${l.L}<small>${esc(l.tema)}</small>${tid(l)}</h2>` +
    leksjon(l, p) + `</section>`).join("");
  // tabellen over alle 16 tag-sett (bare 🔷/🟦, ingen «ingen tag»), som i de offentlige flytskjemaene; tall = elementer
  const rader = [];
  for (let i = 0; i < 16; i++) {
    const q = {}; AR.forEach((a, k) => q[a] = (i >> (3 - k)) & 1 ? "O" : "F");
    const m = DATA.map(l => antall(l, q));
    rader.push(`<tr data-p="${pkode(q)}" class="${pkode(q) === pkode(p) ? "valgt" : ""}"><td class="ik">${AR.map(a => `<span>${SP[q[a]]}</span>`).join("")}</td>` +
      `<td>${m.reduce((x, y) => x + y, 0)}</td><td>${Math.min(...m)}</td><td>${Math.max(...m)}</td></tr>`);
  }
  $("alle").tBodies[0].innerHTML = rader.join("");
}
const sett = (p, skriv = true) => { P = p; render(); if (skriv) history.replaceState(null, "", location.search + "#p-" + pkode(p)); };
const fraHash = () => { const m = location.hash.match(/^#p-([FOX]{4})$/); if (m) { const p = {}; AR.forEach((a, k) => p[a] = m[1][k]); sett(p, false); return true; } return false; };
$("oppsett").addEventListener("change", ev => { if (ev.target.id === "upub") { UPUB = ev.target.checked; render(); } if (ev.target.id === "tekst") { TEKST = ev.target.checked; render(); } });
$("oppsett").addEventListener("click", ev => {
  const b = ev.target.closest("button"); if (!b) return;
  if (ALT) $("m-tag").click();
  if (b.dataset.alle) sett(Object.fromEntries(AR.map(a => [a, b.dataset.alle])));
  else sett({...P, [b.dataset.a]: b.dataset.v});
});
$("alle").addEventListener("click", ev => {
  const tr = ev.target.closest("tr[data-p]"); if (!tr) return;
  if (ALT) $("m-tag").click();
  const p = {}; AR.forEach((a, k) => p[a] = tr.dataset.p[k]); sett(p); $("bord").scrollIntoView({behavior: "smooth"});
});
for (const [id, v] of [["m-tag", false], ["m-alt", true]]) $(id).addEventListener("click", () => {
  ALT = v; document.body.classList.toggle("totalt", v);
  $("m-tag").setAttribute("aria-pressed", String(!v)); $("m-alt").setAttribute("aria-pressed", String(v)); render();
});
addEventListener("hashchange", fraHash);
if (!fraHash()) render();
// for testen
globalThis.__flyt = {sett, render, settAlt: v => { ALT = v; render(); }, settTekst: v => { TEKST = v; render(); }};
})();
