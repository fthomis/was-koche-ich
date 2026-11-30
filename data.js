// data.js – Startliste, die beim allerersten Öffnen geladen wird.
// PLATZHALTER: Durch die echten Gerichte deiner Mutter ersetzen.
// Danach werden die Gerichte im Browser gespeichert (siehe storage.js)
// und in der App selbst gepflegt; diese Datei wird dann nicht mehr gelesen.
//
// Datenmodell eines Gerichts:
//   id              eindeutiger String
//   name            Anzeigename
//   aufwand         "schnell" | "mittel" | "aufwaendig"   (siehe config.js)
//   kueche          z.B. "schweizerisch"                  (siehe config.js)
//   notiz           freier Text, optional
//   zuletztGekocht  Datum als "YYYY-MM-DD" oder null

export const STARTGERICHTE = [
  { id: "g01", name: "Älplermagronen mit Apfelmus", aufwand: "mittel", kueche: "schweizerisch", notiz: "", zuletztGekocht: null },
  { id: "g02", name: "Zürcher Geschnetzeltes mit Rösti", aufwand: "mittel", kueche: "schweizerisch", notiz: "", zuletztGekocht: null },
  { id: "g03", name: "Käsewähe mit Salat", aufwand: "mittel", kueche: "schweizerisch", notiz: "", zuletztGekocht: null },
  { id: "g04", name: "Spaghetti Bolognese", aufwand: "schnell", kueche: "italienisch", notiz: "", zuletztGekocht: null },
  { id: "g05", name: "Pilzrisotto", aufwand: "mittel", kueche: "italienisch", notiz: "", zuletztGekocht: null },
  { id: "g06", name: "Lasagne", aufwand: "aufwaendig", kueche: "italienisch", notiz: "", zuletztGekocht: null },
  { id: "g07", name: "Gebratener Reis mit Gemüse und Ei", aufwand: "schnell", kueche: "asiatisch", notiz: "", zuletztGekocht: null },
  { id: "g08", name: "Pad Thai mit Poulet", aufwand: "mittel", kueche: "asiatisch", notiz: "", zuletztGekocht: null },
  { id: "g09", name: "Lachs mit Teriyaki und Reis", aufwand: "schnell", kueche: "asiatisch", notiz: "", zuletztGekocht: null },
  { id: "g10", name: "Fajitas", aufwand: "mittel", kueche: "mexikanisch", notiz: "", zuletztGekocht: null },
  { id: "g11", name: "Chili sin Carne", aufwand: "mittel", kueche: "mexikanisch", notiz: "", zuletztGekocht: null },
  { id: "g12", name: "Gemüsecurry mit Kichererbsen", aufwand: "schnell", kueche: "indisch", notiz: "", zuletztGekocht: null },
];
