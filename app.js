// app.js – verbindet Daten, Logik und Oberfläche.
// Aufbau: Zustand (state) → render*-Funktionen zeichnen die Oberfläche neu
//         → Event-Handler ändern den Zustand und rufen render* erneut auf.

// webseite : https://fthomis.github.io/was-koche-ich/

import { AUFWAND, ANZAHL_VORSCHLAEGE, SPERRFRIST_TAGE } from "./config.js";
import { STARTGERICHTE, STARTLISTE_VERSION } from "./data.js";
import { laden, speichern, exportieren, importieren } from "./storage.js";
import {
  erstelleVorschlaege, ziehErsatz, filterGerichte, datumAlsTag, zuletztText, neueId, startlisteUebernehmen,
} from "./logic.js";

// ---------- Zustand ----------

/**
 * Gerichte beim Start laden:
 * - noch nichts gespeichert → Startliste aus data.js
 * - gespeicherte Startliste älter als data.js → Änderungen übernehmen
 * Einträge ohne Namen (leere Platzhalter in data.js) werden ignoriert.
 */
function gerichteLaden() {
  const gespeichert = laden();
  let gerichte = gespeichert?.gerichte ?? structuredClone(STARTGERICHTE);
  if (gespeichert && (gespeichert.startVersion ?? 1) < STARTLISTE_VERSION) {
    gerichte = startlisteUebernehmen(gerichte, STARTGERICHTE);
  }
  return gerichte.filter((g) => g.name?.trim());
}

const state = {
  gerichte: gerichteLaden(),
  filter: { aufwand: AUFWAND.map((a) => a.id) }, // Mehrfachauswahl; anfangs alles gewählt
  vorschlaege: [], // gezogene Gerichte (Objekte, gleiche Referenzen wie in state.gerichte)
  gewaehltId: null, // id des Gerichts, das heute gekocht wird
  gezogen: false, // wurde schon einmal gezogen? (für den Leerzustand-Text)
  bearbeiteId: null, // id im Dialog, null = neues Gericht
  suche: "",
};

const FILTERGRUPPEN = [
  { feld: "aufwand", titel: "Wie viel Zeit hast du?", hinweis: "mehrere möglich", optionen: AUFWAND },
];

const bewegungReduziert = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- Hilfsfunktionen ----------

const $ = (sel) => document.querySelector(sel);

