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
  { feld: "aufwand", titel: "Wie viel Zeit habe ich?", hinweis: "mehrere möglich", optionen: AUFWAND },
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

/** Farbiger Ampel-Punkt (grün/gelb/rot) für eine Aufwand-Stufe. */
function ampelHtml(aufwandId) {
  const stufe = AUFWAND.find((a) => a.id === aufwandId);
  return stufe ? `<span class="ampel ampel-${stufe.ampel}" aria-hidden="true"></span>` : "";
}

/** Aufwand als farbiges Etikett mit Ampel-Punkt, z.B. «● Schnell». */
function aufwandHtml(aufwandId) {
  const stufe = AUFWAND.find((a) => a.id === aufwandId);
  return `<span class="aufwand aufwand-${stufe?.ampel ?? "ohne"}">${ampelHtml(aufwandId)}${esc(label(AUFWAND, aufwandId))}</span>`;
}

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
        <label class="chip${o.ampel ? ` chip-${o.ampel}` : ""}">
          <input type="checkbox" name="${feld}" value="${o.id}" ${state.filter[feld].includes(o.id) ? "checked" : ""}>
          <span>${feld === "aufwand" ? ampelHtml(o.id) : ""}${esc(o.label)}</span>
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
      <p class="karte-tag">${aufwandHtml(g.aufwand)}</p>
      <h2 class="karte-name">${esc(g.name)}</h2>
      ${g.notiz ? `<p class="karte-notiz">${esc(g.notiz)}</p>` : ""}
      ${
        gewaehlt
          ? `<p class="karte-bestaetigung">Heute auf dem Tisch. Wird ${SPERRFRIST_TAGE} Tage lang nicht mehr vorgeschlagen.</p>`
          : `<p class="karte-zuletzt">${zuletztText(g.zuletztGekocht, new Date())}</p>
      <div class="karte-knoepfe">
        <button type="button" class="btn" data-aktion="waehlen">Das koche ich</button>
        <button type="button" class="btn-text" data-aktion="ersetzen">
          <span class="icon-neu" aria-hidden="true"></span>Andere Karte
        </button>
      </div>`
      }
    </article>`;
}

/** Text auf dem Stapel: wie viele Gerichte zum Filter passen. */
function renderDeck() {
  const n = filterGerichte(state.gerichte, state.filter).length;
  $("#deck-titel").textContent = `${ANZAHL_VORSCHLAEGE} Karten ziehen`;
  $("#deck-info").textContent = n === 1 ? "1 passendes Gericht" : `${n} passende Gerichte`;
  $("#btn-vorschlagen").classList.toggle("leer", n === 0);
}

/**
 * Lässt die Karten vom Stapel an ihren Platz fliegen (FLIP-Prinzip):
 * Für jede Karte wird der Abstand zwischen Stapel und Zielposition gemessen,
 * als CSS-Variable gesetzt, und die CSS-Animation startet dort.
 */
function abstandZumDeck(karte) {
  const deck = $(".deck-oben").getBoundingClientRect();
  const k = karte.getBoundingClientRect();
  karte.style.setProperty("--deck-x", `${deck.left + deck.width / 2 - (k.left + k.width / 2)}px`);
  karte.style.setProperty("--deck-y", `${deck.top + deck.height / 2 - (k.top + k.height / 2)}px`);
}

function austeilen() {
  document.querySelectorAll("#auswahl .karte").forEach(abstandZumDeck);
  const auswahl = $("#auswahl");
  auswahl.classList.remove("austeilen");
  void auswahl.offsetWidth; // Reflow erzwingen, damit die Animation neu startet
  auswahl.classList.add("austeilen");
}

/**
 * @param austeilen  alle Karten vom Stapel fliegen lassen
 * @param neuIndex   nur diese eine Karte vom Stapel nachziehen («Andere Karte»)
 */
function renderAuswahl({ austeilen: animieren = false, neuIndex = null } = {}) {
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
  if (bewegungReduziert()) return;
  if (animieren) austeilen();
  if (neuIndex !== null) {
    const karte = auswahl.querySelector(`.karte[data-index="${neuIndex}"]`);
    if (karte) {
      abstandZumDeck(karte);
      karte.classList.add("nachgezogen");
    }
  }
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
        <span class="kartei-info">${aufwandHtml(g.aufwand)}</span>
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

let karteInBewegung = false; // verhindert Doppelklicks während der Animation

/** Karte zurück auf den Stapel legen und eine neue nachziehen. */
function andereKarte(index) {
  if (karteInBewegung) return;
  const ids = state.vorschlaege.map((g) => g.id);
  const ersatz = ziehErsatz(state.gerichte, state.filter, ids, new Date(), SPERRFRIST_TAGE);
  if (!ersatz) return melde("Keine weiteren passenden Gerichte.");

  const tauschen = () => {
    state.vorschlaege[index] = ersatz;
    renderAuswahl({ neuIndex: index });
    karteInBewegung = false;
  };

  const karte = $(`#auswahl .karte[data-index="${index}"]`);
  if (!karte || bewegungReduziert()) return tauschen();

  karteInBewegung = true;
  abstandZumDeck(karte);
  karte.classList.add("zurueck");
  setTimeout(tauschen, 300); // Dauer = Animation «zurueck» in style.css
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

/** Setzt «zuletzt gekocht» bei allen Gerichten zurück (mit Rückgängig). */
function verlaufZuruecksetzen() {
  const gekocht = state.gerichte.filter((g) => g.zuletztGekocht);
  if (gekocht.length === 0) return melde("Es ist noch kein Gericht als gekocht notiert.");
  const text = gekocht.length === 1 ? "1 Gericht" : `${gekocht.length} Gerichte`;
  if (!confirm(`Gekocht-Verlauf für ${text} zurücksetzen?`)) return;

  const vorher = new Map(gekocht.map((g) => [g.id, g.zuletztGekocht]));
  const gewaehltVorher = state.gewaehltId;
  for (const g of gekocht) g.zuletztGekocht = null;
  state.gewaehltId = null;
  speichernUndPruefen();
  renderGerichteliste();
  renderAuswahl();
  melde("Verlauf zurückgesetzt.", {
    text: "Rückgängig",
    ausfuehren: () => {
      for (const g of state.gerichte) if (vorher.has(g.id)) g.zuletztGekocht = vorher.get(g.id);
      state.gewaehltId = gewaehltVorher;
      speichernUndPruefen();
      renderGerichteliste();
      renderAuswahl();
    },
  });
}

// ---------- Begrüssung ----------

/** Blendet die Begrüssung nach kurzer Zeit aus; Antippen überspringt sie. */
function begruessungAusblenden() {
  const splash = $("#splash");
  if (!splash) return;
  const weg = () => {
    if (splash.classList.contains("weg")) return;
    splash.classList.add("weg");
    setTimeout(() => splash.remove(), bewegungReduziert() ? 0 : 500); // = Übergang in style.css
  };
  splash.addEventListener("click", weg);
  setTimeout(weg, bewegungReduziert() ? 1200 : 1900);
}

// ---------- Initialisierung ----------

function fuelleSelect(select, optionen) {
  select.innerHTML = optionen.map((o) => `<option value="${o.id}">${esc(o.label)}</option>`).join("");
}

function init() {
  begruessungAusblenden();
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
  $("#btn-verlauf-reset").addEventListener("click", verlaufZuruecksetzen);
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
