# Was koche ich heute?

Web-App (PWA), die aus einer eigenen Gerichteliste zufällige Vorschläge macht.
Kein Framework, kein Build-Schritt: reines HTML, CSS und JavaScript (ES-Module).

## Struktur

| Datei | Zweck |
|---|---|
| `index.html` | Grundgerüst der Oberfläche (3 Ansichten + Dialog) |
| `style.css` | Gestaltung, mobile first |
| `app.js` | Zustand, Rendern, Event-Handler – verbindet alles |
| `logic.js` | Auswahllogik als reine Funktionen (filtern, ziehen, Sperrfrist) |
| `logic.test.js` | Tests für die Logik |
| `storage.js` | Speichern im Browser (localStorage), Backup-Export/-Import |
| `config.js` | Auswahllisten (Küchen, Aufwand, Typ), Anzahl, Sperrfrist |
| `data.js` | Startliste – **Platzhalter, durch echte Gerichte ersetzen** |
| `sw.js`, `manifest.json`, `icon*` | PWA: Offline-Betrieb und Installation auf dem Homescreen |

Datenfluss: `state` in app.js → `render…()` zeichnet die Oberfläche →
Klick ändert `state` und speichert → `render…()` erneut.

## Lokal starten

ES-Module und Service Worker funktionieren **nicht** per Doppelklick (`file://`).
Es braucht einen kleinen lokalen Server:

```bash
cd was-koche-ich
python3 -m http.server 8000
# dann im Browser: http://localhost:8000
```

Alternativ in VS Code die Erweiterung «Live Server».

## Tests

```bash
node --test logic.test.js
```

Prüft Filter, Zufallsauswahl (inkl. Gleichverteilung) und Sperrfrist (inkl. Uhrzeit und Zeitumstellung).

## Aufs Handy bringen

Die App muss über **https** erreichbar sein, damit sie installierbar ist. Am einfachsten:

1. Repository auf GitHub anlegen und die Dateien pushen.
2. *Settings → Pages → Deploy from branch* (z.B. `main`, Ordner `/root`).
3. Auf dem Handy die Adresse `https://<user>.github.io/<repo>/` in Chrome öffnen
   → Menü → *Zum Startbildschirm hinzufügen* (iPhone: Safari → Teilen → *Zum Home-Bildschirm*).

Hinweis: Die Gerichte liegen nur im Browser des jeweiligen Handys.
Darum ab und zu über *Backup* exportieren.

## Ideen für danach

- Gewichtete Auswahl: Je länger ein Gericht nicht gekocht wurde, desto wahrscheinlicher wird es.
- Wochenplan-Modus (7 Gerichte auf einmal, mit Einkaufsnotiz).
- Saison-Tag (z.B. Raclette nur im Winter).
- Geteilte Liste für die ganze Familie (Backend nötig, z.B. Google Sheet oder Supabase).
