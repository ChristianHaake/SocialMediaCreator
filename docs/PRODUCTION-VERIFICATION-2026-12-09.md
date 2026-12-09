# Produktionsprüfung — 9. Dezember 2026

Ziel: https://smc.haak3.de/.
Funktionsstand: `b7da92c317e3fa225d0b4cc0b15ce4eb0f959b4c` auf `main`,
gemergt über [PR #83](https://github.com/ChristianHaake/SocialMediaCreator/pull/83).
Der Build entspricht bytegenau dem geprüften Kandidaten `ebe971c`.

Cloudflare Worker: `socialmediacreator`.
Version: `aca5501b-dfbe-4cfd-8b35-f60e46f99c1c`, 100 % Traffic, Tag `b7da92c`.
Vorherige Version als Rückfallziel: `9dd4e81e-a79d-45ea-a48f-ad47340c9f92`.
Dies dokumentiert die Auslieferung zum Prüfzeitpunkt.

## Quellstand-CI

[Erfolgreicher Lauf 48189538889](https://github.com/ChristianHaake/SocialMediaCreator/actions/runs/48189538889):
179 Unit-/Komponententests, 208 Browserfälle in Chromium, Firefox und WebKit
bestanden, 11 dokumentierte Browser-/Fixture-Ausnahmen übersprungen.
Lint, TypeScript/Build, SEO und Audit der Produktionsabhängigkeiten bestanden.

## Direkte Prüfung auf Produktion

- 66 HTTP-, Routing- und Auslieferungsprüfungen bestanden.
- Haupt-JavaScript, Laufzeit-JavaScript, CSS und Service Worker bytegenau
  mit dem geprüften Build verglichen. Kein `noindex`-Header auf Produktion.
- Chromium: 70/70 Browsertests bestanden.
- WebKit: 68 bestanden, zwei Offline-Emulationsfälle planmäßig übersprungen:
  Offline-PDF-Reexport und Offline-App-Shell/Support. Beide bestanden in Chromium.
- Gesamt: 138 bestanden, zwei übersprungen, keine Fehler.
- Die lokale PWA-Update-Fixture wurde im Live-Lauf ausgeschlossen; ihre
  automatisierte Abdeckung gehört zur Quellstand-CI.

Geprüfte Aufgaben: Foto-Post, Messenger und Mikroblog bearbeiten; Vorschau und
Sprachwechsel; `.smc` speichern/laden; JPG, PNG und PDF exportieren;
Bildverifikation; Dialoge abbrechen; Entwürfe wiederherstellen und zwischen Tabs
übergeben; Informationsseiten und Browsernavigation ohne Inhaltsverlust.

## Sichtkontrolle und Update

Desktop 1280 Pixel und Mobil 320/390 Pixel: Flagge und Burger im Header,
alle Menüeinträge sichtbar, keine horizontale Überbreite. „Hinweise für
Lehrkräfte“ öffnet den Dialog aus dem Menü. Schließen gibt den Fokus an den
sichtbaren Menüschalter zurück. Mobile Projekt-/Exportaktionen und Footer
passen in die Ansicht.

Ein fiktiver Entwurf wurde vor dem Deployment in der bisherigen App gespeichert.
Nach Verlassen und erneutem Öffnen zeigte die neue Version denselben Text:
„Produktionsprüfung: Dieser Entwurf muss nach dem Update erhalten bleiben.“
Der Browsercache wurde dafür nicht gelöscht.

## Dokumentationsscreenshots

Am 9. Dezember direkt auf Produktion aufgenommen, mit fiktiven Beispieldaten:

- [Desktop-Arbeitsbereich, 1440 × 1000](assets/social-media-creator-desktop.png)
- [Desktop-Burger-Menü](assets/social-media-creator-desktop-menu.png)
- [Mobile Gesamtvorschau, Ansichtsgröße 390 × 844](assets/social-media-creator-mobile.png)
- [Mobiles Burger-Menü](assets/social-media-creator-mobile-menu.png)

## Grenzen

Browserautomation und Sichtkontrolle ersetzen keinen Usability-Test mit
Lehrkräften und Lernenden. Physische Mobilgeräte, Screenreader-Ausgabe,
200-%-Browserzoom und eine installierte Alt-PWA auf Hardware wurden nicht
geprüft. Methodik: [Usability-Prüfung](USABILITY-2.1.0.md).
