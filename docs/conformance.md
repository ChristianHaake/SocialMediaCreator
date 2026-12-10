# Konformität mit dem haak3-Webapp-Standard (Shell)

Stand: 7. Dezember 2026. Bezug: `haak3-webapps`
(25_Development/standards/haak3-webapps) im Repository
`ChristianHaake/Agent-Memory`, Commit
`78557c38ca5150acdfec92a34dd62cfb2faa5fef`. Dieses Dokument beschreibt
ausschließlich Header und Footer der SocialMediaCreator-App. Der übrige
Redesign-Abgleich steht in [standard-conformance.md](standard-conformance.md),
die automatisierten Nachweise in [UI-OVERHAUL.md](UI-OVERHAUL.md).

## Lehrkräfte-Hinweise im Menü

Auf Betreiberwunsch vom 9. Dezember 2026 entfällt der Lehrkräfte-Icon-Button
im Header. Der ausgeschriebene Eintrag „Hinweise für Lehrkräfte“ steht im
Burger-Menü. Er öffnet denselben Dialog; beim Schließen kehrt der Fokus zum
sichtbaren Menüauslöser zurück. Ohne JavaScript führt der gleich beschriftete
Link direkt zur lokalisierten Lehrkräfteseite. Die folgenden Stände sind
historische Nachweise.

## Aktuelle Gestaltung nach FBG

Auf ausdrücklichen Betreiberauftrag orientieren sich Header und Footer jetzt
an der am 8. Dezember 2026 betrachteten Live-Vorlage https://fbg.haak3.de/.
Der Header verwendet einen 44-Pixel-Iconauslöser für das Menü und eine kompakte
Bedienzeile. Auf Mobil wird das vorhandene quadratische Logo eingesetzt;
Sprachwahl und Lehrkräfteaktion bleiben zugänglich beschriftet. Die Sprachwahl
zeigt auf Betreiberwunsch Fahnen; vollständige Sprachnamen bleiben als
zugängliche Namen der Optionen und als Tooltip erhalten.

Der Footer enthält links den haak3-Link und einen lokalisierten Hinweis auf die
lokale Verarbeitung. Rechts folgen Unterstützen als orange Kaffeeaktion,
Weitere Apps und das GitHub-Icon. Auf schmalen Bildschirmen stehen Attribution
und Aktionen in zwei klaren Zeilen. Eine zusätzliche Informationslinkleiste
entfällt. Datenschutz, Impressum und AGB stehen ausschließlich im Header-Menü;
diese Betreiberentscheidung ersetzt die frühere Vorgabe sichtbarer Rechtslinks
im Footer.

Das schmale Informationsmenü hat acht appbezogene Ziele. Doppelte Einträge für
Weitere Apps, Lehrkräfte und verantwortungsvollen Einsatz entfallen dort;
die Ziele bleiben im Footer, als Lehrkräfte-Button beziehungsweise im sichtbaren
Bildungshinweis erreichbar. Alle publizierten Routen bleiben erhalten.

`AppFooterContent` bildet diese Aufteilung als App-Adapter ab und rendert den
geteilten `CreatorFooter` (Identität, Support-Link, `MoreAppsLink`, GitHub-Aktion);
Elementklassen heißen `creator-footer__*`. Die synchronisierten Creator-Dateien bleiben unverändert.
Die folgenden Abschnitte dokumentieren frühere Umsetzungsstände.

## Korrektur der Shell-Vorgabe vom 8. Dezember 2026

Der Betreiber hat nach der Stage-Prüfung klargestellt: Informationslinks gehören
in ein Burger-Menü im Header; der bisherige volle Footer entspricht der Vorgabe
nicht. Die frühere Abnahme prüfte Linkbestand und Erreichbarkeit, aber nicht
diese gewünschte Informationshierarchie. Sie war dafür unzureichend.

Die App ergänzt deshalb `AppNavigationMenu`: ein natives, lokalisiertes
`details`-Menü mit Hilfe, Kontakt, Über, Lehrkräfteinformationen,
verantwortungsvollem Einsatz, Bildprüfung, Unterstützung, weiteren Apps und
Rechtstexten. Der Footer enthält Attribution, Datenschutz, Impressum, weitere
Apps, Unterstützen und das Repository-Icon. Die sichtbaren Datenschutz- und
Impressumslinks bleiben erhalten. Die untenstehende vollständige Footer-Linkliste
beschreibt den früheren Stand und wird durch diese Betreiberentscheidung ersetzt.

