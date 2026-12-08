# Audit-Korrekturen und erneute Redesign-Abnahme

Stand: 8. Dezember 2026. Bezug: [Audit mit 16 Befunden](AUDIT-2026-12-08.md).
Die Korrekturen wurden im bestehenden Arbeitsbaum umgesetzt. Bestehende fremde
Änderungen und Diagnoseprogramme wurden erhalten. Es wurden keine neuen
Abhängigkeiten hinzugefügt und keine Produktionsbereitstellung vorgenommen.

## Code-Audit: Zuordnung aller 16 Befunde

| Nr. | Korrektur | Nachweis |
| --- | --- | --- |
| 1, P1 | Mobile Vorschau hat keine abschneidende Höhenbegrenzung mehr. Die Aktionsleiste folgt im normalen Seitenfluss. | `audit-ui.spec.ts`: alle sechs Aktionen bei 320 × 720 und 390 × 844 mit Pointer-Treffertest, tatsächlichem Laden/Speichern und JPG-/PNG-/PDF-Downloads. |
| 2, P1 | Erst ein validierter und bestätigter Import invalidiert den Restore seines Zielmoduls. Andere Module werden weiterhergestellt. | Tests für ungültige und abgebrochene Importe, verzögerte Archivprüfung und parallelen Restore eines anderen Moduls. |
| 3, P1 | Alle appgesteuerten Reloads verlangen erfolgreichen Speicherabschluss. Fehler und Timeout halten den Editor offen. Die Eingaben sind während der abschließenden Speicherung über `inert` gesperrt. | PWA-Hooktests für Fehler, Timeout, Wiederholung, Reset ohne Abmelden bei Fehler und bereits aktivierten Worker; PWA-Browsertest. |
| 4 | Der Export kopiert Inhalt und Breite synchron vor dem Bibliotheksimport und beginnt sofort mit dem Einlesen seiner Bildquellen. | Verzögerter Import im Controller-Test: Modulwechsel ändert weder Bild, Text, Breite, Dateiname noch Modulzuordnung des Snapshots. Bestehende Export-Browsertests prüfen Bildpixel und Marker. |
| 5 | Module besitzen eine Upload-Generation; Ergebnisse werden zusätzlich gegen aktuelle Profil-, Post-, Medien- und Kommentar-IDs geprüft. Alte Ergebnisse geben ihre Objekt-URL frei. Normale Formatwechsel dürfen gültige Uploads weiterlaufen lassen. | Hook-/Feldtests für Reset, Ersatz, Löschung vor React-Commit, Unmount/Remount und neuere Uploads. Reload wartet auf die bestätigte Bildübernahme. |
| 6 | Web Locks erlauben genau einen schreibenden Editor je Browserprofil und Ursprung. Weitere Editortabs warten und übernehmen nach Freigabe den gespeicherten Stand. Direkt geöffnete Inhaltsseiten benötigen keine Sperre und greifen nicht auf Sitzungen zu. | Hooktests für Exklusivität, Übergabe, StrictMode, Abbruch und fehlende API. Browsertest öffnet einen zweiten Editor und Datenschutz, schließt den ersten Editor und bearbeitet den wiederhergestellten Stand weiter. |
| 7 | Die automatische 24-Stunden-Löschung entfällt. Sitzungen bleiben bis zum ausdrücklichen Löschen erhalten; Browser können Website-Daten unabhängig entfernen. | Browsertest setzt `savedAt` auf 48 Stunden zuvor und prüft Wiederherstellung sowie Folgeänderung. README und Datenschutzhinweise in fünf Sprachen erklären die Aufbewahrung. |
| 8 | Der Messenger-Entwurf liegt im Appzustand und überlebt Formatwechsel. Reset berücksichtigt ungesendeten Text und verlangt Bestätigung. Erfolgreicher Projektimport und bestätigter Reset leeren den Entwurf gezielt. | App- und Browsertest wechseln Messenger → Mikroblog → Messenger und prüfen Abbruch/Bestätigung des Resets. |
| 9 | Der Supportlink verwendet eine appseitige kontrastreiche Fokusfarbe statt weiß auf weiß. | Tastatur- und Kontrastprüfung in Chromium/WebKit bei 320, 360, 390, 768 und 1440 Pixeln. |
| 10 | Exportauslöser werden auch bei Pointerbedienung erfasst. Während des Exports gibt es ein stabiles Fokusziel; nach Abbruch/Abschluss kehrt der Fokus sinnvoll zurück. Ein dauerhaft montierter höflicher Status meldet die Dateibereitstellung. | Controller-Tests für Pointerauslöser, Abbruch, Beschäftigungszustand und Rückfokus nach verzögertem Export; Browser prüfen tatsächliche Downloads. |
| 11 | Der SEO-Generator rendert denselben `AppFooterContent` wie React, mit lokalisierten Pflichtlinks und Attribution. Ohne JavaScript stehen vollständige Sprachnamen als navigierbare Links bereit. | Buildprüfung sämtlicher generierter Shells; Browser mit deaktiviertem JavaScript bei 320 Pixeln. |
| 12 | Editorcontainer verwenden geeignetes Clipping, ohne den Sticky-Kontextkopf an einen ungescrollten Vorfahren zu binden. | Browser scrollen bis Medien/Kommentare bei 390 und 1280 Pixeln und prüfen die tatsächliche Position des Kontextkopfs. |
| 13 | Die Beitragsauswahl hat `aria-pressed` und ein sichtbares lokalisiertes Aktiv-Label. | Browser prüfen Auswahlwechsel und die Beschriftung unabhängig von der Farbe. |
| 14 | Neue Regressionen prüfen echte Pointer-Erreichbarkeit, Downloads, Speicherrennen, Tabwechsel und Kontraste. Analytics-Anfragen werden im Test deterministisch beantwortet. | `audit-ui.spec.ts`, `audit-data.spec.ts` und gezielte Hooktests; bestehende Tests wurden an die korrigierten Zustände angepasst. |
| 15 | Die doppelte Produkteinführung, zusätzliche Modulüberschrift und wiederholte Beschreibung entfallen. Mobile Abstände und Orientierung sind kompakter. Bildungszweck und schließbare Orientierung bleiben vorhanden. | Visuell bei 390 × 844 nachgeprüft: Editorbeginn und Ansichtswahl liegen jetzt im ersten Bildschirm. |
| 16 | Unbenutzte `.language-switch`-Regeln wurden entfernt. | Repositorysuche findet keine alte Sprachbutton-Steuerung mehr. |

