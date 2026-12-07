# Redesign verification

Stand: 7. Dezember 2026. Redesign und SEO-Umsetzung sind am 6. Dezember 2026 nach `main` gemergt und in Produktion veröffentlicht worden. Dieses Dokument trennt bestandene Release-Prüfungen von weiterhin offenen manuellen Geräte- und Betreiberprüfungen.

## Produktionsrelease vom 6. Dezember 2026

- `stage` wurde nach `main` gemergt. Der Merge-Commit `e946517` vereint die verifizierten Stage-Arbeit (SEO-Statik, Lokalisierung, Analytics und rollback-sichere Autosaves) mit den Audit-Fixes aus [PR #44](https://github.com/ChristianHaake/SocialMediaCreator/pull/44) (Save-Rennen, Import-Haertung, Bild-Guards, A11y). Die Konflikte wurden zusammengefuehrt: `usePwaUpdate` wartet beim Versionswechsel weiterhin auf offene Exporte und Speicherungen, `useSessionPersistence` vereint die Generations-Invalidierung aus `main` mit den Fehlerzustaenden und dem rollback-sicheren Archivformat aus `stage`. Der Toolbar-E2E-Test aus #44 wurde auf die neue Spracheauswahl (`Deutsch`/`English` statt `DE`/`EN`) angepasst.
- Der Cloudflare-Build aus `main` hat den Produktions-Worker `socialmediacreator` bereitgestellt. Der Anwendungscode entspricht dem Release-Stand `c1f78eb` (Version `a356be2c-59bd-4117-a048-15b7de714c77`); jeder weitere Merge nach `main` erzeugt eine neue Worker-Version mit identischem Anwendungscode, weil die Bereitstellung direkt aus `main` erfolgt. `wrangler deployments list` bestaetigt die aktive Version zu 100 %.
- Die Verifikation auf `https://smc.haak3.de` bestand: `npm run smoke:production` meldet "Alle Produktionspruefungen bestanden" (vorgerendertes HTML, Canonicals, 301 von Legacy-Routen, 404 fuer unbekannte Pfade, Robots und Sitemap, Security-Header, `Cache-Control: no-transform`, unveraenderliches Asset-Caching). Die GitHub CI auf `main` bestand mit Unit-Tests, Lint, Build, SEO-Pruefung und E2E-Tests in Chromium, Firefox und WebKit.
- Layout-Befund aus dem Produktions-Release: Das sticky Vorschau-Panel war mit 1065 Pixeln (Header 71, Vorschau 851, Export-Toolbar 141) hoeher als jedes uebliche Laptop-Fenster (768 bis 900 Pixel). Solange das Panel sticky war, lag die Export-Toolbar unterhalb des Viewports und wurde nur am Seitenende sichtbar - auf allen Plattformen, nicht nur unter Linux. Der erste CI-Lauf auf `main` zeigte das an der Engine-Grenze, der Test wurde in `c1f78eb` zunaechst auf blosse Erreichbarkeit gelockert.
- Korrektur in `97abd47`: Das Panel wird auf `calc(100vh - 40px)` begrenzt, die Vorschaubereich scrollt intern, Header und Export-Toolbar bleiben fest. Damit liegt die Toolbar dauerhaft innerhalb des Panels und ist vollstaendig erreichbar. Der E2E-Test aus #44 prueft deshalb wieder streng, dass der PDF-Button vollstaendig im Viewport liegt. Die GitHub CI auf `main` besteht seitdem mit 148 bestandenen E2E-Tests in Chromium, Firefox und WebKit; die Live-Pruefung gegen `https://smc.haak3.de` bestaetigt die Toolbar ab der Haelfte des Scrollwegs mit einem Sichtbarkeitsanteil von 1,00.
- PR #77 ist am 6. Dezember 2026 als `3f19598` nach `main` gemergt und mit der Worker-Version `2dd90d3d-941b-4655-bcc2-aa09ca7eea06` ausgeliefert worden. Der Browser-E2E-Nachweis fuer Autosave als Bytes, Wiederherstellung und Folge-Edit bestand. Diese Bruecken-Version liest sowohl Blob- als auch Byte-Sitzungen und ist das dokumentierte Rueckkehrziel fuer kuenftige Releases.
- Offen bleiben manuelle Betreiber- und Geraetepruefungen: installierte alte PWA auf einem echten Geraet, PWA-Neustart nach dem Versionswechsel sowie rechtliche Pruefung der Uebersetzungen in `fr`, `es` und `nl`. Der Release ist erfolgt; diese offenen Punkte sind keine bestaetigten Pruefungen.

## Aktueller Stage-Nachweis

- [PR #64](https://github.com/ChristianHaake/SocialMediaCreator/pull/64), [PR #69](https://github.com/ChristianHaake/SocialMediaCreator/pull/69) und die E2E-Testkorrektur [PR #70](https://github.com/ChristianHaake/SocialMediaCreator/pull/70) wurden nach `stage` gemergt.
- Der separate Worker ist unter `https://stage.smc.haak3.de` mit Version `edbd0be5-5ad0-40ef-a7ee-387e8a2531cc` aus Commit `66b5b85` bereitgestellt. Der HTTP-Smoke-Test vom 4. Dezember bestand einschließlich vorgerendertem HTML, Canonicals, Robots, Sitemap, Weiterleitung, 404, Security-Headern und `Cache-Control: no-transform` auf lokalisierten Seiten. Stage sendet `X-Robots-Tag: noindex`; die öffentlichen Canonicals verweisen auf die künftigen Produktions-URLs.
- Die Prüfung aller 40 lokalisierten HTML-Varianten und vier Browserprüfungen gegen die feste Stage-Adresse bestanden auf dem vorigen Code-Stand. Der Import eines alten `.smc`-Archivs mit JPEG wurde nach der Korrektur zusätzlich direkt auf Stage im Browser geprüft. Auf dem aktuellen Commit bestand die [GitHub CI für `66b5b85`](https://github.com/ChristianHaake/SocialMediaCreator/actions/runs/47300496601) mit Unit-Tests, Lint, Build, SEO-Prüfung und E2E-Tests. Der Live-Smoke-Test bestand ebenfalls. Im Browser wurde auf `/de/lehrkraefte` genau ein manuelles Cloudflare-Analytics-Beacon mit dem vorgesehenen Token geladen und ein RUM-Request gesendet; die zuvor beobachtete Autoinjektion ist durch `no-transform` unterbunden. [Issue #68](https://github.com/ChristianHaake/SocialMediaCreator/issues/68) hält die verbleibende Produktions- und Betreiberprüfung fest.
- Die Stage-Bereitstellung prüft keine bereits installierte alte PWA auf einem echten Gerät. Die unten aufgeführten manuellen Freigabeschritte bleiben offen.

## Rollback und Rueckkehrziel

Vor dem Release lieferte `socialmediacreator` laut `wrangler deployments list` zu 100 % die Version `6351e540-a13c-4b3b-a842-efd2ddce62c0` vom 19. Oktober 2026 aus. `wrangler versions view` bestätigte, dass diese Version noch abrufbar ist. Sie ist nicht das empfohlene Rueckkehrziel: PR #77 liefert eine Bruecken-Version fuer Blob- und Byte-Sitzungen. [Cloudflare-Versionen](https://developers.cloudflare.com/workers/versions-and-deployments/) enthalten auch die statischen Assets. Nach einer späteren Produktionsbereitstellung kann sie mit `CLOUDFLARE_ACCOUNT_ID=61b8f620d91231592cb7cded73f0dc46 npx wrangler rollback 6351e540-a13c-4b3b-a842-efd2ddce62c0 --name socialmediacreator` wieder aktiviert werden. Dieser Befehl dokumentiert ausschließlich die historische Oktober-Version. Für kuenftige Releases ist die Bruecken-Version aus PR #77 das empfohlene Rueckkehrziel; vor einem Rollback die verfuegbaren Versionen und das tatsaechliche Ziel erneut pruefen.

Ein Rollback mit unveränderten lokalen Projektdaten wurde am 6. Dezember 2026 an der Live-Produktion geprüft (siehe "Rollback-Probe" unten). [Cloudflare weist](https://developers.cloudflare.com/workers/versions-and-deployments/rollbacks/) außerdem auf mögliche Asset-Unterschiede für bereits geöffnete Seiten hin; deshalb nach einer Rückkehr HTML, Assets, installierte PWA und `.smc`-Import auf einem Gerät prüfen.

Die Oktober-Produktionsversion akzeptiert in Config V6 nur `de` und `en` und liest keine Byte-Sitzungen. Der Bruecken-Release aus PR #77 liest Blob- und Byte-Sitzungen; manuell gespeicherte `.smc`-Archive mit `fr`, `es` oder `nl` bleiben jedoch inkompatibel. Bestehende deutsche und englische Archive bleiben im gleichen Format.

[PR #77](https://github.com/ChristianHaake/SocialMediaCreator/pull/77) ist am 6. Dezember 2026 als `3f19598` nach `main` gemergt und mit der Version `2dd90d3d-941b-4655-bcc2-aa09ca7eea06` ausgeliefert. Die Byte-Kompatibilitaet des Session-Speichers, der Ubuntu-Runner-Pin und das Zeitlimit im Messenger-Test waren durch das Redesign bereits in `main` enthalten; neu ist der Browser-Nachweis `tests/e2e/rollback-bridge.spec.ts`, der die App ihren Autosave selbst erzeugen laesst, den Datensatz auf `bytes` umstellt und Wiederherstellung sowie Folge-Edit prueft. Die Bruecken-Version liest Blob- und Byte-Sitzungen und ist damit das empfohlene Rueckkehrziel fuer kuenftige Releases; manuell gespeicherte Archive mit `fr`, `es` oder `nl` kann auch sie nicht oeffnen.

## Rollback-Probe vom 6. Dezember 2026

Geprueft wurde an der Live-Produktion mit einem dauerhaften Browserprofil, einer echten Sitzung im IndexedDB und dem Wechsel zwischen zwei Worker-Versionen. Der Entwurf wurde jeweils in der Oberflaeche sichtbar geprueft, nicht nur im Speicher.

| Schritt | Erwartung | Ergebnis |
| --- | --- | --- |
| Produktion `2dd90d3d`, Sitzung als `blob` gespeichert | Entwurf sichtbar | bestanden |
| Rollback auf `6351e540` vom 19. Oktober 2026 | Entwurf wird wiederhergestellt | bestanden, verlustfrei |
| Roll-Forward auf `2dd90d3d` | Entwurf wird wiederhergestellt | bestanden, verlustfrei |
| Produktion `2dd90d3d`, Sitzung auf `bytes` umgestellt | Entwurf wird wiederhergestellt | bestanden |
| Rollback auf `6351e540` | Oktober-Version liest `bytes` nicht | erwartungsgemaess nicht wiederhergestellt, der Datensatz bleibt aber auf der Platte erhalten (`savedAt` unveraendert) |
| Roll-Forward auf `2dd90d3d` | Entwurf wird wiederhergestellt | bestanden, der Hin- und Rueckweg ist verlustfrei |

Der Rollback wurde zweimal ausgefuehrt und jeweils durch `wrangler rollback` zurueckgenommen. Die Produktion lief am Ende wieder auf `2dd90d3d`; `npm run smoke:production` bestand danach. PR #77 hat die zuvor fehlende Bruecken-Version inzwischen geliefert und als Rueckkehrziel fuer kuenftige Releases festgelegt.

## Umsetzung

- Die bestehende React/Vite-Anwendung nutzt eine gemeinsame App-Shell, direkte Bearbeitung, eine mobile Editor-/Vorschau-Umschaltung und interne Inhaltsseiten mit History-Navigation. Eingaben bleiben beim Seiten- und Sprachwechsel erhalten.
- Deutsch, Englisch, Französisch, Spanisch und Niederländisch haben vollständige Wörterbücher, Beispielprojekte, Inhaltsseiten und Exportbeschriftungen. Die veröffentlichten URLs, der Locale-Schlüssel, Config V5/V6 und `.smc` Version 1 bleiben erhalten; Config V6 akzeptiert die drei zusätzlichen Sprachwerte.
- Die Sitzungswiederherstellung schützt Eingaben, die vor dem Laden eines gespeicherten Projekts entstehen. Ein fehlgeschlagener lokaler Speichervorgang meldet den Fehler und bietet einen echten `.smc`-Download. Der PWA-Neustart wartet weiterhin auf das Speichern ausstehender Änderungen.
- Die Unterstützen-Seite zeigt die Kaffee-Aktion bei 320 × 720 CSS-Pixeln im sichtbaren Bereich. Rechtliche Seiten in den neuen Sprachen sind Übersetzungsentwürfe und benötigen Betreiberprüfung.

## Reproduzierbare Prüfung

Node 22 und npm 10 gemäß `package.json`:

```sh
npm ci
npm test
npm run lint -- --max-warnings=0
npm run build
npm run test:e2e
```

Bei dieser Prüfung war der konfigurierte Testport 4173 durch eine andere Anwendung belegt. Für lokale Browserläufe wurde nur in einer temporären Playwright-Konfiguration Port 51973 verwendet; die Repository-Konfiguration wurde nicht verändert.

- `npm test`: 131/131 bestanden.
- Lint und Produktions-Build: bestanden.
- Chromium: 45/45 Tests im abschließenden Gesamtlauf bestanden.
- WebKit: 42 bestanden, drei dokumentiert übersprungen. Die Übersprünge betreffen IndexedDB-Blob-Schreibverhalten und synthetische Offline-Navigation in der installierten Playwright-Laufzeit; daraus folgt kein Urteil über echtes Safari auf Geräten.
- GitHub CI auf Ubuntu 24.04 für PR #64 und Commit `7a45c6f`: 131/131 Unit-Tests, Lint und Build bestanden; 127 E2E-Tests in Chromium, Firefox und WebKit bestanden, acht dokumentiert übersprungen. Der lokale Firefox-Start auf macOS blieb dagegen erfolglos.
- Die Cloudflare-Workers-Vorschau für PR #64 wurde erfolgreich gebaut. Ein Live-Smoke auf `https://codex-smc-redesign-complete.stage.smc.haak3.de/` bestätigte Startseite, Sprachwechsel und die französische Unterstützen-Seite samt Fokus auf der Überschrift.
- In der Linux-CI hing Firefox beim Reload nach einem gespeicherten IndexedDB-Stand. Der automatisierte Wiederherstellungstest öffnet deshalb eine neue Seite im selben Browser-Kontext und prüft den gespeicherten Inhalt. Ein echter Firefox-Reload mit gespeicherten Daten bleibt manuell zu prüfen.
- Automatisiert geprüft wurden 320, 390, 768 und 1440 CSS-Pixel, Tastatur/Fokus, ausgewählte Kontraste, reduzierte Bewegung, fünf Sprachwechsel, Editor/Preview, Inhaltsseiten, Import/Export, lokale Sicherung und PWA-Update-Zyklus. Browser-Viewporttests ersetzen keinen echten 200-%-Zoom.

## Offene Freigabeschritte

1. In Firefox einen Reload mit bereits gespeicherten Projektdaten prüfen; die CI deckt das erneute Öffnen im selben Browser-Kontext ab.
2. Eine bereits installierte alte Stage-PWA auf iPhone aktualisieren, ohne Browserdaten zu löschen; Projekt und Offline-Neuladen prüfen. Erst dann Issue #56 schließen.
3. Auf echtem Smartphone und Tablet Touchbedienung, Upload, `.smc`-Roundtrip mit Bild, PNG/JPG/PDF-Downloads und PWA-Offlineverhalten prüfen. Exportdateien visuell auf Inhalt, Skalierung und Beschnitt kontrollieren.
4. Den aktuellen Stand bei 200 % Browserzoom und mit Screenreader prüfen. Die früheren VoiceOver- und Zoom-Prüfungen vom 13. November beziehen sich nicht auf diesen Integrationsstand.
5. Betreiberprüfung der Rechtstexte, Übersetzungsentwürfe und bestehenden Cloudflare-Web-Analytics-Ausnahme einholen. Für kuenftige Releases Rueckkehrziel und Rueckweg anhand der Bruecken-Version aus PR #77 pruefen.

Diese offenen Geräte- und Betreiberprüfungen bleiben nach dem Produktionsrelease erforderlich. Sie sind in diesem Dokument nicht als bestanden zu werten.