Das Menü schließt bei Linkwahl, Escape, Fokuswechsel nach außen und Klick
außerhalb. Escape stellt den Fokus auf den Auslöser zurück. Interne Navigation
bewahrt Eingaben; bei Rückkehr erhält der sichtbare Menüauslöser den Fokus.
Statische HTML-Seiten rendern dasselbe Menü und denselben reduzierten Footer;
die native Aufklappfunktion benötigt kein JavaScript.

Die synchronisierten Creator-Dateien bleiben unverändert. Die App ergänzt die
Navigation und reduziert ihren eigenen Footer-Linkslot. Dies ist eine bewusste
Betreiberabweichung von der bisherigen Vorgabe aller Informationslinks im Footer.

## Quelle der gemeinsamen Komponenten

Header und Footer stammen aus den geteilten Creator-Komponenten des
Agent-Memory-Standards, nicht aus einer Handkopie:

- `src/creator/CreatorShell.tsx` – `CreatorHeader`, `CreatorLanguageMenu`
- `src/creator/CreatorFooter.tsx` – `CreatorFooter`, `MoreAppsLink`
- `src/creator/creator-copy.ts` – lokalisierte Eigennamen, „Weitere Apps“, Neuer-Tab-Hinweis
- `src/creator/creator.css` – gemeinsame Shell- und Fokusregeln

Die Dateien werden über `scripts/sync-creator.mjs` synchronisiert; die
Hashes stehen in `creator-source.lock.json`. Manuell werden diese Dateien
nicht bearbeitet. Die App bindet die Komponenten in
`src/app/components/AppHeader.tsx` und `src/app/components/AppFooter.tsx`
ein und liefert eigene Inhalte, Labels und Zielframework.

## Erfüllte Vorgaben

### Header

