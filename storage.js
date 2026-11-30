// storage.js – Speichern, Laden, Export und Import der Daten.
// Die Daten liegen im localStorage des Browsers, also nur auf diesem Gerät.
// Darum gibt es Export/Import als Backup (z.B. bei Handywechsel).

const SCHLUESSEL = "wasKocheIch.v1";
const VERSION = 1;

/** Prüft grob, ob ein Objekt die erwartete Struktur hat. */
function istGueltig(daten) {
  return (
    daten !== null &&
    typeof daten === "object" &&
    Array.isArray(daten.gerichte) &&
    daten.gerichte.every((g) => typeof g.id === "string" && typeof g.name === "string")
  );
}

/** Lädt die gespeicherten Daten oder gibt null zurück (z.B. beim ersten Start). */
export function laden() {
  try {
    const roh = localStorage.getItem(SCHLUESSEL);
    if (!roh) return null;
    const daten = JSON.parse(roh);
    return istGueltig(daten) ? daten : null;
  } catch {
    return null; // localStorage gesperrt oder Daten beschädigt
  }
}

/** Speichert die Daten. Gibt false zurück, wenn es nicht geklappt hat. */
export function speichern(daten) {
  try {
    localStorage.setItem(SCHLUESSEL, JSON.stringify({ ...daten, version: VERSION }));
    return true;
  } catch {
    return false;
  }
}

/** Lädt die Daten als JSON-Datei herunter (Backup). */
export function exportieren(daten) {
  const json = JSON.stringify({ ...daten, version: VERSION }, null, 2);
  const blob = new Blob([json], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `gerichte-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

/** Liest eine Backup-Datei ein. Wirft einen Fehler, wenn die Datei ungültig ist. */
export async function importieren(datei) {
  const daten = JSON.parse(await datei.text());
  if (!istGueltig(daten)) throw new Error("Die Datei enthält keine gültige Gerichteliste.");
  return daten;
}
