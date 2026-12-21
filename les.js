// Flytskjema for tag-sett – leser kurset (BARE LESING: bare GET-kall, aldri skriving til Canvas).
// Kjøres i Canvas-fanen når læreren klikker på knappen, med lærerens egen innlogging.
// Henter ingen elevdata: navnelister brukes bare til å se hvilket spor et element er låst til («DTA-frys g<id>»).
//
// samleFlyt() er kjernen og brukes også i testen (Node mot samme kurs), så utvidelsen og testen leser likt.

var TYPE_FLYT = { Page: "side", Assignment: "innlevering", Discussion: "diskusjon", Quiz: "quiz" };
var SPOR_IKON = { "🔷": "F", "🟦": "O" };
var OMRAADER = ["👀", "📝", "📚", "💬"];
// ledende ikoner/leksjonsnummer tas bort fra tittelen i boksen (spor og område vises av kolonnen og område-ikonet)
var PREFIKS_FLYT = /^[\s🔷🟦👀📝📚💬]*(?:🛠️\s*)?(?:🚩\s*)?(?:L\s*\d+\s*[–-]\s*)?/u;

// starten av innholdet: første ordentlige tekst i elementet (uten filmer/bilder/korte biter), høyst ~220 tegn.
// Ingen KI – bare det læreren skrev øverst. Regex i stedet for DOM, så samme kode virker i testen (Node).
var ENT_FLYT = {nbsp: " ", amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", laquo: "«", raquo: "»", ndash: "–", mdash: "—", hellip: "…", aring: "å", Aring: "Å", oslash: "ø", Oslash: "Ø", aelig: "æ", AElig: "Æ"};
function tilTekst(html) {   // HTML → ren tekst, én linje per avsnitt/punkt
  return String(html)
    .replace(/<(script|style|iframe|object|video|audio|figure|table)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<\/?(p|div|h[1-6]|li|ul|ol|br|tr|td|section|article|blockquote)\b[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&(#\d+|#x[0-9a-f]+|\w+);/gi, (m, k) => k[0] === "#" ? String.fromCodePoint(k[1].toLowerCase() === "x" ? parseInt(k.slice(2), 16) : +k.slice(1)) : ENT_FLYT[k] ?? m);
}
var kutt = ut => ut.length > 220 ? ut.slice(0, 217).replace(/\s+\S*$/, "") + " …" : ut;
// fast bruksanvisning (særlig i New Quiz-introer) som ikke sier noe om innholdet – fjernes setning for setning
var FAST_FLYT = /(Når du kommer tilbake til denne siden,? (skal|må) du klikke( på)? Neste[^.!]*[.!]?|Klikk på Start for å komme til oppgavene[.!]?|Dette er en innleveringsoppgave[.!]?)/gi;
function startTekst(html) {
  if (!html) return "";
  const h = String(html);
  // har siden et leksjonssammendrag («I denne leksjonen har du jobbet med:» + punktliste), brukes BARE punktlista:
  // den beskriver siden best, og teksten rundt (presentasjon av elevfilmer med elevnavn på «Siste side») tas ikke med.
  // Tom punktliste (siden er under arbeid) → ingen tekst.
  const hi = h.search(/I denne leksjonen har du jobbet med/i);
  if (hi >= 0) {
    const liste = (h.slice(hi).match(/<(ul|ol)\b[\s\S]*?<\/\1>/i) || [""])[0];
    const pkt = [...liste.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/gi)].map(m => tilTekst(m[1]).replace(/\s+/g, " ").trim()).filter(Boolean);
    return pkt.length ? kutt("Jobbet med: " + pkt.join(" · ")) : "";
  }
  const biter = tilTekst(h).split("\n").map(x => x.replace(/\s+/g, " ").trim())
    .map(x => x.replace(FAST_FLYT, " ").replace(/\s+/g, " ").trim())
    .filter(x => x.length >= 30 && !/^(se|klikk|trykk|trykk på|lytt|her)\b/i.test(x));
  let ut = "";
  for (const x of biter) { ut = ut ? ut + " " + x : x; if (ut.length >= 120) break; }
  return kutt(ut);
}

// fakta om innholdet (merker under teksten): hvor mye tekst, og hva som ligger i elementet. Ingen KI, bare telling i HTML-en.
var LENKE_NAVN = [[/salaby/, "Salaby"], [/nrk\.no/, "NRK"], [/fagbokforlaget/, "Fagbokforlaget"], [/snl\.no/, "SNL"], [/lexin/, "Lexin"],
  [/ordbokene|naob|ordbok/, "ordbok"], [/wikipedia/, "Wikipedia"], [/nysgjerrigper/, "Nysgjerrigper"], [/clio/, "Clio"], [/campus\.inkrement/, "Campus"]];
// overskrifter som står på mange sider og ikke sier noe om akkurat dette elementet
var MAL_OVERSKRIFT = /^(læringsmål|oppsummering|innhold|bra jobba|har du (spørsmål|nådd)|nå (har|er) du kommet til siste|leksjon \d+|i denne leksjonen|les tilbakemeld)/i;
function innholdsFakta(html, tittel) {
  const h = String(html || ""), f = [];
  const tekst = tilTekst(h).replace(/\s+/g, " ").trim();
  const ord = tekst ? tekst.split(" ").filter(w => /\p{L}/u.test(w)).length : 0;
  if (ord >= 20) f.push("≈ " + (ord < 100 ? Math.round(ord / 10) * 10 : Math.round(ord / 50) * 50) + " ord");
  const iframes = [...h.matchAll(/<iframe\b[^>]*\bsrc="([^"]+)"/gi)].map(m => decodeURIComponent(m[1].replace(/&amp;/g, "&")));
  const tell = re => iframes.filter(x => re.test(x)).length;
  const film = tell(/instructuremedia|youtube|vimeo|nrk\.no/) + (h.match(/<video\b|data-media-type="video"/gi) || []).length;
  const lyd = (h.match(/<audio\b|data-media-type="audio"|href="[^"]+\.(mp3|m4a|wav)"/gi) || []).length;
  const h5p = tell(/h5p/), kahoot = tell(/kahoot/) + (/kahoot\.it\/challenge|kahoot\.it\/\?pin|challenge-pin/i.test(h) && !tell(/kahoot/) ? 1 : 0);
  const genially = tell(/genial/), bilder = (h.match(/<img\b(?![^>]*(emoji|data-mce-placeholder))/gi) || []).length;
  const filer = (h.match(/<a\b[^>]*data-api-returntype="File"/gi) || []).length;   // bare lenker til filer, ikke innsatte bilder
  if (film) f.push("🎬 " + (film > 1 ? film + " filmer" : "film"));
  if (lyd) f.push("🎧 " + (lyd > 1 ? lyd + " lydfiler" : "lyd"));
  if (h5p) f.push("🧩 H5P" + (h5p > 1 ? " ×" + h5p : ""));
  if (kahoot) f.push("🎮 Kahoot");
  if (genially) f.push("✨ Genially");
  if (bilder) f.push("🖼 " + (bilder > 1 ? bilder + " bilder" : "bilde"));
  if (filer) f.push("📎 " + (filer > 1 ? filer + " filer" : "fil"));
  const ut = new Set();
  for (const m of h.matchAll(/<a\b[^>]*href="(https?:\/\/[^"]+)"/gi)) {
    const d = (m[1].match(/^https?:\/\/([^/]+)/) || [])[1] || "";
    if (/instructure|h5p\.com|kahoot/.test(d)) continue;
    ut.add((LENKE_NAVN.find(([re]) => re.test(d)) || [0, "lenke ut"])[1]);
  }
  if (ut.size) f.push("🔗 " + [...ut].slice(0, 3).join(", ") + (ut.size > 3 ? " …" : ""));
  // stikkord: mellomoverskriftene, uten maloverskrifter og uten selve tittelen
  const ren = x => x.replace(/[^\p{L}\p{N} ]/gu, " ").replace(/\s+/g, " ").trim().toLowerCase();
  const st = [];
  // sider med leksjonssammendrag («Siste side») får ingen stikkord: overskriftene der presenterer elevfilmer med elevnavn
  if (/I denne leksjonen har du jobbet med/i.test(h)) return { f, st };
  for (const m of h.matchAll(/<h[2-5]\b[^>]*>([\s\S]*?)<\/h[2-5]>/gi)) {
    const x = tilTekst(m[1]).replace(/\s+/g, " ").trim().replace(/[:.]$/, "");
    const r = ren(x);
    if (r.length < 3 || MAL_OVERSKRIFT.test(r) || /hilse|presentasjonsfilm|får du møte|møter du/.test(r) || r === ren(tittel || "") || st.some(y => ren(y) === r)) continue;
    st.push(x.length > 40 ? x.slice(0, 38).replace(/\s+\S*$/, "") + " …" : x);
  }
  return { f, st: st.slice(0, 5) };
}
// leveringsmåte for oppgaver/vurderte diskusjoner/quizer (fra Canvas-feltene, ikke fra teksten)
var LEVER = { online_text_entry: "lever tekst", online_upload: "lever fil", media_recording: "lever opptak", online_url: "lever lenke",
  discussion_topic: "skriv innlegg", on_paper: "på papir", none: "ingen innlevering", online_quiz: "quiz" };
function leverFakta(a) {
  if (!a) return [];
  const f = [];
  if (a.is_quiz_lti_assignment || (a.submission_types || []).includes("external_tool")) f.push("📝 New Quiz");
  else { const l = (a.submission_types || []).map(x => LEVER[x]).filter(Boolean); if (l.length) f.push("✍️ " + l.join(" / ")); }
  if (a.points_possible > 0) f.push(a.points_possible + " poeng");
  return f;
}

// New Quiz-spørsmål: antall, typer og om læreren må rette (skrive / last opp fil) eller quizen er selvrettende
var NQ_TYPE = { essay: "skrive", "file-upload": "last opp fil", "rich-fill-blank": "fyll inn", "fill-blank": "fyll inn", choice: "flervalg",
  "multi-answer": "flervalg", "true-false": "sant/usant", matching: "koble", ordering: "rekkefølge", categorization: "sortere",
  numeric: "tall", formula: "tall", "hot-spot": "pek i bilde" };
function nqFakta(typer) {
  if (!typer.length) return ["📝 New Quiz (ingen spørsmål)"];
  const n = {};
  for (const t of typer) { const x = NQ_TYPE[t] || "annet"; n[x] = (n[x] || 0) + 1; }
  const del = Object.entries(n).sort((a, b) => b[1] - a[1]).map(([x, k]) => (k > 1 ? k + " " : "") + x).join(", ");
  const larer = typer.some(t => t === "essay" || t === "file-upload");
  return ["📝 New Quiz · " + typer.length + (typer.length === 1 ? " spørsmål" : " spørsmål") + ": " + del, larer ? "✍️ læreren retter" : "✔ selvrettende"];
}

async function samleFlyt(kurs, hentJson, framdrift) {
  framdrift = framdrift || (() => {});
  const alle = async sti => {
    let ut = [], url = sti;
    while (url) {
      const { data, neste } = await hentJson(url);
      ut = ut.concat(Array.isArray(data) ? data : [data]);
      url = neste;
    }
    return ut;
  };
  const en = async sti => (await hentJson(sti)).data;

  framdrift("Leser kurs og tagger …");
  const kursinfo = await en(`/api/v1/courses/${kurs}`);
  // tagger: gruppe-id → [spor, område]; område-ikonet står i navnet på tag-settet (kategorien), spor-ikonet i taggen
  const grupper = await alle(`/api/v1/courses/${kurs}/groups?collaboration_state=non_collaborative&per_page=100`);
  const kat = {};
  for (const id of [...new Set(grupper.map(g => g.group_category_id))]) kat[id] = (await en(`/api/v1/group_categories/${id}`)).name || "";
  const GRUPPE = {};
  for (const g of grupper) {
    const o = OMRAADER.find(i => (kat[g.group_category_id] || "").includes(i));
    const sp = Object.keys(SPOR_IKON).find(i => (g.name || "").includes(i));
    if (o && sp) GRUPPE[g.id] = [SPOR_IKON[sp], o];
  }

  framdrift("Leser oppgaver …");
  const oppg = {};
  for (const a of await alle(`/api/v1/courses/${kurs}/assignments?include[]=overrides&per_page=100`)) oppg[String(a.id)] = a;
  const quizTilOppg = {}, diskTilOppg = {};
  for (const a of Object.values(oppg)) {
    if (a.quiz_id) quizTilOppg[String(a.quiz_id)] = String(a.id);
    if (a.discussion_topic && a.discussion_topic.id) diskTilOppg[String(a.discussion_topic.id)] = String(a.id);
  }

  framdrift("Leser innholdet i sider, quizer og diskusjoner …");
  const sider = {}, quizer = {}, disk = {};
  for (const x of await alle(`/api/v1/courses/${kurs}/pages?include[]=body&per_page=100`)) sider[x.url] = x;
  try { for (const x of await alle(`/api/v1/courses/${kurs}/quizzes?per_page=100`)) quizer[String(x.id)] = x; } catch (e) { /* klassiske quizer slått av – ikke kritisk */ }
  for (const x of await alle(`/api/v1/courses/${kurs}/discussion_topics?per_page=100`)) disk[String(x.id)] = x;
  // tekst + fakta per modulelement
  const innhold = (it, tittel) => {
    const cid = String(it.content_id);
    if (it.type === "Page") { const x = sider[it.page_url] || {}; return { k: startTekst(x.body), ...innholdsFakta(x.body, tittel) }; }
    if (it.type === "Quiz") {
      const x = quizer[cid] || {}, r = innholdsFakta(x.description, tittel);
      if (x.question_count) r.f.unshift("❓ " + x.question_count + " spørsmål");
      if (x.points_possible > 0) r.f.push(x.points_possible + " poeng");
      return { k: startTekst(x.description), ...r };
    }
    if (it.type === "Discussion") {
      const x = disk[cid] || {}, r = innholdsFakta(x.message, tittel);
      r.f.push(...(x.assignment_id ? leverFakta(oppg[String(x.assignment_id)]) : ["💬 skriv innlegg"]));
      return { k: startTekst(x.message), ...r };
    }
    const a = oppg[cid], q = a && nq[String(a.id)];
    if (q) {   // New Quiz: tekst og fakta fra introboksen, pluss spørsmålene
      const r = innholdsFakta(q.intro, tittel);
      r.f.unshift(...nqFakta(q.typer));
      if (a.points_possible > 0) r.f.push(a.points_possible + " poeng");
      return { k: startTekst(q.intro) || startTekst(a.description), ...r };
    }
    const r = innholdsFakta(a && a.description, tittel);
    r.f.push(...leverFakta(a));
    return { k: startTekst(a && a.description), ...r };
  };

  framdrift("Leser moduler …");
  const moduler = (await alle(`/api/v1/courses/${kurs}/modules?per_page=100`)).slice(0, 15); // leksjonene = de 15 første
  const lister = [];
  for (const m of moduler) lister.push((await alle(`/api/v1/courses/${kurs}/modules/${m.id}/items?per_page=100`)).filter(it => TYPE_FLYT[it.type]));

  // tildeling per element: { synligBareForTildelte, overrides }
  const tildeling = async it => {
    const cid = String(it.content_id);
    const fraOppg = id => ({ bare: !!oppg[id].only_visible_to_overrides, ov: oppg[id].overrides || [] });
    if (it.type === "Assignment" && oppg[cid]) return fraOppg(cid);
    if (it.type === "Quiz" && quizTilOppg[cid]) return fraOppg(quizTilOppg[cid]);
    if (it.type === "Discussion" && diskTilOppg[cid]) return fraOppg(diskTilOppg[cid]);
    let dd = null;
    if (it.type === "Discussion") dd = await en(`/api/v1/courses/${kurs}/discussion_topics/${cid}/date_details?per_page=100`);
    if (it.type === "Page") dd = await en(`/api/v1/courses/${kurs}/pages/${encodeURIComponent(it.page_url)}/date_details?per_page=100`);
    if (!dd) return { bare: false, ov: [] };
    return { bare: !!dd.only_visible_to_overrides, ov: dd.overrides || [] };
  };

  // sider og uvurderte diskusjoner må leses én og én: høyst 5 samtidig (ellers 429/502 fra Canvas)
  const jobber = [], nq = {};
  lister.forEach((liste, i) => liste.forEach((it, j) => jobber.push([i, j, it])));
  const res = lister.map(l => l.map(() => null));
  let ferdig = 0, nr = 0;
  const arbeider = async () => {
    while (nr < jobber.length) {
      const [i, j, it] = jobber[nr++];
      try { res[i][j] = await tildeling(it); } catch (e) { res[i][j] = { feil: String(e.status || e.message || e) }; }
      // New Quiz: introteksten og spørsmålene ligger i New Quizzes-tjenesten, ikke i oppgavens beskrivelse.
      // Feiler lesingen, står bare «📝 New Quiz» som før (ikke kritisk for flytskjemaet).
      const a = it.type === "Assignment" && oppg[String(it.content_id)];
      if (a && (a.is_quiz_lti_assignment || (a.submission_types || []).includes("external_tool"))) {
        try {
          const [q, items] = await Promise.all([en(`/api/quiz/v1/courses/${kurs}/quizzes/${a.id}`), alle(`/api/quiz/v1/courses/${kurs}/quizzes/${a.id}/items?per_page=100`)]);
          nq[String(a.id)] = { intro: q && q.instructions || "", typer: items.filter(x => x.entry_type === "Item").map(x => (x.entry || {}).interaction_type_slug || "") };
        } catch (e) { /* ikke tilgang / ingen New Quizzes */ }
      }
      framdrift(`Leser tildelinger … ${++ferdig} av ${jobber.length}`);
    }
  };
  await Promise.all(Array.from({ length: 5 }, arbeider));

  const leksjoner = moduler.map((m, i) => {
    const nrM = (m.name || "").match(/^\s*(?:L(?:eksjon)?\s*)(\d+)/i);
    const L = nrM ? Number(nrM[1]) : i + 1;
    const tema = (m.name || "").replace(/^\s*(?:L(?:eksjon)?\s*\d+\s*[:.–-]?\s*)/i, "").trim();   // bare «Leksjon 16» gir tomt tema (nummeret står alt i overskriften)
    const e = lister[i].map((it, j) => {
      const t = it.title || "", r = res[i][j];
      const el = { t: t.replace(PREFIKS_FLYT, "").trim() || t, u: it.html_url || "", type: TYPE_FLYT[it.type], s: "A", o: "",
        todo: t.includes("🛠️"), upub: it.published === false, endr: [], ingen: false };
      Object.assign(el, innhold(it, el.t));
      if (!r || r.feil) { el.endr.push("tildelingen kunne ikke leses" + (r && r.feil ? ` (${r.feil})` : "")); el.ulest = true; return el; }
      const tg = [], navneliste = [], seksjon = [];
      for (const o of r.ov) {
        if (o.context_module_id) continue;                    // arvet fra modulen – hører ikke til elementet
        if (o.group_id && GRUPPE[o.group_id]) { tg.push(GRUPPE[o.group_id]); continue; }
        const fr = String(o.title || "").match(/DTA-frys g(\d+)/);
        if (fr && GRUPPE[fr[1]]) { tg.push(GRUPPE[fr[1]]); continue; }
        if (o.course_section_id) seksjon.push(o);
        else if (o.student_ids) navneliste.push(o);
      }
      const unike = [...new Set(tg.map(x => x.join("")))].map(k => [k[0], k.slice(1)]);
      if (unike.length === 1) { el.s = unike[0][0]; el.o = unike[0][1]; }
      else if (unike.length > 1) el.endr.push("flere tagger: " + unike.map(x => x[1] + (x[0] === "F" ? "🔷" : "🟦")).join(", "));
      if (unike.length && !r.bare) { el.s = "A"; el.o = ""; el.endr.push("har tag, men er synlig for alle"); }
      if (r.bare && !unike.length && seksjon.length) el.endr.push("tildelt seksjon, ikke tag");
      else if (r.bare && !unike.length) {
        // ingen tag og ikke synlig for alle: tildelt ingen eller bare enkeltelever – en elev med tag-sett ser det ikke
        el.ingen = true;
        const ik = t.match(/^\s*([🔷🟦])\s*(👀|📝|📚|💬)/u);
        if (ik) { el.s = SPOR_IKON[ik[1]]; el.o = ik[2]; }
        el.endr.push(navneliste.length ? "bare enkeltelever (navneliste)" : "tildelt ingen");
      }
      // tittelikonet skal stemme med taggen (koden setter det); avvik vises, men taggen er fasit
      const ik = t.match(/^\s*([🔷🟦])\s*(👀|📝|📚|💬)/u);
      if (unike.length === 1 && r.bare && (!ik || SPOR_IKON[ik[1]] !== el.s || ik[2] !== el.o)) el.endr.push("tittelikonet stemmer ikke med taggen");
      if (!unike.length && !r.bare && ik) el.endr.push("har spor-ikon, men ingen tag");
      return el;
    });
    return { L, tema, e };
  });
  const naa = new Date();
  const p2 = n => String(n).padStart(2, "0");
  return { kurs: Number(kurs), navn: kursinfo.name || "", lest: `${p2(naa.getDate())}.${p2(naa.getMonth() + 1)}.${naa.getFullYear()} kl. ${p2(naa.getHours())}:${p2(naa.getMinutes())}`,
    tagger: Object.keys(GRUPPE).length, leksjoner };
}

if (typeof module !== "undefined" && module.exports) module.exports = { samleFlyt };

// ---------- i Canvas-fanen (utvidelsen) ----------
if (typeof chrome !== "undefined" && chrome.runtime && chrome.runtime.id && typeof window !== "undefined") (async () => {
  if (window.__flytLeser) return;
  window.__flytLeser = true;
  const kurs = (location.pathname.match(/^\/courses\/(\d+)/) || [])[1];
  const boks = document.createElement("div");
  boks.setAttribute("role", "status");
  boks.style.cssText = "position:fixed;top:12px;right:12px;z-index:2147483647;background:#1d2528;color:#fff;font:14px/1.4 system-ui,sans-serif;" +
    "padding:10px 14px;border-radius:10px;box-shadow:0 4px 16px rgba(0,0,0,.25);max-width:340px";
  document.body.appendChild(boks);
  const vis = t => { boks.textContent = "Flytskjema: " + t; };
  const hentJson = async url => {
    for (let forsok = 0; ; forsok++) {
      let r;
      try { r = await fetch(url, { credentials: "same-origin", headers: { Accept: "application/json" } }); }
      catch (e) { if (forsok < 2) { await new Promise(z => setTimeout(z, 800 * (forsok + 1))); continue; } throw e; }
      if ([429, 502, 503, 504].includes(r.status) && forsok < 3) { await new Promise(z => setTimeout(z, 1000 * (forsok + 1))); continue; }
      if (!r.ok) { const f = new Error("HTTP " + r.status); f.status = r.status; throw f; }
      const tekst = (await r.text()).replace(/^while\(1\);/, "");
      const lenke = r.headers.get("Link") || "";
      const neste = (lenke.split(",").find(d => d.includes('rel="next"')) || "").match(/<([^>]+)>/);
      return { data: JSON.parse(tekst), neste: neste ? neste[1] : null };
    }
  };
  try {
    const data = await samleFlyt(kurs, hentJson, vis);
    const key = "flyt_" + kurs + "_" + Date.now();
    const gamle = Object.keys(await chrome.storage.local.get(null)).filter(k => k.startsWith("flyt_"));
    if (gamle.length) await chrome.storage.local.remove(gamle);       // bare siste lesing beholdes
    await chrome.storage.local.set({ [key]: data });
    vis("ferdig – åpner flytskjemaet.");
    chrome.runtime.sendMessage({ type: "aapne", key });
    setTimeout(() => boks.remove(), 2500);
  } catch (e) {
    vis(e.status === 401 || e.status === 403
      ? "Du har ikke tilgang til tildelingene i dette kurset. Flytskjemaet er bare for lærere."
      : "Lesingen stoppet (" + (e.message || e) + "). Prøv igjen.");
    boks.style.background = "#9a2b0a";
    setTimeout(() => boks.remove(), 10000);
  } finally {
    window.__flytLeser = false;
  }
})();
