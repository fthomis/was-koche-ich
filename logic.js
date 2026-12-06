// logic.js – die eigentliche Auswahllogik, als "reine" Funktionen:
// Sie lesen nur ihre Argumente, ändern nichts und greifen nicht auf das DOM zu.
// Darum lassen sie sich mit `node logic.test.js` testen, ganz ohne Browser.
//

import { EGAL } from "./config.js";

/**
 * Filtern
 *
 * Gibt nur die Gerichte zurück, die zu ALLEN gesetzten Filtern passen.
 * Ein Filterwert kann sein:
 *   - EGAL ("egal")              → schränkt nichts ein
 *   - ein einzelner Wert         → Gericht muss genau diesen Wert haben
 *   - ein Array, z.B. ["schnell", "mittel"]
 *                                → Gericht muss einen dieser Werte haben;
 *                                  leeres Array = nichts gewählt = alles erlaubt
 * Das Original-Array darf nicht verändert werden.
 */
function passt(wertGericht, filterwert) {
  if (filterwert === EGAL) return true;
  if (Array.isArray(filterwert)) return filterwert.length === 0 || filterwert.includes(wertGericht);
  return wertGericht === filterwert;
}

export function filterGerichte(gerichte, filter) {
  // Für jedes Gericht prüfen: Erfüllt es JEDES Filterfeld?
  // Über Object.entries iteriert, damit ein neues Filterfeld (z.B. "saison")
  // ohne Codeänderung hier funktioniert.
  return gerichte.filter((g) =>
    Object.entries(filter).every(([feld, wert]) => passt(g[feld], wert))
  );
}

/**
 * Zufällig ziehen
 *
 * Gibt `anzahl` zufällige, VERSCHIEDENE Gerichte zurück.
 * Hat die Liste weniger als `anzahl` Einträge, kommen einfach alle zurück
 * (in zufälliger Reihenfolge). Das Original-Array darf nicht verändert werden.
 *
 * Tipp: Fisher–Yates-Shuffle auf einer Kopie, dann die ersten `anzahl` nehmen.
 * Achtung, klassische Falle: `arr.sort(() => Math.random() - 0.5)` ist NICHT
 * gleichverteilt. Wenn du Lust hast: Warum nicht?
 */
export function ziehe(gerichte, anzahl) {
  // Fisher–Yates auf einer Kopie: Von hinten nach vorne wird jedes Element
  // mit einem zufälligen Element davor (oder sich selbst) vertauscht.
  // Ergebnis: jede Reihenfolge ist exakt gleich wahrscheinlich.
  // (sort(() => Math.random() - 0.5) ist das nicht, weil Sortieralgorithmen
  //  einen konsistenten Vergleich voraussetzen und je nach Engine verzerren.)
  const kopie = [...gerichte];
  for (let i = kopie.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [kopie[i], kopie[j]] = [kopie[j], kopie[i]];
  }
  return kopie.slice(0, anzahl);
}

/**
 * Sperrfrist
 *
 * true, wenn das Gericht vor WENIGER als `sperrfristTage` Tagen gekocht wurde.
 *   gericht.zuletztGekocht: "YYYY-MM-DD" oder null (= noch nie → false)
 *   heute: Date-Objekt
 * Beispiel mit Sperrfrist 7: gestern gekocht → true, vor 7 Tagen → false.
 *
 * Tipp: Rechne in ganzen Kalendertagen, nicht in Millisekunden mit Uhrzeit.
 * Sonst hängt das Resultat davon ab, ob man morgens oder abends öffnet
 * (und von der Zeitumstellung). Hilfsfunktion `datumAlsTag` unten benutzen.
 */
export function istKuerzlichGekocht(gericht, heute, sperrfristTage) {
  const tage = tageSeit(gericht.zuletztGekocht, heute);
  return tage !== null && tage < sperrfristTage;
}

// ------------------------------------------------------------
//  Ab hier fertig – darf aber gern gelesen und verbessert werden.
// ------------------------------------------------------------

/** Wandelt ein Date in einen "YYYY-MM-DD"-String in Lokalzeit um. */
export function datumAlsTag(datum) {
  const j = datum.getFullYear();
  const m = String(datum.getMonth() + 1).padStart(2, "0");
  const t = String(datum.getDate()).padStart(2, "0");
  return `${j}-${m}-${t}`;
}

