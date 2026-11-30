// app.js – verbindet Daten, Logik und Oberfläche.
// Aufbau: Zustand (state) → render*-Funktionen zeichnen die Oberfläche neu
//         → Event-Handler ändern den Zustand und rufen render* erneut auf.

import { AUFWAND, KUECHEN, EGAL, ANZAHL_VORSCHLAEGE, SPERRFRIST_TAGE } from "./config.js";
import { STARTGERICHTE } from "./data.js";
import { laden, speichern, exportieren, importieren } from "./storage.js";
import { erstelleVorschlaege, ziehErsatz, datumAlsTag, zuletztText, neueId } from "./logic.js";

// ---------- Zustand ----------

const state = {
  gerichte: laden()?.gerichte ?? structuredClone(STARTGERICHTE),
  filter: { aufwand: EGAL, kueche: EGAL },
  vorschlaege: [], // gezogene Gerichte (Objekte, gleiche Referenzen wie in state.gerichte)
  aktiv: 0, // Index der obersten Karte im Stapel
  gezogen: false, // wurde schon einmal gezogen? (für den Leerzustand-Text)
  bearbeiteId: null, // id im Dialog, null = neues Gericht
  suche: "",
};

const FILTERGRUPPEN = [
  { feld: "aufwand", titel: "Wie viel Zeit?", optionen: AUFWAND },
  { feld: "kueche", titel: "Worauf hast du Lust?", optionen: KUECHEN },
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
  if (!speichern({ gerichte: state.gerichte })) {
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
  $("#filter").innerHTML = FILTERGRUPPEN.map(
    ({ feld, titel, optionen }) => `
    <fieldset>
      <legend>${titel}</legend>
      <div class="chips">
      ${[{ id: EGAL, label: "Egal" }, ...optionen]
        .map(
          (o) => `
        <label class="chip">
          <input type="radio" name="${feld}" value="${o.id}" ${state.filter[feld] === o.id ? "checked" : ""}>
          <span>${esc(o.label)}</span>
        </label>`
        )
        .join("")}
      </div>
    </fieldset>`
  ).join("");
}

/** Inhalt einer Karteikarte (für Stapel). */
function karteHtml(g) {
  return `
    <article class="karte oben" data-id="${esc(g.id)}">
      <div class="karte-tags">
        <span>${esc(label(KUECHEN, g.kueche))}</span>
        <span>${esc(label(AUFWAND, g.aufwand))}</span>
      </div>
      <h2 class="karte-name">${esc(g.name)}</h2>
      ${g.notiz ? `<p class="karte-notiz">${esc(g.notiz)}</p>` : ""}
      <p class="karte-zuletzt">${zuletztText(g.zuletztGekocht, new Date())}</p>
      <div class="karte-knoepfe">
        <button type="button" class="btn" data-aktion="gekocht">Heute gekocht</button>
        <button type="button" class="btn btn-leise" data-aktion="ersetzen">Andere Karte</button>
      </div>
    </article>`;
}

function renderStapel({ mischen = false } = {}) {
  const stapel = $("#stapel");
  const n = state.vorschlaege.length;

  if (n === 0) {
    // Leerzustand: umgedrehter Stapel mit Hinweis
    stapel.innerHTML = `
      <div class="karte hinten h2"></div>
      <div class="karte hinten h1"></div>
      <div class="karte leer">
        <p>${state.gezogen ? "Keine passenden Gerichte. Wähle bei den Filtern «Egal»." : "Wähle oben aus, worauf du Lust hast, und zieh dann deine Karten."}</p>
      </div>`;
    $("#stapel-nav").hidden = true;
    return;
  }

  // Dahinter liegende Karten nur andeuten (max. 2)
  const dahinter = Math.min(n - 1, 2);
  stapel.innerHTML =
    (dahinter >= 2 ? `<div class="karte hinten h2"></div>` : "") +
    (dahinter >= 1 ? `<div class="karte hinten h1"></div>` : "") +
    karteHtml(state.vorschlaege[state.aktiv]);

  stapel.classList.remove("mischen");
  if (mischen && !bewegungReduziert()) {
    void stapel.offsetWidth; // Reflow erzwingen, damit die Animation neu startet
    stapel.classList.add("mischen");
  }

  $("#stapel-nav").hidden = n < 2;
  $("#zaehler").textContent = `${state.aktiv + 1} von ${n}`;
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
        <span class="kartei-info">${esc(label(KUECHEN, g.kueche))}, ${esc(label(AUFWAND, g.aufwand).toLowerCase())}</span>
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
  if (name === "vorschlaege") renderStapel();
  window.scrollTo(0, 0);
}

// ---------- Aktionen: Karten ----------

function kartenZiehen() {
  state.vorschlaege = erstelleVorschlaege(
    state.gerichte, state.filter, new Date(), ANZAHL_VORSCHLAEGE, SPERRFRIST_TAGE
  );
  state.aktiv = 0;
  state.gezogen = true;
  renderStapel({ mischen: true });
  $("#stapel").scrollIntoView({ behavior: bewegungReduziert() ? "auto" : "smooth", block: "center" });
}

/** Blättert weiter (+1) oder zurück (−1), im Kreis. */
function blaettern(richtung) {
  const n = state.vorschlaege.length;
  if (n < 2) return;
  state.aktiv = (state.aktiv + richtung + n) % n;
  renderStapel();
}

function andereKarte() {
  const ids = state.vorschlaege.map((g) => g.id);
  const ersatz = ziehErsatz(state.gerichte, state.filter, ids, new Date(), SPERRFRIST_TAGE);
  if (!ersatz) return melde("Keine weiteren passenden Gerichte.");
  state.vorschlaege[state.aktiv] = ersatz;
  renderStapel();
}

function heuteGekocht() {
  const gericht = state.vorschlaege[state.aktiv];
  const vorher = gericht.zuletztGekocht;
  gericht.zuletztGekocht = datumAlsTag(new Date());
  speichernUndPruefen();
  renderStapel();
  melde(`«${gericht.name}» als gekocht notiert.`, {
    text: "Rückgängig",
    ausfuehren: () => {
      gericht.zuletztGekocht = vorher;
      speichernUndPruefen();
      renderStapel();
    },
  });
}

/** Wischgesten auf der obersten Karte: links = weiter, rechts = zurück. */
function wischenEinrichten() {
  const stapel = $("#stapel");
  let start = null;

  stapel.addEventListener("pointerdown", (e) => {
    const karte = e.target.closest(".karte.oben");
    if (!karte || e.target.closest("button") || state.vorschlaege.length < 2) return;
    start = { x: e.clientX, y: e.clientY, karte, dx: 0 };
    karte.setPointerCapture(e.pointerId);
    karte.style.transition = "none";
  });

  stapel.addEventListener("pointermove", (e) => {
    if (!start) return;
    start.dx = e.clientX - start.x;
    start.karte.style.transform = `translateX(${start.dx}px) rotate(${start.dx / 25}deg)`;
  });

  const ende = () => {
    if (!start) return;
    const { karte, dx } = start;
    start = null;
    karte.style.transition = "";
    if (Math.abs(dx) < 70) {
      karte.style.transform = ""; // zurückschnappen
      return;
    }
    const richtung = dx < 0 ? 1 : -1;
    if (bewegungReduziert()) return blaettern(richtung);
    karte.style.transform = `translateX(${dx < 0 ? -120 : 120}%) rotate(${dx < 0 ? -12 : 12}deg)`;
    karte.style.opacity = "0";
    setTimeout(() => blaettern(richtung), 180);
  };
  stapel.addEventListener("pointerup", ende);
  stapel.addEventListener("pointercancel", ende);
}

// ---------- Aktionen: Gerichte verwalten ----------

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
  speichernUndPruefen();
  renderGerichteliste();
  melde(`«${werte.name}» gespeichert.`);
}

