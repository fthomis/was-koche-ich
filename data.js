// data.js – Startliste der Gerichte.
//
// Beim ersten Öffnen wird diese Liste im Browser gespeichert (siehe storage.js),
// danach pflegt man die Gerichte in der App selbst.
//
// WICHTIG: Wenn du diese Liste später änderst, erhöhe STARTLISTE_VERSION um 1.
// Nur dann übernimmt die App deine Änderungen auf Geräten, die sie schon kennen:
//   - neue ids werden hinzugefügt
//   - bei bestehenden ids werden Name, Aufwand und Notiz überschrieben
//   - "zuletzt gekocht" bleibt erhalten
//   - Einträge mit leerem Namen werden ignoriert
// Achtung: Was in der App bei einem Gericht mit gleicher id geändert wurde,
// wird dabei überschrieben. Darum ids nie wiederverwenden.

export const STARTLISTE_VERSION = 2;
//
// Datenmodell eines Gerichts:
//   id              eindeutiger String
//   name            Anzeigename
//   aufwand         "schnell" | "mittel" | "aufwaendig"   (siehe config.js)
//   notiz           freier Text, optional
//   zuletztGekocht  Datum als "YYYY-MM-DD" oder null

export const STARTGERICHTE = [
  { id: "g01", name: "Älplermagronen", aufwand: "mittel", notiz: "", zuletztGekocht: null },
  { id: "g02", name: "Rahmgeschnetzeltes mit Nudeln und Gemüse", aufwand: "mittel", notiz: "", zuletztGekocht: null },
  { id: "g03", name: "Safranrisotto", aufwand: "schnell", notiz: "", zuletztGekocht: null },
  { id: "g04", name: "Steinpilzrisotto", aufwand: "mittel", notiz: "", zuletztGekocht: null },
  { id: "g05", name: "Nüdeli mit de rote Sauce", aufwand: "schnell", notiz: "", zuletztGekocht: null },
  { id: "g06", name: "Lasagne", aufwand: "aufwaendig", notiz: "", zuletztGekocht: null },
  { id: "g07", name: "Chicken Tikka Masala", aufwand: "mittel", notiz: "", zuletztGekocht: null },
  { id: "g08", name: "Flammkuchen", aufwand: "mittel", notiz: "", zuletztGekocht: null },
  { id: "g09", name: "Winzerplätzli", aufwand: "aufwaendig", notiz: "", zuletztGekocht: null },
  { id: "g10", name: "Fajitas", aufwand: "mittel", notiz: "", zuletztGekocht: null },
  { id: "g11", name: "Filetchüssi", aufwand: "aufwaendig", notiz: "", zuletztGekocht: null },
  { id: "g12", name: "Pouletschenkel im Ofen mit Kartoffeln und Gemüse", aufwand: "schnell", notiz: "", zuletztGekocht: null },
  { id: "g13", name: "Partyfilet mit Reis", aufwand: "aufwaendig", notiz: "", zuletztGekocht: null },
  { id: "g14", name: "Stroganoff", aufwand: "mittel", notiz: "", zuletztGekocht: null },
  { id: "g15", name: "Rindsgeschmortes mit Kartoffelstock", aufwand: "aufwaendig", notiz: "", zuletztGekocht: null },
  { id: "g16", name: "Schweinsfilet mit Alpkäsehaube", aufwand: "aufwaendig", notiz: "", zuletztGekocht: null },
  { id: "g17", name: "", aufwand: "", notiz: "", zuletztGekocht: null },
  { id: "g18", name: "", aufwand: "", notiz: "", zuletztGekocht: null },
  { id: "g19", name: "", aufwand: "", notiz: "", zuletztGekocht: null },
  { id: "g20", name: "", aufwand: "", notiz: "", zuletztGekocht: null },   
];