| Vorgabe | Umsetzung | Nachweis |
| --- | --- | --- |
| App-Name und Logo, Logo nicht umfärben | `brand`-Link mit bestehendem Logo `/brand/smc-logo-blue-wide.png`, ohne Farbänderung | `tests/e2e/creator-header.spec.ts` |
| Identitätslink führt zum Startbereich und verliert keine Arbeit | Link auf `/`, Start/Arbeitsbereich bleibt erhalten | `tests/e2e/creator-header.spec.ts` |
| Lokale Verarbeitung wird communicate | Datenschutz-Badge „lokal“ in der Kontrollgruppe | `tests/e2e/app.spec.ts` |
| Sprache und Lehrkräfte-Steuerung in kompakter zweiter Gruppe, umbrechbar | `.header-meta__controls` mit Flex-Wrap, Badge und Sprachmenü nebeneinander | `tests/e2e/creator-header.spec.ts` |
| Kompaktes, beschriftetes Sprachmenü mit vollständigen Namen, ohne Flaggen | natives `<select>` mit „Deutsch“, „English“, „Français“, „Español“, „Nederlands`, Label „Sprache“ | `tests/e2e/creator-header.spec.ts` |
| Sprachwechsel erhält Inhalt und übersetzt Oberfläche | `selectOption`-Wechsel im Test, Dokumentensprache und Fehler folgen der Auswahl | `tests/e2e/creator-header.spec.ts`, `tests/e2e/app.spec.ts` |
| Nur implementierte Übersetzungen anbieten | alle fünf Gebietsschemas sind vollständig umgesetzt und im Menü sichtbar | `tests/e2e/click-test.spec.ts` |
| Sprachmenü mindestens 44 × 44 px | Bounding-Box-Prüfung für Höhe und Breite | `tests/e2e/creator-header.spec.ts` |
| Native Auswahl bevorzugt | `<select>` statt Button-Gruppe | `src/creator/CreatorShell.tsx` |

### Footer

| Vorgabe | Umsetzung | Nachweis |
| --- | --- | --- |
| Links auf Hilfe, Kontakt, Über, Support, AGB, Datenschutz, Impressum | alle Links im `<nav>` mit lokalisierten Routen | `tests/e2e/click-test.spec.ts` |
| Zurückhaltende haak3-Attribution verlinkt auf `https://haak3.de/` | Credit-Block „SocialMediaCreator · Projekt von haak3“, Link im neuen Tab mit `noopener noreferrer` | `tests/e2e/creator-footer.spec.ts` |
| „Weitere Apps“ lokalisiert, mit beschreibendem zugänglichen Namen und 44 px Ziel | `MoreAppsLink` aus dem Standard: sichtbarer lokalisierter Text als zugänglicher Name, `aria-description` mit Neuer-Tab-Hinweis | `tests/creator/creator-footer-contract.ts`, `tests/e2e/creator-footer.spec.ts` |
| „Weitere Apps“ bleibt bei 320 px und 360 px sichtbar | Vertragsprüfung in beiden Breiten, kein horizontaler Überlauf | `tests/e2e/creator-footer.spec.ts` |
| Support bleibt sichtbar beschriftet, gefüllte Aktions-Orange, dekoratives Kaffee-Icon, ≥ 44 px | `.creator-footer__support` mit `background: var(--primary)` (#b84a00), weißer Text, Label „Unterstützen“, Icon `aria-hidden` | `tests/e2e/ui-family.spec.ts`, `tests/e2e/creator-footer.spec.ts` |
| Support führt auf die interne Support-Seite | `/unterstuetzung` | `tests/e2e/click-test.spec.ts` |
| Repository-Link nur bei bestätigter öffentlicher Sichtbarkeit, Icon mit lokalisiertem zugänglichen Namen, Tooltip, ≥ 44 px, neuer Tab | Icon-Link mit `aria-label="SocialMediaCreator: Quellcode auf GitHub"`, Tooltip bei Hover und `:focus-visible`, `noopener noreferrer` | `tests/e2e/ui-family.spec.ts` |
| Rechtstexte nicht in ein Menü auslagern, sichtbar bleiben | alle Rechtslinks bleiben im sichtbaren Navigationsbereich, auch bei 320 px | `tests/e2e/creator-footer.spec.ts` |
| Labels, Reihenfolge und Routennamen bleiben je Sprache konsistent | zentrale `footer.*`-Schlüssel in fünf Sprachen | `src/i18n/*.ts` |

### Gemeinsame Konventionen

- Druck: Header und Footer werden im Druckbild ausgeblendet (`@media print`).
- Tastaturbedienung: sichtbarer Fokusrahmen (`outline: 2px solid currentColor`) an
  allen Footer-Links, am Sprachmenü und an Header-Links.
- Keine eingebetteten Drittanbieter-Skripte, Tracking oder Embeds im Footer.

## Dokumentierte Abweichungen

1. **Keine Tagline im Header.** Der Standard empfiehlt (SHOULD) einen kurzen
   funktionalen Slogan neben Name und Logo. Die SocialMediaCreator trägt den
   Namen bereits im Logo; der Referenz-Pilot des Standards führt keine
   Tagline. Der Slogan bleibt deshalb entfallen, statt die Kopfzeile zu
   überladen. Der vorhandene Sloganschlüssel `app.tagline` wird derzeit nicht
   gerendert.
2. **Kein Link auf Beispielprojekte im Footer.** Der Standard verlangt den
   Beispiel-Link nur, „when the app ships examples“. Die App liefert keine
   öffentliche Beispielseite aus; die vorhandenen Beispielmaterialien liegen
   als interne Dokumentationsdateien vor und sind keine öffentliche Seite.
   Der Link entfällt daher, statt auf ein nicht vorhandenes Ziel zu zeigen.
3. **CreatorDialog und CreatorStatus werden nicht übernommen.** Der gemeinsame
   Creator-Standard führt zusätzlich Dialog- und Statuskomponenten. Die
   SocialMediaCreator hat bereits eigene, vertragstaugliche Dialoge mit
   Fokusfalle und Rückgabefokus. Der Sync umfasst deshalb nur Shell-Komponenten;
   eine spätere Umstellung bleibt eine eigene, getrennte Entscheidung.

## Nachprüfung vom 8. Dezember 2026

Die technischen Befunde aus dem Code-Audit werden in
[Audit-Korrekturen und erneute Abnahme](AUDIT-FIXES-2026-12-08.md) einzeln
nachgewiesen. Die statische Shell rendert nun denselben lokalisierten Footer
wie React. Ohne JavaScript ersetzen Links mit vollständigen Sprachnamen das
interaktive Select; ohne übersetzte Entsprechung führen sie zur Lehrkräfteseite
der gewählten Sprache. So bleibt die Sprachwahl ohne JavaScript bedienbar.
Gefüllte Footeraktionen verwenden einen kontrastreichen appseitigen Fokus,
ohne die synchronisierten Standarddateien zu verändern.

## Offene, nicht automatisiert prüfbare Punkte

- Bedienung auf echten Geräten (iPhone/iPad), installierte PWA, Safari-Offline,
  200-%-Zoom und Screenreader-Ausgabe bleiben manuell zu prüfen.
- Die Firefox-Abdeckung läuft in der Linux-CI; lokal ist Firefox in der
  macOS-Sandbox nicht startbar.
- Die Betreiberprüfung der Übersetzungen (Rechtstexte und neue Footer-Labels
  in `fr`, `es`, `nl`) steht aus.
