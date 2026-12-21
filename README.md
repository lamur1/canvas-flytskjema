# Flytskjema for tag-sett (Chrome-utvidelse)

Viser hvordan elever med ulike tag-sett går gjennom leksjonene i et Canvas-kurs: felles innhold, sporene 🔷 F og 🟦 O
i hvert område (👀 Lesing, 📝 Skriving, 📚 Lærestoff, 💬 Muntlig), og hvilke elementer en elev med et valgt tag-sett møter.
Laget for Globalskolen.

## Trygt å bruke
- **Bare lesing.** Utvidelsen henter bare data fra Canvas med din egen innlogging. Ingenting skrives eller endres i Canvas.
- **Ingen elevdata.** Elevlister, svar og karakterer verken lagres eller vises. Flytskjemaet bygger bare på innholdet i
  kurset: moduler, titler, tagger og tekst.
- **Lagres bare i nettleseren din.** Det siste flytskjemaet blir liggende i Chromes lager for utvidelsen til du lager et
  nytt eller fjerner utvidelsen. Ingenting sendes noe sted.
- **Bare for lærere.** Elever har ikke tilgang til tildelingene; utvidelsen sier da fra.

## Installere
1. Last ned: grønn **Code**-knapp øverst på denne siden → **Download ZIP**. Pakk ut zip-fila (dobbeltklikk).
2. Åpne `chrome://extensions` i Chrome og slå på **Utviklermodus** (øverst til høyre).
3. **Last inn upakket** → velg den utpakkede mappen (den som inneholder `manifest.json`).
4. Fest utvidelsen: puslespillbrikken i verktøylinjen → nålen ved «Flytskjema for tag-sett».

Ny versjon: last ned og pakk ut på nytt over den gamle mappen, og klikk på den runde pilen ved utvidelsen i
`chrome://extensions`. Virker i Chrome på PC og Mac (ikke iPad).

## Bruke
1. Gå til et kurs i Canvas (hvilken som helst side i kurset).
2. Klikk på ikonet. Vinduet viser hvilket kurs som leses (navn, kursnummer, live/beta).
3. Klikk **▶ Generer flytskjema**. En boks øverst til høyre i Canvas viser framdriften (20–30 sekunder).
4. Flytskjemaet åpnes i en ny fane.

I flytskjemaet:
- Velg tag-sett per område, eller klikk på en rad i **Sammenlign alle 16 tag-sett**. Den oransje streken er elevens vei.
- **Vis alt** viser alle elementer uten vei.
- **Vis innhold** (på som standard): starten av teksten i elementet, stikkord (↳ mellomoverskriftene) og fakta-merker:
  ≈ antall ord, 🎬 film, 🎧 lyd, 🧩 H5P, 🎮 Kahoot, ✨ Genially, 🖼 bilder, 📎 filer, 🔗 lenker ut, leveringsmåte og poeng.
  For New Quiz: introteksten, antall spørsmål og typer, og om læreren retter eller quizen er selvrettende.
  Teksten er lærerens egen tekst øverst i elementet – ingen KI.
- **Regn med upubliserte** (på som standard): ta bort haken for å se bare det elevene ser nå.
- ⚠ på en boks: noe stemmer ikke, f.eks. tag på et element som er synlig for alle, flere tagger, eller tittelikon som ikke
  stemmer med taggen. Taggen er fasit, ikke tittelikonet.

Leser de 15 første modulene (leksjonene) og sider, oppgaver, quizer og diskusjoner i dem; filer, lenker og overskrifter
i modulene er ikke med.

## Filer
- `ikon/` – ikonet (mini-flytskjema) i 16/32/48/128 px; `ikon/lag_ikon.py` tegner det på nytt (Python + Pillow)
- `manifest.json` – utvidelsen (Manifest V3; rettigheter: `activeTab`, `scripting`, `storage` – ingen faste nettstedstilganger)
- `popup.html`, `popup.js`, `popup.css` – vinduet fra ikonet: forklaring, kurs, start-knapp
- `les.js` – leser kurset (kjøres i Canvas-fanen)
- `bg.js` – åpner flytskjemaet når lesingen er ferdig
- `flyt.html`, `flyt.js`, `flyt.css` – flytskjemaet

Versjon: `ÅÅÅÅ.M.D.TTMM` (dato og klokkeslett).