/** Schützt vor HTML-Injection, wenn Benutzertext in innerHTML landet. */
function esc(text) {
  return String(text ?? "").replace(/[&<>"']/g, (z) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[z]
  );
}

const label = (liste, id) => liste.find((o) => o.id === id)?.label ?? id;

function speichernUndPruefen() {
  if (!speichern({ gerichte: state.gerichte, startVersion: STARTLISTE_VERSION })) {
    melde("Speichern hat nicht geklappt. Lade sicherheitshalber ein Backup herunter.");
  }
}

let meldungTimer;
/** Kurze Meldung unten; optional mit Knopf (z.B. «Rückgängig»). */
function melde(text, aktion = null) {
  const box = $("#meldung");
  const knopf = $("#meldung-aktion");
  $("#meldung-text").textContent = text;
  knopf.hidden = !aktion;
  if (aktion) {
    knopf.textContent = aktion.text;
    knopf.onclick = () => {
      aktion.ausfuehren();
      box.hidden = true;
    };
  }
  box.hidden = false;
  clearTimeout(meldungTimer);
  meldungTimer = setTimeout(() => (box.hidden = true), aktion ? 6000 : 2500);
}

// ---------- Rendern ----------

function renderFilter() {
  // Checkboxen: mehrere Stufen gleichzeitig wählbar. Nichts gewählt = alles.
  $("#filter").innerHTML = FILTERGRUPPEN.map(
    ({ feld, titel, hinweis, optionen }) => `
    <fieldset>
      <legend>${titel} ${hinweis ? `<small>${hinweis}</small>` : ""}</legend>
      <div class="chips">
      ${optionen
        .map(
          (o) => `
        <label class="chip">
          <input type="checkbox" name="${feld}" value="${o.id}" ${state.filter[feld].includes(o.id) ? "checked" : ""}>
          <span>${esc(o.label)}</span>
        </label>`
        )
        .join("")}
      </div>
    </fieldset>`
  ).join("");
}

/** Eine ausgelegte Karteikarte. */
function karteHtml(g, i) {
  const gewaehlt = state.gewaehltId === g.id;
  return `
    <article class="karte${gewaehlt ? " gewaehlt" : ""}" data-index="${i}" style="--i: ${i}">
      <p class="karte-tag">${esc(label(AUFWAND, g.aufwand))}</p>
      <h2 class="karte-name">${esc(g.name)}</h2>
      ${g.notiz ? `<p class="karte-notiz">${esc(g.notiz)}</p>` : ""}
      ${
        gewaehlt
          ? `<p class="karte-bestaetigung">Heute auf dem Tisch. Wird ${SPERRFRIST_TAGE} Tage lang nicht mehr vorgeschlagen.</p>`
          : `<p class="karte-zuletzt">${zuletztText(g.zuletztGekocht, new Date())}</p>
      <div class="karte-knoepfe">
        <button type="button" class="btn" data-aktion="waehlen">Das koche ich</button>
        <button type="button" class="btn-text" data-aktion="ersetzen">Andere Karte</button>
      </div>`
      }
    </article>`;
}

/** Text auf dem Stapel: wie viele Gerichte zum Filter passen. */
function renderDeck() {
  const n = filterGerichte(state.gerichte, state.filter).length;
  $("#deck-titel").textContent = state.gezogen ? "Neu ziehen" : "Karten ziehen";
  $("#deck-info").textContent = n === 1 ? "1 passendes Gericht" : `${n} passende Gerichte`;
  $("#btn-vorschlagen").classList.toggle("leer", n === 0);
}

/**
 * Lässt die Karten vom Stapel an ihren Platz fliegen (FLIP-Prinzip):
 * Für jede Karte wird der Abstand zwischen Stapel und Zielposition gemessen,
 * als CSS-Variable gesetzt, und die CSS-Animation startet dort.
 */
function austeilen() {
  const deck = $(".deck-oben").getBoundingClientRect();
  for (const karte of document.querySelectorAll("#auswahl .karte")) {
    const ziel = karte.getBoundingClientRect();
    karte.style.setProperty("--von-x", `${deck.left + deck.width / 2 - (ziel.left + ziel.width / 2)}px`);
    karte.style.setProperty("--von-y", `${deck.top + deck.height / 2 - (ziel.top + ziel.height / 2)}px`);
  }
  const auswahl = $("#auswahl");
  auswahl.classList.remove("austeilen");
  void auswahl.offsetWidth; // Reflow erzwingen, damit die Animation neu startet
  auswahl.classList.add("austeilen");
}

function renderAuswahl({ austeilen: animieren = false } = {}) {
  const auswahl = $("#auswahl");
  renderDeck();

  if (state.vorschlaege.length === 0) {
    auswahl.innerHTML = `
      <p class="auswahl-hinweis">${
          state.gezogen
            ? "Keine passenden Gerichte. Wähle oben mehr Zeitstufen an."
            : "Tippe auf den Stapel, dann liegen drei Vorschläge vor dir."
        }</p>`;
    return;
  }

  // Nach der Wahl nur noch die gewählte Karte zeigen
  const sichtbar = state.gewaehltId
    ? state.vorschlaege.filter((g) => g.id === state.gewaehltId)
    : state.vorschlaege;
  auswahl.innerHTML = sichtbar.map((g) => karteHtml(g, state.vorschlaege.indexOf(g))).join("");

  auswahl.classList.remove("austeilen");
  if (animieren && !bewegungReduziert()) austeilen();
}

function renderGerichteliste() {
  const s = state.suche.trim().toLowerCase();
  const liste = state.gerichte
    .filter((g) => g.name.toLowerCase().includes(s))
    .sort((a, b) => a.name.localeCompare(b.name, "de-CH"));

  const total = state.gerichte.length;
  $("#anzahl-gerichte").textContent = total === 1 ? "1 Gericht in der Kartei" : `${total} Gerichte in der Kartei`;

  $("#gerichteliste").innerHTML =
    liste
      .map(
        (g) => `
    <li>
      <button type="button" class="kartei-eintrag" data-id="${esc(g.id)}">
        <span class="kartei-name">${esc(g.name)}</span>
        <span class="kartei-info">${esc(label(AUFWAND, g.aufwand))}</span>
        <span class="kartei-info">${zuletztText(g.zuletztGekocht, new Date())}</span>
      </button>
    </li>`
      )
      .join("") ||
    `<li class="hinweis">${total === 0 ? "Noch keine Gerichte. Füge das erste hinzu." : "Kein Gericht mit diesem Namen."}</li>`;
}

function zeigeAnsicht(name) {
  for (const sektion of document.querySelectorAll(".ansicht")) {
    sektion.hidden = sektion.id !== `ansicht-${name}`;
  }
  for (const tab of document.querySelectorAll(".tabs button")) {
    tab.classList.toggle("aktiv", tab.dataset.ansicht === name);
  }
  $("#meldung").hidden = true;
  if (name === "gerichte") renderGerichteliste();
  if (name === "vorschlaege") renderAuswahl();
  window.scrollTo(0, 0);
}

// ---------- Aktionen: Karten ----------

function kartenZiehen() {
  state.vorschlaege = erstelleVorschlaege(
    state.gerichte, state.filter, new Date(), ANZAHL_VORSCHLAEGE, SPERRFRIST_TAGE
  );
  state.gewaehltId = null;
  state.gezogen = true;
  renderAuswahl({ austeilen: true });
}

function andereKarte(index) {
  const ids = state.vorschlaege.map((g) => g.id);
  const ersatz = ziehErsatz(state.gerichte, state.filter, ids, new Date(), SPERRFRIST_TAGE);
  if (!ersatz) return melde("Keine weiteren passenden Gerichte.");
  state.vorschlaege[index] = ersatz;
  renderAuswahl();
}

/** Gericht auswählen = heute gekocht; damit greift die Sperrfrist. */
function waehlen(index) {
  const gericht = state.vorschlaege[index];
  const vorher = gericht.zuletztGekocht;
  gericht.zuletztGekocht = datumAlsTag(new Date());
  state.gewaehltId = gericht.id;
  speichernUndPruefen();
  renderAuswahl();
  melde(`«${gericht.name}» gewählt. En Guete!`, {
    text: "Rückgängig",
    ausfuehren: () => {
      gericht.zuletztGekocht = vorher;
      state.gewaehltId = null;
      speichernUndPruefen();
      renderAuswahl();
    },
  });
}

// ---------- Aktionen: Gerichte verwalten ----------

function oeffneDialog(id = null) {
  state.bearbeiteId = id;
  const g = state.gerichte.find((x) => x.id === id) ?? {
    name: "", aufwand: AUFWAND[0].id, notiz: "",
  };
  const form = $("#form-gericht");
  form.name.value = g.name;
  form.aufwand.value = g.aufwand;
  form.notiz.value = g.notiz ?? "";
  $("#dialog-titel").textContent = id ? "Gericht bearbeiten" : "Neues Gericht";
  $("#btn-loeschen").hidden = !id;
  $("#dialog-gericht").showModal();
}

function dialogSpeichern() {
  const form = $("#form-gericht");
  const werte = {
    name: form.name.value.trim(),
    aufwand: form.aufwand.value,
    notiz: form.notiz.value.trim(),
  };
  if (!werte.name) return;

  if (state.bearbeiteId) {
    Object.assign(state.gerichte.find((g) => g.id === state.bearbeiteId), werte);
  } else {
    state.gerichte.push({ id: neueId(), ...werte, zuletztGekocht: null });
  }
  speichernUndPruefen();
  renderGerichteliste();
  renderDeck();
  melde(`«${werte.name}» gespeichert.`);
}

function dialogLoeschen() {
  const g = state.gerichte.find((x) => x.id === state.bearbeiteId);
  if (!g || !confirm(`«${g.name}» wirklich löschen?`)) return;
  state.gerichte = state.gerichte.filter((x) => x.id !== g.id);
  state.vorschlaege = state.vorschlaege.filter((x) => x.id !== g.id);
  if (state.gewaehltId === g.id) state.gewaehltId = null;
  speichernUndPruefen();
  $("#dialog-gericht").close();
  renderGerichteliste();
  renderDeck();
  melde(`«${g.name}» gelöscht.`);
}

// ---------- Initialisierung ----------

function fuelleSelect(select, optionen) {
  select.innerHTML = optionen.map((o) => `<option value="${o.id}">${esc(o.label)}</option>`).join("");
}

function init() {
  renderFilter();
  renderAuswahl();
  const form = $("#form-gericht");
  fuelleSelect(form.aufwand, AUFWAND);

  // Filter: alle angekreuzten Werte einer Gruppe als Array übernehmen
  $("#filter").addEventListener("change", (e) => {
    const feld = e.target.name;
    state.filter[feld] = [...document.querySelectorAll(`#filter input[name="${feld}"]:checked`)].map(
      (i) => i.value
    );
    renderDeck();
  });

  $("#btn-vorschlagen").addEventListener("click", kartenZiehen);
  $("#auswahl").addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-aktion]");
    if (!btn) return;
    const index = Number(btn.closest(".karte").dataset.index);
    if (btn.dataset.aktion === "waehlen") waehlen(index);
    if (btn.dataset.aktion === "ersetzen") andereKarte(index);
  });

  $(".tabs").addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-ansicht]");
    if (btn) zeigeAnsicht(btn.dataset.ansicht);
  });

  $("#btn-neu").addEventListener("click", () => oeffneDialog());
  $("#gerichteliste").addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-id]");
    if (btn) oeffneDialog(btn.dataset.id);
  });
  $("#suche").addEventListener("input", (e) => {
    state.suche = e.target.value;
    renderGerichteliste();
  });

  form.addEventListener("submit", dialogSpeichern);
  $("#btn-abbrechen").addEventListener("click", () => $("#dialog-gericht").close());
  $("#btn-loeschen").addEventListener("click", dialogLoeschen);

  $("#btn-export").addEventListener("click", () => exportieren({ gerichte: state.gerichte }));
  $("#import-datei").addEventListener("change", async (e) => {
    const datei = e.target.files[0];
    if (!datei) return;
    try {
      const daten = await importieren(datei);
      if (!confirm(`${daten.gerichte.length} Gerichte laden? Die aktuelle Liste wird ersetzt.`)) return;
      state.gerichte = daten.gerichte;
      state.gerichte = state.gerichte.filter((g) => g.name?.trim());
      state.vorschlaege = [];
      state.gewaehltId = null;
      speichernUndPruefen();
      renderAuswahl();
      melde("Backup wiederhergestellt.");
    } catch (fehler) {
      melde(`Import fehlgeschlagen: ${fehler.message}`);
    } finally {
      e.target.value = ""; // gleiche Datei erneut wählbar machen
    }
  });

  // Beim ersten Start bzw. nach einer neuen Startliste-Version speichern
  if ((laden()?.startVersion ?? 0) < STARTLISTE_VERSION) speichernUndPruefen();

  // Service Worker für Offline-Betrieb (nur über http(s)/localhost, nicht file://)
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
}

init();