## Zusätzliche Absicherung aus der Integration

Ein Reload wartet auch auf bereits laufende Projektimporte und Dateisicherungen.
Importzustand und Bilder werden vor Abschluss der Operation übernommen. Während
der abschließenden Speicherung verhindert `inert` neue Bedienaktionen. Die
Workeraktivierung selbst sperrt den Editor nicht dauerhaft, wenn kein wartender
Worker mehr vorhanden ist. Beim tatsächlichen Controllerwechsel folgt eine neue
Prüfung; ein zuvor blockierter Reload kann danach direkt wiederholt werden.

Ein noch nicht hinzugefügter Messengertext gehört weiterhin nicht zum
Projektarchiv. Dies wird im Formular erklärt. Er verhindert appgesteuertes
Neuladen, statt bei einem Update verloren zu gehen. In diesem Fall fordert die
Fehleranzeige zum Hinzufügen auf und bietet keine vermeintlich vollständige
Dateisicherung dieses Entwurfs an.

Direkt geöffnete Inhaltsseiten behalten die PWA-Registrierung und den
Updatehinweis, ohne einen Editor-Lock zu belegen. Ihr Lehrkräftedialog verlinkt
auf die passende Sprachfassung. Innerhalb einer bereits geöffneten
Bearbeitungssitzung bleibt die vorhandene Navigation mit Zustandserhalt bestehen.

## Erneute Redesign-Validierung