/**
 * Anzahl ganzer Kalendertage zwischen einem "YYYY-MM-DD"-Datum und heute.
 * null, wenn kein Datum gesetzt ist (= noch nie gekocht).
 *
 * Beide Daten als "YYYY-MM-DD" → Date.parse interpretiert das als UTC-Mitternacht.
 * Dadurch ist die Differenz immer ein ganzzahliges Vielfaches von 24 h,
 * unabhängig von Uhrzeit und Sommer-/Winterzeit.
 */
export function tageSeit(tag, heute) {
  if (!tag) return null;
  const MS_PRO_TAG = 24 * 60 * 60 * 1000;
  return Math.round((Date.parse(datumAlsTag(heute)) - Date.parse(tag)) / MS_PRO_TAG);
}

/** Menschenlesbar: "heute gekocht", "vor 12 Tagen gekocht", "noch nie gekocht" … */
export function zuletztText(tag, heute) {
  const t = tageSeit(tag, heute);
  if (t === null) return "noch nie gekocht";
  if (t <= 0) return "heute gekocht";
  if (t === 1) return "gestern gekocht";
  if (t < 60) return `vor ${t} Tagen gekocht`;
  const monate = Math.floor(t / 30);
  return monate < 12 ? `vor ${monate} Monaten gekocht` : "vor über einem Jahr gekocht";
}

/**
 * Erstellt die Vorschlagsliste:
 * 1. filtern, 2. kürzlich Gekochtes aussortieren, 3. zufällig ziehen.
 * Bleiben nach Schritt 2 zu wenige übrig, wird mit kürzlich Gekochtem
 * aufgefüllt, damit es nie leer ist, nur weil die Liste klein ist.
 */
export function erstelleVorschlaege(gerichte, filter, heute, anzahl, sperrfristTage) {
  const passend = filterGerichte(gerichte, filter);
  const frisch = passend.filter((g) => !istKuerzlichGekocht(g, heute, sperrfristTage));
  const kuerzlich = passend.filter((g) => istKuerzlichGekocht(g, heute, sperrfristTage));

  const auswahl = ziehe(frisch, anzahl);
  if (auswahl.length < anzahl) {
    auswahl.push(...ziehe(kuerzlich, anzahl - auswahl.length));
  }
  return auswahl;
}

/**
 * Ersetzt einen einzelnen Vorschlag durch ein anderes passendes Gericht,
 * das noch nicht in der Liste steht. Gibt null zurück, wenn keines übrig ist.
 */
export function ziehErsatz(gerichte, filter, aktuelleIds, heute, sperrfristTage) {
  const kandidaten = filterGerichte(gerichte, filter).filter((g) => !aktuelleIds.includes(g.id));
  const frisch = kandidaten.filter((g) => !istKuerzlichGekocht(g, heute, sperrfristTage));
  const [ersatz] = ziehe(frisch.length > 0 ? frisch : kandidaten, 1);
  return ersatz ?? null;
}

/**
 * Übernimmt eine geänderte Startliste (data.js) in die gespeicherten Gerichte.
 * Neue ids werden angehängt; bei bestehenden ids werden Name, Aufwand und Notiz
 * aus der Startliste übernommen, das Datum "zuletztGekocht" bleibt erhalten.
 * Einträge ohne Namen in der Startliste werden übersprungen.
 * Gibt ein neues Array zurück, die Eingaben bleiben unverändert.
 */
export function startlisteUebernehmen(gespeichert, startliste) {
  const ergebnis = gespeichert.map((g) => ({ ...g }));
  for (const start of startliste) {
    if (!start.name?.trim()) continue;
    const vorhanden = ergebnis.find((g) => g.id === start.id);
    if (vorhanden) {
      Object.assign(vorhanden, { name: start.name, aufwand: start.aufwand, notiz: start.notiz ?? "" });
    } else {
      ergebnis.push({ ...start });
    }
  }
  return ergebnis;
}

/** Erzeugt eine eindeutige ID für neue Gerichte. */
export function neueId() {
  if (globalThis.crypto?.randomUUID) return crypto.randomUUID();
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}
