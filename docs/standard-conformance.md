# haak3-Standard: Redesign-Abgleich

## Technische Nachprüfung vom 8. Dezember 2026

Die 16 technischen Auditbefunde und ihre Korrekturen sind im
[erneuten Abnahmebericht](AUDIT-FIXES-2026-12-08.md) einzeln zugeordnet.
Mobile Projekt-/Exportaktionen, unveränderliche Exportaufnahmen, sichere
Import-/Reloadpfade, Uploadlebenszyklus, Mehrtab-Schutz, Aufbewahrung,
Nachrichtenentwürfe, Fokus und aktive Beitragsauswahl wurden nachgebessert.
Die statische Auslieferung nutzt denselben Footer wie React.

Die älteren Planangaben zu nativen Datum-/Zeitfeldern bleiben eine ausdrücklich
dokumentierte Abweichung: Der aktuelle Editor verwendet ISO-Textfelder mit
sichtbaren Formathinweisen und eigener Validierung. Die Tests sichern gültige
und ungültige Eingaben sowie normale Textauswahl ab. Diese Änderung ersetzt
keine gerätespezifische mobile Eingabeprüfung.

Die unten aufgeführten Betreiber- und Gerätefreigaben bleiben offen.
Eine vollständige Konformität über diese Grenzen hinaus wird nicht behauptet.

## Vorheriger Abnahmestand

Stand: 7. Dezember 2026. Referenz: [haak3-Webapp-Standard](https://github.com/ChristianHaake/haak3-webapp-standard). Automatisierte Nachweise und offene manuelle Prüfungen stehen in [Redesign verification](UI-OVERHAUL.md). Das Redesign ist seit dem 6. Dezember 2026 in Produktion. Vollständige Konformität ist weiterhin nicht festgestellt.

## Umgesetzt

- Gemeinsame App-Shell mit Logo, Aufgabenbereich, Hilfe, Kontakt, Unterstützung und sichtbaren Rechtslinks; öffentlicher GitHub-Link ohne eingebettete Drittanbieter-Skripte.
- Direkter Editor mit Live-Vorschau auf Desktop und explizitem Editor-/Vorschau-Wechsel auf schmalen Bildschirmen. Bestehende Simulationsthemen bleiben erhalten.
- Interne Inhaltsseiten mit direktem URL-Aufruf, Rückweg, Seitentitel und Fokusführung. Kritische Aktionen und Status sind zugänglich beschriftet; zentrale Touchziele sind mindestens 44 CSS-Pixel hoch.
- Fünf Sprachen mit Eigennamen im Sprachmenü. Dokumentensprache, Inhaltsseiten, Beispielprojekte, Fehler und Exportbeschriftungen folgen der Auswahl, ohne Eingaben zu löschen.
- Bestehendes Projektformat, Persistenzschlüssel und Exportverhalten bleiben erhalten. Die neue Oberfläche nutzt keine zusätzliche UI-Bibliothek und keinen Frameworkwechsel.

## Ausnahmen und Freigabegrenzen

- Cloudflare Web Analytics ist bereits Teil des Hostings und der Datenschutzhinweise. Die Betreiberprüfung dieser bestehenden Ausnahme bleibt offen.
- Die Anwendungschrome bietet noch keine eigene Hell-/Dunkel-Präferenz. Die Light-/Dim-/Dark-Modi gelten nur für Simulationen. Dies bleibt eine dokumentierte Abweichung vom empfohlenen Erscheinungsbild-Schalter.
- Die neuen rechtlichen Sprachfassungen sind Entwürfe. Betreiberprüfung ist erforderlich.
- Echte iPhone-/iPad-Bedienung, installierte PWA-Aktualisierung, Safari-Offlineverhalten, 200-%-Zoom, Screenreader und ein Firefox-Reload mit gespeicherten Projektdaten sind weiterhin offen und wurden durch die Produktionsveröffentlichung nicht verifiziert. Die übrigen Firefox-E2E-Tests bestanden in Linux-CI.

PR #77 ist gemergt und getestet; die Brücken-Version liest Blob- und Byte-Sitzungen und ist das empfohlene Rollback-Ziel. Manuell gespeicherte `.smc`-Archive mit `fr`, `es` oder `nl` bleiben eine bekannte Kompatibilitätsgrenze. Die manuelle Betreiberprüfung ist offen.


## Shell alignment — 2026-12-10

Header, footer, information-menu order, contact and support layouts now follow
SocialMediaCreator's rendered support-page reference. The header measures 92px
on desktop and 65px on mobile. Reading cards are 800px wide on desktop with
16px outer gutters at 320px. Contact headings use 32px/20px; the support page
preserves the operator-selected 32px title, large invitation, warm hero,
coffee action and separate non-financial feedback section. This visible title
size intentionally follows the requested live reference over the draft's
small-title example. App logos, existing routes and product-specific text remain.

Information routes are ordered Help, Examples where available, About,
Educator guidance where applicable, Contact, Support, followed by separated
legal routes and secondary tools. The compact footer groups haak3/local
processing, Support, More apps, then the existing public-repository link.

These are local implementation and browser-verification changes, not a
production deployment or a claim of full accessibility conformance.

## Dependency security — 2026-12-10

The development dependency tree was refreshed to address the 34 open Dependabot
alerts (24 affected packages in the npm audit summary). Direct runtime package
versions remain unchanged. The secure tooling baseline is typescript-eslint
8.75.0, Vitest 4.1.12 and Wrangler 4.173.0; the lockfile also updates their
transitive dependencies.

Workbox 7.4.1 still requests an affected Glob release, so a scoped override pins
`workbox-build > glob` to 14.0.6, the patched version for
[GHSA-c6wh-w8c3-cv3g](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g).
Keep the override until Workbox's supported range includes a secure release.
The existing PWA plugin and Workbox versions are retained.

npm 10's resolver failed with an internal `edgesOut` error, including in an
isolated clean resolution. The lockfile was therefore resolved with npm 11,
then installed successfully using Node 22.23.3/npm 10.9.9 without force or
legacy-peer-dependency flags. Full npm audit reports zero vulnerabilities.
Local verification passed 184 unit tests, strict lint, the production/PWA build,
29 canonical SEO routes and Wrangler's deployment dry-run.

CI now audits all dependencies, including development tools, and fails on low
or higher severity advisories instead of checking production dependencies only.
