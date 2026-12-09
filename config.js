// config.js – zentrale Einstellungen und Auswahllisten.
// Neue Aufwand-Stufe? Nur hier ergänzen, der Rest der App passt sich an.

export const ANZAHL_VORSCHLAEGE = 3;

// Gerichte, die innerhalb dieser Anzahl Tage gekocht wurden, werden
// (wenn möglich) nicht vorgeschlagen. Siehe istKuerzlichGekocht in logic.js.
export const SPERRFRIST_TAGE = 10;

// ampel: Farbe des Punkts vor dem Label (gruen | gelb | rot, siehe style.css)
export const AUFWAND = [
  { id: "schnell", label: "Schnell", ampel: "gruen" },
  { id: "mittel", label: "Mittel", ampel: "gelb" },
  { id: "aufwaendig", label: "Aufwändig", ampel: "rot" },
];

// Wert für "kein Filter" in allen Filterfeldern.
export const EGAL = "egal";
