// app.js – verbindet Daten, Logik und Oberfläche.
// Aufbau: Zustand (state) → render*-Funktionen zeichnen die Oberfläche neu
//         → Event-Handler ändern den Zustand und rufen render* erneut auf.

import { AUFWAND, KUECHEN, EGAL, ANZAHL_VORSCHLAEGE, SPERRFRIST_TAGE } from "./config.js";
import { STARTGERICHTE } from "./data.js";
import { laden, speichern, exportieren, importieren } from "./storage.js";
import { erstelleVorschlaege, ziehErsatz, datumAlsTag, istKuerzlichGekocht, neueId } from "./logic.js";

// ---------- Zustand ----------

const state = {
  gerichte: laden()?.gerichte ?? structuredClone(STARTGERICHTE),
  filter: { aufwand: EGAL, kueche: EGAL },
  vorschlaege: [], // aktuell angezeigte Gerichte (Objekte)
  bearbeiteId: null, // id im Dialog, null = neues Gericht
  suche: "",
};

const FILTERGRUPPEN = [
  { feld: "aufwand", titel: "Aufwand", optionen: AUFWAND },
  { feld: "kueche", titel: "Küche", optionen: KUECHEN },
];

// ---------- Hilfsfunktionen ----------

const $ = (sel) => document.querySelector(sel);

/** Schützt vor HTML-Injection, wenn Benutzertext in innerHTML landet. */
function esc(text) {
  return String(text ?? "").replace(/[&<>"']/g, (z) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[z]
  );
}

const label = (liste, id) => liste.find((o) => o.id === id)?.label ?? id;

function speichernUndMelden() {
  if (!speichern({ gerichte: state.gerichte })) {
    melde("Speichern hat nicht geklappt – mach sicherheitshalber ein Backup.");
  }
}

let meldungTimer;
function melde(text) {
  const el = $("#meldung");
  el.textContent = text;
  el.hidden = false;
  clearTimeout(meldungTimer);
  meldungTimer = setTimeout(() => (el.hidden = true), 2500);
}

function formatiereDatum(tag) {
  if (!tag) return "noch nie";
  const [j, m, t] = tag.split("-");
  return `${t}.${m}.${j}`;
}

// ---------- Rendern ----------

function renderFilter() {
  $("#filter").innerHTML = FILTERGRUPPEN.map(
    ({ feld, titel, optionen }) => `
    <fieldset>
      <legend>${titel}</legend>
      ${[{ id: EGAL, label: "Egal" }, ...optionen]
        .map(
          (o) => `
        <label class="chip">
          <input type="radio" name="${feld}" value="${o.id}" ${state.filter[feld] === o.id ? "checked" : ""}>
          <span>${esc(o.label)}</span>
        </label>`
        )
        .join("")}
    </fieldset>`
  ).join("");
}

function renderVorschlaege() {
  const heute = new Date();
  $("#vorschlaege").innerHTML = state.vorschlaege
    .map(
      (g, i) => `
    <li class="karte">
      <div class="karte-text">
        <strong>${esc(g.name)}</strong>
        <small>${esc(label(KUECHEN, g.kueche))} · ${esc(label(AUFWAND, g.aufwand))}</small>
        <small>Zuletzt: ${formatiereDatum(g.zuletztGekocht)}${
          istKuerzlichGekocht(g, heute, SPERRFRIST_TAGE) ? " (kürzlich)" : ""
        }</small>
        ${g.notiz ? `<small class="notiz">${esc(g.notiz)}</small>` : ""}
      </div>
      <div class="karte-knoepfe">
        <button type="button" class="btn btn-klein" data-aktion="gekocht" data-index="${i}">Heute gekocht</button>
        <button type="button" class="btn btn-klein btn-sekundaer" data-aktion="ersetzen" data-index="${i}" aria-label="Anderen Vorschlag">↻</button>
      </div>
    </li>`
    )
    .join("");
}

function renderGerichteliste() {
  const s = state.suche.trim().toLowerCase();
  const liste = state.gerichte
    .filter((g) => g.name.toLowerCase().includes(s))
    .sort((a, b) => a.name.localeCompare(b.name, "de-CH"));

  $("#gerichteliste").innerHTML =
    liste
      .map(
        (g) => `
    <li>
      <button type="button" class="listeneintrag" data-id="${esc(g.id)}">
        <strong>${esc(g.name)}</strong>
        <small>${esc(label(KUECHEN, g.kueche))} · ${esc(label(AUFWAND, g.aufwand))}</small>
      </button>
    </li>`
      )
      .join("") || `<li class="hinweis">Keine Gerichte gefunden.</li>`;
}

function zeigeAnsicht(name) {
  for (const sektion of document.querySelectorAll(".ansicht")) {
    sektion.hidden = sektion.id !== `ansicht-${name}`;
  }
  for (const tab of document.querySelectorAll(".tabs button")) {
    tab.classList.toggle("aktiv", tab.dataset.ansicht === name);
  }
  if (name === "gerichte") renderGerichteliste();
}

// ---------- Aktionen ----------

function vorschlagen() {
  state.vorschlaege = erstelleVorschlaege(
    state.gerichte, state.filter, new Date(), ANZAHL_VORSCHLAEGE, SPERRFRIST_TAGE
  );
  $("#vorschlaege-leer").hidden = state.vorschlaege.length > 0;
  renderVorschlaege();
}

function ersetzen(index) {
  const ids = state.vorschlaege.map((g) => g.id);
  const ersatz = ziehErsatz(state.gerichte, state.filter, ids, new Date(), SPERRFRIST_TAGE);
  if (!ersatz) return melde("Keine weiteren passenden Gerichte.");
  state.vorschlaege[index] = ersatz;
  renderVorschlaege();
}

function alsGekochtMarkieren(index) {
  const gericht = state.vorschlaege[index];
  gericht.zuletztGekocht = datumAlsTag(new Date()); // gleiche Objektreferenz wie in state.gerichte
  speichernUndMelden();
  renderVorschlaege();
  melde(`«${gericht.name}» als gekocht markiert. En Guete!`);
}

function oeffneDialog(id = null) {
  state.bearbeiteId = id;
  const g = state.gerichte.find((x) => x.id === id) ?? {
    name: "", aufwand: AUFWAND[0].id, kueche: KUECHEN[0].id, notiz: "",
  };
  const form = $("#form-gericht");
  form.name.value = g.name;
  form.aufwand.value = g.aufwand;
  form.kueche.value = g.kueche;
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
    kueche: form.kueche.value,
    notiz: form.notiz.value.trim(),
  };
  if (!werte.name) return;

  if (state.bearbeiteId) {
    Object.assign(state.gerichte.find((g) => g.id === state.bearbeiteId), werte);
  } else {
    state.gerichte.push({ id: neueId(), ...werte, zuletztGekocht: null });
  }
  speichernUndMelden();
  renderGerichteliste();
  melde("Gespeichert.");
}

