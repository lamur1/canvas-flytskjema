// Vinduet fra ikonet: viser hvilket kurs som leses, og starter lesingen først når læreren klikker «Generer flytskjema».
// Å åpne vinduet gir utvidelsen tilgang til fanen (activeTab) – ingen faste nettstedstilganger.
const KURS = /^https:\/\/([^/]+\.instructure\.com)\/courses\/(\d+)/;
const $ = id => document.getElementById(id);

(async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const m = (tab && tab.url || "").match(KURS);
  if (!m) {
    document.querySelector(".kurs").classList.add("ikke");
    $("kursnavn").textContent = "Åpne et kurs i Canvas først";
    $("kursinfo").textContent = "Gå til kurset (hvilken som helst side i det), og klikk på ikonet igjen.";
    return;
  }
  const [, vert, kurs] = m;
  const miljo = /\.beta\.instructure\.com$/.test(vert) ? "beta" : /\.test\.instructure\.com$/.test(vert) ? "test" : "live";
  $("kursinfo").textContent = `Kurs ${kurs} · ${miljo} (${vert})`;

  // kursnavn og egen rolle leses i Canvas-fanen (lærerens innlogging); feiler det, kan læreren likevel starte
  let info = null;
  try {
    const [res] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: async k => {
        try {
          const r = await fetch(`/api/v1/courses/${k}`, { credentials: "same-origin", headers: { Accept: "application/json" } });
          if (!r.ok) return { feil: r.status };
          const c = JSON.parse((await r.text()).replace(/^while\(1\);/, ""));
          return { navn: c.name, roller: (c.enrollments || []).map(e => e.type) };
        } catch (e) { return { feil: String(e) }; }
      },
      args: [kurs]
    });
    info = res && res.result;
  } catch (e) { /* fanen kan ikke leses (f.eks. under lasting) */ }

  $("kursnavn").textContent = info && info.navn ? info.navn : `Kurs ${kurs}`;
  const bareElev = info && info.roller && info.roller.length && info.roller.every(r => r === "student" || r === "observer");
  if (bareElev) {
    document.querySelector(".kurs").classList.add("ikke");
    $("status").textContent = "Du er elev eller observatør i dette kurset. Flytskjemaet krever lærertilgang.";
    return;
  }
  $("start").disabled = false;
  $("start").focus();
  $("start").addEventListener("click", async () => {
    $("start").disabled = true;
    $("start").textContent = "Leser kurset …";
    try {
      await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["les.js"] });
      $("status").textContent = "Lesingen er i gang – følg med øverst til høyre i Canvas. Flytskjemaet åpnes i en ny fane når det er ferdig.";
      setTimeout(() => window.close(), 2500);
    } catch (e) {
      $("start").disabled = false;
      $("start").textContent = "▶ Generer flytskjema";
      $("status").textContent = "Kunne ikke starte i denne fanen (" + (e.message || e) + "). Last inn Canvas-siden på nytt og prøv igjen.";
    }
  });
})();
