// logic.test.js – Tests für die Auswahllogik in logic.js.
// Ausführen im Projektordner:  node logic.test.js
// Ohne Bibliothek, nur mit Node-Bordmitteln (node:test, node:assert).

import { test } from "node:test";
import assert from "node:assert/strict";
import { filterGerichte, ziehe, istKuerzlichGekocht, zuletztText, startlisteUebernehmen } from "./logic.js";

const G = [
  { id: "a", name: "A", aufwand: "schnell", kueche: "asiatisch", typ: "vegi", zuletztGekocht: null },
  { id: "b", name: "B", aufwand: "schnell", kueche: "schweizerisch", typ: "fleisch", zuletztGekocht: null },
  { id: "c", name: "C", aufwand: "mittel", kueche: "asiatisch", typ: "fleisch", zuletztGekocht: null },
  { id: "d", name: "D", aufwand: "aufwaendig", kueche: "italienisch", typ: "vegi", zuletztGekocht: null },
];
const ALLES_EGAL = { aufwand: "egal", kueche: "egal", typ: "egal" };
const ids = (liste) => liste.map((g) => g.id).sort();

// ---------- Filter: filterGerichte ----------

test("Filter: alles egal → alle Gerichte", () => {
  assert.deepEqual(ids(filterGerichte(G, ALLES_EGAL)), ["a", "b", "c", "d"]);
});

test("Filter: ein Filter", () => {
  assert.deepEqual(ids(filterGerichte(G, { ...ALLES_EGAL, kueche: "asiatisch" })), ["a", "c"]);
});

test("Filter: mehrere Filter gleichzeitig (UND)", () => {
  assert.deepEqual(ids(filterGerichte(G, { aufwand: "schnell", kueche: "asiatisch", typ: "egal" })), ["a"]);
});

test("Filter: nichts passt → leere Liste", () => {
  assert.deepEqual(filterGerichte(G, { ...ALLES_EGAL, typ: "fisch" }), []);
});

test("Filter: Original bleibt unverändert", () => {
  const kopie = structuredClone(G);
  filterGerichte(G, { ...ALLES_EGAL, typ: "vegi" });
  assert.deepEqual(G, kopie);
});

test("Filter: Mehrfachauswahl (Array)", () => {
  assert.deepEqual(ids(filterGerichte(G, { aufwand: ["schnell", "mittel"] })), ["a", "b", "c"]);
  assert.deepEqual(ids(filterGerichte(G, { aufwand: ["aufwaendig"] })), ["d"]);
});

test("Filter: leeres Array = nichts gewählt = alles", () => {
  assert.deepEqual(ids(filterGerichte(G, { aufwand: [] })), ["a", "b", "c", "d"]);
});

// ---------- Ziehen: ziehe ----------

test("Ziehen: richtige Anzahl, keine Duplikate", () => {
  const r = ziehe(G, 3);
  assert.equal(r.length, 3);
  assert.equal(new Set(r.map((g) => g.id)).size, 3);
});

test("Ziehen: zu wenige Gerichte → alle zurück", () => {
  assert.deepEqual(ids(ziehe(G, 10)), ["a", "b", "c", "d"]);
});

test("Ziehen: leere Liste → leeres Resultat", () => {
  assert.deepEqual(ziehe([], 5), []);
});

test("Ziehen: Original bleibt unverändert", () => {
  const kopie = structuredClone(G);
  for (let i = 0; i < 20; i++) ziehe(G, 2);
  assert.deepEqual(G, kopie);
});

test("Ziehen: ungefähr gleichverteilt (statistischer Test)", () => {
  // Jedes der 4 Gerichte sollte bei ziehe(G, 1) in ~25 % der Fälle kommen.
  const N = 20000;
  const zaehler = { a: 0, b: 0, c: 0, d: 0 };
  for (let i = 0; i < N; i++) zaehler[ziehe(G, 1)[0].id]++;
  for (const [id, n] of Object.entries(zaehler)) {
    const anteil = n / N;
    assert.ok(Math.abs(anteil - 0.25) < 0.02, `${id} kam in ${(anteil * 100).toFixed(1)} % statt ~25 %`);
  }
});

// ---------- Sperrfrist: istKuerzlichGekocht ----------

const heute = new Date(2026, 10, 22, 19, 30); // 22. Nov 2026, 19:30 Lokalzeit
const mit = (datum) => ({ ...G[0], zuletztGekocht: datum });

test("Sperrfrist: nie gekocht → false", () => {
  assert.equal(istKuerzlichGekocht(mit(null), heute, 7), false);
});

test("Sperrfrist: heute gekocht → true", () => {
  assert.equal(istKuerzlichGekocht(mit("2026-11-22"), heute, 7), true);
});

test("Sperrfrist: vor 6 Tagen → true, vor 7 Tagen → false", () => {
  assert.equal(istKuerzlichGekocht(mit("2026-11-16"), heute, 7), true);
  assert.equal(istKuerzlichGekocht(mit("2026-11-15"), heute, 7), false);
});

test("Sperrfrist: unabhängig von der Uhrzeit", () => {
  const frueh = new Date(2026, 10, 22, 0, 5);
  const spaet = new Date(2026, 10, 22, 23, 55);
  assert.equal(istKuerzlichGekocht(mit("2026-11-15"), frueh, 7), false);
  assert.equal(istKuerzlichGekocht(mit("2026-11-15"), spaet, 7), false);
});

test("Sperrfrist: über die Zeitumstellung hinweg (Ende Oktober)", () => {
  const nachUmstellung = new Date(2026, 10, 1, 8, 0); // 1. Nov 2026
  assert.equal(istKuerzlichGekocht(mit("2026-10-26"), nachUmstellung, 7), true); // vor 6 Tagen
  assert.equal(istKuerzlichGekocht(mit("2026-10-25"), nachUmstellung, 7), false); // vor 7 Tagen
});

// ---------- zuletztText ----------

test("Text: relative Angaben", () => {
  assert.equal(zuletztText(null, heute), "noch nie gekocht");
  assert.equal(zuletztText("2026-11-22", heute), "heute gekocht");
  assert.equal(zuletztText("2026-11-21", heute), "gestern gekocht");
  assert.equal(zuletztText("2026-11-10", heute), "vor 12 Tagen gekocht");
  assert.equal(zuletztText("2026-08-01", heute), "vor 3 Monaten gekocht");
  assert.equal(zuletztText("2025-06-01", heute), "vor über einem Jahr gekocht");
});

// ---------- startlisteUebernehmen ----------

test("Startliste: aktualisieren, ergänzen, Datum behalten, leere ignorieren", () => {
  const gespeichert = [
    { id: "g01", name: "Alt", aufwand: "schnell", notiz: "", zuletztGekocht: "2026-11-20" },
    { id: "x9", name: "In der App erfasst", aufwand: "mittel", notiz: "", zuletztGekocht: null },
  ];
  const start = [
    { id: "g01", name: "Neu", aufwand: "mittel", notiz: "", zuletztGekocht: null },
    { id: "g02", name: "Dazu", aufwand: "schnell", notiz: "", zuletztGekocht: null },
    { id: "g03", name: "", aufwand: "", notiz: "", zuletztGekocht: null },
  ];
  const r = startlisteUebernehmen(gespeichert, start);
  assert.deepEqual(r.map((g) => g.id), ["g01", "x9", "g02"]);
  assert.equal(r[0].name, "Neu");
  assert.equal(r[0].aufwand, "mittel");
  assert.equal(r[0].zuletztGekocht, "2026-11-20");
  assert.equal(gespeichert[0].name, "Alt"); // Eingabe unverändert
});
