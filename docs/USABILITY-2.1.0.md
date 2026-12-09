# Usability-Prüfung für 2.1.0

## Methode und Aussagegrenze

Dies ist eine technische Prüfung aus Nutzersicht: aufgabenbasierte Browsertests,
Tastatur- und Fokusprüfung sowie manuelle Sichtkontrolle. Es gab keine externen
Testpersonen, keine gemessenen Erfolgsquoten oder Bearbeitungszeiten und keine
SUS-Befragung. Ein vollständiger Usability-Test mit der Zielgruppe wird damit
nicht behauptet.

## Geprüfte Nutzeraufgaben

| Aufgabe | Nachweis |
| --- | --- |
| Format wählen, Inhalt bearbeiten und Vorschau prüfen | Automatisierte Abläufe für Foto-Post, Messenger und Mikroblog, Desktop und schmale Ansichten. |
| Sprache über eine Fahne wechseln | Fünf Flaggen; vollständige zugängliche Sprachnamen, native Tastaturbedienung und Erhalt des eingegebenen Inhalts. Deutsch/Französisch und Rückkehr aus der Hilfe zusätzlich manuell im Browser geprüft. |
| Hilfe finden und zur laufenden Arbeit zurückkehren | Menü, lokalisierte Hilfe, Überschriftenfokus, geschlossener Menüstatus und erhaltener Entwurf. |
| Projekt mit Bildern sichern und laden | Tatsächliche `.smc`-Downloads und Wiederherstellung; ungültige Archive ersetzen die aktuelle Arbeit nicht. |
| Ergebnis weitergeben | Tatsächliche JPG-, PNG- und PDF-Downloads, Exporthinweis und Bildinhalt; unveränderlicher Stand beim Exportstart. |
| Auf Mobil an Aktionen gelangen | Ansichten bei 320, 360 und 390 Pixeln; Editor/Vorschau-Wechsel, normale Scrollbedienung und erreichbare Aktionsflächen. |
| Fehlbedienung und Speicherfehler überstehen | Abbrechen destruktiver Dialoge, ungültige Bilddateien, fehlgeschlagene Speicherung und echte Projektdatei als Ausweg. |
| Zwischen Formaten und Tabs wechseln | Erhalt des Messengerentwurfs, alleiniger schreibender Editor und Übergabe des gespeicherten Zustands. |
| Nach einer App-Aktualisierung weiterarbeiten | Speicherabschluss und offene Uploads/Exporte vor Reload; blockierter Reload bei Speicherfehler. |
| Ohne JavaScript Informationen lesen | Vorgerenderte lokalisierte Seiten, fünf Fahnenlinks in einer Reihe, Menü und rechtliche Ziele erreichbar. |

Die aktuelle Produktionsprüfung vom 9. Dezember 2026 umfasst 138 bestandene
Browsertests und 66 HTTP-Prüfungen. Zwei WebKit-Offline-Emulationsfälle wurden
planmäßig übersprungen; beide bestanden in Chromium. Header, Menü und
Lehrkräftedialog wurden zusätzlich auf Desktop und Mobil visuell geprüft,
einschließlich Fokus-Rückgabe und eines erhaltenen Entwurfs aus der Altversion.

Details stehen im [Produktions-Prüfprotokoll](PRODUCTION-VERIFICATION-2026-12-09.md).
Das frühere Stage-Prüfprotokoll bleibt als historischer Nachweis erhalten.

## In dieser Prüfung korrigiert

- Die Fahnenwahl behält verständliche zugängliche Namen und einen Tooltip mit
  dem vollständigen Sprachnamen.
- Die statische mobile Sprachleiste brach zunächst unnötig auf mehrere Zeilen
  um. Alle fünf 44-Pixel-Ziele stehen jetzt bei 320 Pixeln in einer Reihe.
- Ein diagnostischer `pagehide`-Eingriff aus einem anderen Arbeitszweig wurde
  aus dem Release-Kandidaten entfernt. Er konnte wartende Lock-Anfragen
  abbrechen und stellte nach einer Browser-Cache-Rückkehr keine erneute
  Sperre sicher. Der zuvor geprüfte Lock-Hook bleibt erhalten.

## Offen

Moderierte Tests mit Lehrkräften und Lernenden, echte Smartphone-/Tablet-
Bedienung, installierte Alt-PWA auf Hardware, echter 200-%-Browserzoom und
Screenreader-Ausgabe bleiben offen. Browseransichten und DOM-Prüfungen ersetzen
diese Nachweise nicht. Fahnen zeigen hier die fünf unterstützten
Oberflächensprachen; der vollständige Name bleibt für Hilfstechniken verfügbar.
