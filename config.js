// config.js – zentrale Einstellungen und Auswahllisten.
// Neue Küche oder neue Kategorie? Nur hier ergänzen, der Rest der App passt sich an.

export const ANZAHL_VORSCHLAEGE = 5;

// Gerichte, die innerhalb dieser Anzahl Tage gekocht wurden, werden
// (wenn möglich) nicht vorgeschlagen. Siehe TODO 3 in logic.js.
export const SPERRFRIST_TAGE = 7;

export const AUFWAND = [
  { id: "schnell", label: "Schnell (< 30 min)" },
  { id: "mittel", label: "Mittel" },
  { id: "aufwaendig", label: "Aufwändig" },
];

export const KUECHEN = [
  { id: "schweizerisch", label: "Schweizerisch" },
  { id: "italienisch", label: "Italienisch" },
  { id: "asiatisch", label: "Asiatisch" },
  { id: "mexikanisch", label: "Mexikanisch" },
  { id: "indisch", label: "Indisch" },
  { id: "andere", label: "Andere" },
];

// Wert für "kein Filter" in allen Filterfeldern.
export const EGAL = "egal";
