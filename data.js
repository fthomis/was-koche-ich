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

export const STARTLISTE_VERSION = 4;
//
// Datenmodell eines Gerichts:
//   id              eindeutiger String
//   name            Anzeigename
//   aufwand         "schnell" | "mittel" | "aufwaendig"   (siehe config.js)
//   notiz           freier Text, optional
//   zuletztGekocht  Datum als "YYYY-MM-DD" oder null

export const STARTGERICHTE = [
  { id: "g01", name: "Älplermagronen", aufwand: "schnell", notiz: "", zuletztGekocht: null },
  { id: "g02", name: "Rahmgeschnetzeltes mit Nudeln und Gemüse", aufwand: "mittel", notiz: "", zuletztGekocht: null },
  { id: "g03", name: "Safranrisotto", aufwand: "schnell", notiz: "", zuletztGekocht: null },
  { id: "g04", name: "Steinpilzrisotto", aufwand: "schnell", notiz: "", zuletztGekocht: null },
  { id: "g05", name: "Nüdeli mit de rote Sauce", aufwand: "schnell", notiz: "", zuletztGekocht: null },
  { id: "g06", name: "Lasagne", aufwand: "aufwaendig", notiz: "", zuletztGekocht: null },
  { id: "g07", name: "Chicken Tikka Masala", aufwand: "mittel", notiz: "", zuletztGekocht: null },
  { id: "g08", name: "Flammkuchen", aufwand: "mittel", notiz: "", zuletztGekocht: null },
  { id: "g09", name: "Winzerplätzli", aufwand: "aufwaendig", notiz: "", zuletztGekocht: null },
  { id: "g10", name: "Fajitas", aufwand: "mittel", notiz: "", zuletztGekocht: null },
  { id: "g11", name: "Filetchüssi", aufwand: "aufwaendig", notiz: "", zuletztGekocht: null },
  { id: "g12", name: "Pouletschenkel im Ofen mit Kartoffeln und Gemüse", aufwand: "mittel", notiz: "", zuletztGekocht: null },
  { id: "g13", name: "Partyfilet mit Reis", aufwand: "aufwaendig", notiz: "", zuletztGekocht: null },
  { id: "g14", name: "Poulet Stroganoff", aufwand: "mittel", notiz: "", zuletztGekocht: null },
  { id: "g15", name: "Rindsgeschmortes mit Kartoffelstock", aufwand: "aufwaendig", notiz: "", zuletztGekocht: null },
  { id: "g16", name: "Schweinsfilet mit Alpkäsehaube", aufwand: "aufwaendig", notiz: "", zuletztGekocht: null },
  { id: "5b87c422-73b4-4d22-99ec-398c08b54087", name: "Gschnetzlets Wunder", aufwand: "mittel", notiz: "mit Reis", zuletztGekocht: null },
  { id: "7df1802d-0e7e-40a2-9067-91585dee32be", name: "Kartoffelgratin mit Schinkenwürfel", aufwand: "mittel", notiz: "", zuletztGekocht: null },
  { id: "4bed40c0-9ace-42bf-bf83-b65d8f1226c1", name: "Riz Casimir", aufwand: "mittel", notiz: "", zuletztGekocht: null },
  { id: "e86611e2-664f-4a41-bba5-12426dbf4804", name: "Ghackets mit Hörnli", aufwand: "schnell", notiz: "", zuletztGekocht: null },
  { id: "2165c73a-a07f-460f-a43b-3f8d5a0c11c3", name: "Fleischvögel mit Kartoffelstock", aufwand: "aufwaendig", notiz: "", zuletztGekocht: null },
  { id: "ab172f3b-2bd3-42d8-b189-a13991906140", name: "Hackfleischkrapfen", aufwand: "mittel", notiz: "", zuletztGekocht: null },
  { id: "cf69359e-303e-46fd-b5de-b9c5ed94edc1", name: "Poulet-curry Krapfen", aufwand: "mittel", notiz: "", zuletztGekocht: null },
  { id: "0f73f59e-91b7-4d42-b112-afc89883b07d", name: "Saltimbocca", aufwand: "aufwaendig", notiz: "", zuletztGekocht: null },
  { id: "2900ee1b-a22c-4f31-a01b-e53890b137ad", name: "Rahmschnitzel mit Beilage", aufwand: "mittel", notiz: "", zuletztGekocht: null },
  { id: "f30519e6-8e88-4fe6-a142-366a3f248ed6", name: "Filet im Teig", aufwand: "aufwaendig", notiz: "", zuletztGekocht: null },
  { id: "f6ddcfe0-f603-4f89-934f-16f7b6339398", name: "Rosmarinlamm mit Kartoffelgratin", aufwand: "aufwaendig", notiz: "", zuletztGekocht: null },
  { id: "2356d00e-1443-4273-be43-28b3654ebe31", name: "Pouletchnusperli mit Reis", aufwand: "schnell", notiz: "", zuletztGekocht: null },
  { id: "a942fcbe-9d18-4347-a1c9-3273de641fbe", name: "Lachs auf Lauch- und Rüeblibett", aufwand: "mittel", notiz: "", zuletztGekocht: null },
  { id: "e2b186cf-36aa-4c67-aa13-f17bb06bf50f", name: "Lachsteigwaren", aufwand: "schnell", notiz: "", zuletztGekocht: null },
  { id: "346813a3-fcd0-49f0-9565-2610a064bab7", name: "Nudelauflauf mit Schinkenwürfel und Rüebli", aufwand: "schnell", notiz: "", zuletztGekocht: null },
  { id: "662b7ae0-a750-4e17-85d3-c0eb03c4498b", name: "Spargelrisotto", aufwand: "schnell", notiz: "", zuletztGekocht: null },
  { id: "35a2e449-1d60-4734-80f9-339c190dabc3", name: "Partyfilet", aufwand: "aufwaendig", notiz: "", zuletztGekocht: null },
  { id: "b80701e9-12aa-4aaa-816f-51feb3c02067", name: "Schweinskoteletts mit Cranberries und Risotto", aufwand: "aufwaendig", notiz: "", zuletztGekocht: null },
  { id: "d0c4228c-4efa-47a8-a223-57f9385031fc", name: "Nüdeli mit Speck und Buwerli (Erbsen)", aufwand: "schnell", notiz: "", zuletztGekocht: null },
  { id: "05fc9422-dc85-491d-978e-835bda8827ff", name: "Pouletbrust “Pimientos”", aufwand: "mittel", notiz: "", zuletztGekocht: null },
  { id: "765f6674-d0a5-43a5-bcf5-ddd508d6ba2b", name: "Kalte Platte", aufwand: "schnell", notiz: "", zuletztGekocht: null },
  { id: "c35d60e3-b4e8-40ff-99ef-7e1c70d84507", name: "Rotes Thai-Curry mit Poulet", aufwand: "mittel", notiz: "", zuletztGekocht: null },
  { id: "0de99284-12fd-4767-8fa3-e6d894cb4ab4", name: "Asiatisch mit Poulet-minifilet", aufwand: "schnell", notiz: "", zuletztGekocht: null },
  { id: "g17", name: "Sherrygeschnetzeltes", aufwand: "mittel", notiz: "", zuletztGekocht: null },
  { id: "g18", name: "Schweinsnierbraten mit Bärlauchfüllung", aufwand: "aufwaendig", notiz: "", zuletztGekocht: null },
  { id: "g19", name: "Schweinsnierstück mit Honigglasur", aufwand: "aufwaendig", notiz: "", zuletztGekocht: null },
  { id: "g20", name: "Gefüllter Schweinsfiletbraten (mit Cranberries)", aufwand: "aufwaendig", notiz: "", zuletztGekocht: null },
  { id: "g21", name: "Pizza im Racletteofen", aufwand: "aufwaendig", notiz: "", zuletztGekocht: null },
  { id: "g22", name: "Raclette", aufwand: "aufwaendig", notiz: "", zuletztGekocht: null },
];