function dialogLoeschen() {
  const g = state.gerichte.find((x) => x.id === state.bearbeiteId);
  if (!g || !confirm(`«${g.name}» wirklich löschen?`)) return;
  state.gerichte = state.gerichte.filter((x) => x.id !== g.id);
  state.vorschlaege = state.vorschlaege.filter((x) => x.id !== g.id);
  state.aktiv = Math.min(state.aktiv, Math.max(state.vorschlaege.length - 1, 0));
  speichernUndPruefen();
  $("#dialog-gericht").close();
  renderGerichteliste();
  melde(`«${g.name}» gelöscht.`);
}

// ---------- Initialisierung ----------

function fuelleSelect(select, optionen) {
  select.innerHTML = optionen.map((o) => `<option value="${o.id}">${esc(o.label)}</option>`).join("");
}

function init() {
  renderFilter();
  renderStapel();
  const form = $("#form-gericht");
  fuelleSelect(form.aufwand, AUFWAND);
  fuelleSelect(form.kueche, KUECHEN);

  $("#filter").addEventListener("change", (e) => {
    state.filter[e.target.name] = e.target.value;
  });

  $("#btn-vorschlagen").addEventListener("click", kartenZiehen);
  $("#btn-zurueck").addEventListener("click", () => blaettern(-1));
  $("#btn-weiter").addEventListener("click", () => blaettern(1));

  $("#stapel").addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-aktion]");
    if (btn?.dataset.aktion === "gekocht") heuteGekocht();
    if (btn?.dataset.aktion === "ersetzen") andereKarte();
  });
  wischenEinrichten();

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
      state.aktiv = 0;
      speichernUndPruefen();
      melde("Backup wiederhergestellt.");
    } catch (fehler) {
      melde(`Import fehlgeschlagen: ${fehler.message}`);
    } finally {
      e.target.value = ""; // gleiche Datei erneut wählbar machen
    }
  });

  // Beim allerersten Start die Startliste speichern
  if (!laden()) speichernUndPruefen();

  // Service Worker für Offline-Betrieb (nur über http(s)/localhost, nicht file://)
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
}

init();