Die acht synchronisierten Creator-Dateien stimmen weiterhin mit den Hashes des
gepinnten Standards überein. Fokuskorrekturen erfolgen in der App-CSS. Der
statische Footer und der React-Footer verwenden dieselbe Komponente und dieselben
Übersetzungen. Ohne JavaScript ersetzen Sprachlinks das interaktive Select;
fehlt die Übersetzung einer konkreten Seite, führt die Sprachwahl zur
Lehrkräfteseite dieser Sprache.

Die Aufgabenprüfung umfasst Bearbeiten, Vorschau, Dateisicherung, Import,
Bild-/PDF-Export, Auswahl, Navigation, lokale Wiederherstellung, Mehrtab-Schutz
und PWA-Versionswechsel. Die zuvor bestätigte mobile Exportblockade und die
unsichtbare Fokusmarkierung sind korrigiert. Der gekürzte Einstieg wurde im
Browser zusätzlich visuell kontrolliert.

Dokumentierte Abweichungen bleiben ausdrücklich bestehen: kein eigener
Hell-/Dunkel-Schalter für die Anwendungschrome, keine Header-Tagline und
ISO-Textfelder statt nativer Datums-/Zeitfelder. Letztere besitzen sichtbare
Formathinweise und geprüfte Validierung. Die bestehenden Simulationsthemen
bleiben erhalten.

## Prüfgrenzen

Firefox scheitert auf dieser macOS-Laufzeit vor dem Seitenaufruf: Der begrenzte
Starttest meldet einen Launch-Timeout sowie Fehler bei Sandbox-Erweiterung und
Framebuffer. Daraus folgt kein bestandenes Firefox-Ergebnis und kein bestätigter
Anwendungsfehler. Echte iPhone-/iPad-Bedienung, installierte Alt-PWA auf Hardware,
echter 200-%-Browserzoom, Screenreader-Ausgabe und Betreiberfreigaben für
Rechtstexte/Analytics bleiben offen. Es wurde keine vollständige rechtliche oder
geräteübergreifende Freigabe behauptet.

## Abschließende Prüfergebnisse

- **179/179 Unit-/Komponententests in 22 Dateien bestanden** im vollständigen
  Lauf vor dem Stage-Commit (`npm test -- --maxWorkers=1`, Node 22.23.3).
  Tastaturbedienung und Eingabelimits sind zusätzlich durch eigenständige
  Komponenten- und Browsertests abgedeckt.
- **Chromium/WebKit: 138 bestanden, 4 dokumentiert übersprungen, 0 Fehler** im
  abschließenden vollständigen Lauf mit 142 Fällen. Übersprünge betreffen
  browserabhängige IndexedDB-Blob-Fixtures und Offline-Emulation; sie sind keine
  bestätigten Geräteprüfungen.
- **Lint mit `--max-warnings=0`, TypeScript und Produktionsbuild bestanden.**
- **SEO-Buildprüfung bestanden:** 29 kanonische URLs, lokalisierte statische
  Shells, Weiterleitungen, 404, Sitemap, Robots und Host-noindex.
- **Creator-Referenz: 8/8 Hashes unverändert und passend.**
- **Visuelle Nachprüfung:** 390 × 844 im Browser. Alle sechs Aktionen lagen nach
  normalem Seitenscroll sichtbar in der Vorschau; die Seite hatte keinen
  horizontalen Überlauf. Die Browserregressionen decken zusätzlich 320, 360,
  768 und 1440 Pixel sowie lange Editorbereiche ab.

Verwendet wurde Node 22.23.3. Browserläufe verwendeten temporäre Konfigurationen
mit eigenen Loopback-Ports; die Repository-Portkonfiguration blieb unverändert.
Externe Analytics-Antworten wurden ausschließlich innerhalb der Tests ersetzt.

**Ergebnis:** Die 16 technischen Auditbefunde sind behoben und anhand der
jeweiligen Nachweise erneut geprüft. Die oben beschriebenen Betreiber-, Geräte-
und Soll-Abweichungen begrenzen weiterhin die vollständige Redesignfreigabe.

Commit, Stage-Deployment und Live-Nachprüfung sind im
[Stage-Prüfprotokoll](STAGE-VERIFICATION-2026-12-08.md) dokumentiert.