function dialogLoeschen() {
  const g = state.gerichte.find((x) => x.id === state.bearbeiteId);
  if (!g || !confirm(`«${g.name}» wirklich löschen?`)) return;
  state.gerichte = state.gerichte.filter((x) => x.id !== g.id);
  state.vorschlaege = state.vorschlaege.filter((x) => x.id !== g.id);
  speichernUndMelden();
  $("#dialog-gericht").close();
  renderGerichteliste();
  renderVorschlaege();
}

// ---------- Initialisierung ----------

function fuelleSelect(select, optionen) {
  select.innerHTML = optionen.map((o) => `<option value="${o.id}">${esc(o.label)}</option>`).join("");
}

function init() {
  renderFilter();
  const form = $("#form-gericht");
  fuelleSelect(form.aufwand, AUFWAND);
  fuelleSelect(form.kueche, KUECHEN);

  // Filteränderung: Zustand aktualisieren (Event-Delegation auf dem ganzen Formular)
  $("#filter").addEventListener("change", (e) => {
    state.filter[e.target.name] = e.target.value;
  });

  $("#btn-vorschlagen").addEventListener("click", vorschlagen);

  $("#vorschlaege").addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-aktion]");
    if (!btn) return;
    const i = Number(btn.dataset.index);
    if (btn.dataset.aktion === "gekocht") alsGekochtMarkieren(i);
    if (btn.dataset.aktion === "ersetzen") ersetzen(i);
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
      state.vorschlaege = [];
      speichernUndMelden();
      renderVorschlaege();
      melde("Backup wiederhergestellt.");
    } catch (fehler) {
      melde(`Import fehlgeschlagen: ${fehler.message}`);
    } finally {
      e.target.value = ""; // gleiche Datei erneut wählbar machen
    }
  });

  // Beim allerersten Start die Startliste speichern
  if (!laden()) speichernUndMelden();

  // Service Worker für Offline-Betrieb (nur über http(s)/localhost, nicht file://)
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
}

init();
