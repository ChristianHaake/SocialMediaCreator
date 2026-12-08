# Stage-Nachprüfung vom 8. Dezember 2026

## Release 2.1.0: Fahnen und erneute Ablaufprüfung

- Geprüfter Runtime-Commit: `6672cfc632afafc05d02ff969813573576893463`.
- Stage-Version: `e19ee49e-eccb-45bf-97c6-3718edc2286d`, Tag `6672cfc`.
- Fünf Fahnen ersetzen die sichtbaren Sprachnamen. Die Namen bleiben über
  `aria-label` an den Optionen und als Tooltip zugänglich. Die statische
  Sprachleiste zeigt bei 320 Pixeln alle fünf 44-Pixel-Ziele in einer Reihe.
- Sauberer Release-Branch auf Basis von `origin/main`, ohne Diagnose-Workflow,
  Diagnose-Spec oder die uncommitteten Lockänderungen des ursprünglichen
  Arbeitsbaums. Der Lock-Hook entspricht dem geprüften Auditstand `e29538a`.
- Lokal: 179/179 Unit- und Komponententests bestanden. Lint, Build und SEO
  bestanden. Vollständiger Chromium-/WebKit-Lauf: 142 bestanden,
  4 bekannte WebKit-Ausnahmen. Nach dem Ausschluss des diagnostischen
  Lockeingriffs und dem letzten statischen Layout-Fix bestanden zusätzlich
  24 gezielte Browserfälle; die Unit-Suite bestand erneut vollständig.
- Stage: 138 bestanden, 2 bekannte WebKit-Offline-Fälle übersprungen,
  0 Fehler. Der lokale PWA-Upgrade-Test war vom Live-Lauf ausgeschlossen.
  Erhalten blieben echte Download-, Archiv-, Medien-, Draft-, Tabübergabe-,
  Navigation-, Fokus- und Wiederherstellungsprüfungen.
- 66/66 HTTP-Smoke-Checks bestanden. Einstiegspunkt-JavaScript, Runtime, CSS
  und Service Worker stimmen bytegenau mit dem Release-Build überein.
  Stage liefert weiterhin `X-Robots-Tag: noindex`.
- Manuelle Browserkontrolle auf Stage: sichtbare Fahne auf Desktop und bei
  320/390 Pixeln, Wechsel zur mobilen Vorschau, alle sechs Projekt-/Export-
  aktionen durch normales Scrollen erreichbar, kein horizontaler Überlauf,
  keine Konsolenfehler. Aktualisierung über das vorhandene Update-Angebot
  bewahrte den Testentwurf. Zusätzlich wurde der Sprachwechsel mit Rückkehr
  aus der lokalisierten Hilfe manuell am lokalen Kandidaten geprüft.

Die GitHub-Prüfung des Runtime-Commits ist unter
https://github.com/ChristianHaake/SocialMediaCreator/actions/runs/48179824908
nachvollziehbar. Eine Zielgruppenstudie mit echten Testpersonen und reale
Mobilgeräte sind weiterhin nicht geprüft; siehe [Usability-Prüfung](USABILITY-2.1.0.md).
Der Betreiber hat GitHub-Release und Stage beauftragt. `main` und Produktion
werden nicht aktualisiert.

Die folgenden Abschnitte dokumentieren frühere Deployments.

## Aktueller Stand: Umsetzung nach FBG-Vorlage

Der Betreiber hat Header und Footer der Live-Seite https://fbg.haak3.de/ als
konkrete Gestaltungsvorlage benannt und die Umsetzung samt Commit und
Stage-Deploy beauftragt. Die vorherige Shell-Nachkorrektur wird damit ersetzt.

- Code-Commit: `820366a` (`fix: match header and footer to FBG layout`).
- Aktive Stage-Version: `d88716b1-fb7f-4195-a6bc-76702c3cf257`, Tag `820366a`,
  100 % Traffic laut `wrangler deployments list`.
- Header: einzeilige mobile Bedienleiste mit vorhandenem quadratischem Logo,
  vollständigen Sprachnamen, Lehrkräfte-Icon und 44-Pixel-Burger-Auslöser.
  Schmaleres Informationsmenü mit acht appbezogenen Zielen.
- Footer: haak3 und lokalisierter Verarbeitungshinweis links, Unterstützen,
  Weitere Apps und GitHub rechts. Desktop eine Zeile; Mobil Attribution und
  drei Aktionen in zwei Zeilen. Keine zusätzliche Informationslinkleiste.
- Datenschutz, Impressum und AGB sind im Menü erreichbar. Die Betreiberentscheidung
  ersetzt die frühere Vorgabe sichtbarer Rechtslinks im Footer.

### Lokale Prüfung

Der isolierte Snapshot enthält die committeten Runtime-Dateien; fremde, nicht
committete Lockänderungen wurden nicht übernommen. TypeScript, Produktionsbuild
und SEO-Prüfung bestanden. Chromium/WebKit: 124 Fälle bestanden, zwei bekannte
WebKit-Offline-Fälle übersprungen. Der erste Gesamtlauf hatte zwei veraltete
Testannahmen zur Position des Links für verantwortungsvollen Einsatz. Nach
Anpassung an den weiterhin sichtbaren Bildungshinweis bestanden beide Fälle
bei Wiederholung; dafür war keine Produktänderung nötig.

Lint bestand unter Ausschluss der unveränderten Diagnosedatei
`tests/e2e/__diag_lock.spec.ts`, deren ungenutzter Import bereits im Ausgangsstand
vorliegt. Die angefassten Produkt- und Testdateien bestehen den Lint-Lauf.
Screenshots wurden bei 320, 390, 1280 und 1440 Pixeln visuell geprüft.

### Prüfung der ausgelieferten Stage

Alle 24 ausgewählten Chromium-/WebKit-Fälle bestanden ohne Wiederholung:
Header, Menüzustand, Fokus, Sprachwechsel mit erhaltenem Entwurf,
Footer-Geometrie in fünf Sprachen, Inhaltsnavigation und statisches HTML ohne
JavaScript. Die Footerprüfung bestätigt vier Links insgesamt und die Reihenfolge
Unterstützen, Weitere Apps, GitHub.

Alle 66 HTTP-Smoke-Checks bestanden. Einstiegspunkt-JavaScript, Runtime, CSS
und Service Worker stimmen bytegenau mit dem geprüften Build überein.
Stage liefert weiterhin `X-Robots-Tag: noindex`.

Die manuelle Browserkontrolle auf Stage bestätigte den Desktop-Header und
-Footer bei 1280 Pixeln sowie mobilen Header, geöffnetes Menü und zweizeiligen
Footer bei 320 Pixeln. Der Header wurde zusätzlich bei 390 Pixeln geprüft.
Kein horizontaler Überlauf bei 320 Pixeln und keine Konsolenfehler.
Die angebotene Aktualisierung im bestehenden Browser lud das neue Layout und
behielt den vorhandenen Testentwurf. Echte Mobilgeräte und installierte PWAs
auf Hardware wurden damit nicht geprüft.

Die folgenden Abschnitte dokumentieren historische Deployments.

## Nachkorrektur: Burger-Menü und kompakter Footer

Die bisherige Prüfung hatte die vom Betreiber erwartete Menüstruktur nicht
abgedeckt. Nach seiner Klarstellung wurden die Informationslinks in ein
Burger-Menü im Header übernommen und der Footer auf Attribution, Datenschutz,
Impressum, weitere Apps, Unterstützen und das Repository-Icon reduziert.

- Code-Commit: `0182bed` (`fix: add header navigation and simplify footer`).
- Aktive Stage-Version: `fa71d585-c579-4f66-92bf-5de0a7b40711`, Tag `0182bed`,
  100 % Traffic laut `wrangler deployments list`.
- Build aus einem isolierten Snapshot; nicht committete Änderungen an
  `useEditorLock` und Diagnoseprogramme wurden nicht übernommen.
- Lokale Prüfung dieses Builds: TypeScript, Build, gezieltes Lint und
  SEO-Prüfung bestanden; 124 Chromium-/WebKit-Fälle bestanden,
  zwei bestehende WebKit-Offline-Fälle übersprungen.
- Live-Stage-Nachprüfung: 40/40 ausgewählte Fälle in Chromium/WebKit bestanden.
  Der erste Lauf bestand 36 Fälle; vier liefen ins 30-Sekunden-Zeitlimit.
  Alle vier bestanden bei Einzelwiederholung mit 90 Sekunden Gesamtlimit
  (zusammen 31,7 Sekunden). Es gab keine zusätzliche Codeänderung.
  Die Fälle prüfen Menü, Footer, alle fünf Sprachen, 320/360/390/768/1440 Pixel,
  Navigation, Fokus, Entwurfserhalt und statisches HTML ohne JavaScript.
- Alle 66 HTTP-Smoke-Checks bestanden. Einstiegspunkt-JavaScript, Runtime,
  CSS und Service Worker stimmen bytegenau mit dem isolierten Build überein.
  Stage bleibt `noindex`.
- Manuelle Sichtprüfung direkt auf Stage: Burger-Menü auf Desktop und bei
  320 Pixeln geöffnet, reduzierte Footerstruktur und Escape geprüft;
  Browserkonsole ohne Fehler.
- Im bestehenden Browser mit altem Service Worker zeigte zunächst noch die
  alte Shell. Nach der angebotenen Aktion „Update“ wurde das neue Menü geladen;
  ein vor dem Update eingegebener Testentwurf blieb erhalten. Diese Prüfung
  belegt den Browser-Updatepfad, keine installierte PWA auf echter Hardware.

Die folgenden Abschnitte dokumentieren den vorherigen Audit-Deploy; dessen
Versions-ID und Dateihashes sind historische Nachweise.

## Erste Bereitstellung der Auditkorrekturen

- Ziel: https://stage.smc.haak3.de, Worker `socialmediacreator-stage`.
- Auditkorrekturen: Commit `e29538ae55c465a62031b48c6b30ab139fa41576`.
- Korrekturen aus der ersten Stage-Prüfung: Commit
  `52582baa063cb1f7368c1f81d48ab64a04477c01`.
- Aktive Cloudflare-Version: `01accaf3-308a-46d8-8f87-c12c44ea080e`,
  Tag `52582ba`, Traffic-Anteil 100 % durch `wrangler deployments list` bestätigt.
- Stage-Version vor dieser Arbeit: `4589f71d-696d-4663-a10b-939d2c12c85f`.
- Produktion wurde nicht bereitgestellt. Die Commits liegen lokal auf
  `codex/creator-shell-conformance`; es erfolgte kein Push.

## Code- und Buildprüfung

Vor dem ersten Deploy bestanden alle 179 Unit-/Komponententests in 22 Dateien,
Lint, TypeScript, Produktionsbuild und SEO-Buildprüfung unter Node 22.23.3.
Nach den zusätzlichen Stage-Korrekturen bestanden erneut Build, gezieltes Lint
und vier Regressionstests in Chromium/WebKit.

Die Stage-Prüfung fand unsichtbare Sprachlabels im statischen Header bei
320 Pixeln ohne JavaScript. Die CSS-Regel wurde korrigiert und lange
Produktüberschriften können umbrechen. Der Regressionstest prüft lesbare
Sprachlabels, Klickzielgrößen und horizontalen Überlauf.

Zwei Testannahmen wurden ebenfalls korrigiert: Der Sprachtest folgt dem
lokalisierten Hilfe-Link statt der serverseitig nach Deutsch weitergeleiteten
Legacy-URL `/hilfe`. Geometrieprüfungen warten auf das geladene Stylesheet;
das zunächst mit 18 Pixeln gemessene Footer-Klickziel erreicht danach 44 Pixel.
Der HTTP-Smoke-Test akzeptiert zusätzliche Attribute am semantischen `main`.

## HTTP und ausgelieferte Dateien

Alle 66 Checks des HTTP-Smoke-Tests gegen Stage bestehen: öffentliche Routen,
Weiterleitungen, 404, Sicherheitsheader, Caching, Robots, Sitemap und Assets.
Stage liefert `X-Robots-Tag: noindex`.

Die vom Einstiegspunkt referenzierten JS-/CSS-Dateien und der Service Worker
stimmen bytegenau mit dem lokalen Build überein. SHA-256:

| Datei | SHA-256 |
| --- | --- |
| `/assets/index-CmBVNLZO.js` | `ce79b61a23de1c3bb79f75506720fbc58324e7c739be1147c79d6dd935008f53` |
| `/assets/rolldown-runtime-XKyaHtl9.js` | `548d1dbf321e7d2ae804fcc158b588706a7c52f8ca175de1490c6ccb4dbe55b7` |
| `/assets/index-2MO3wOV0.css` | `0deaf8ef7f41b71ca3ccf0dc91e36410d555a279167bb7ced1fdeaec3f76f238` |
| `/sw.js` | `a3251283380626fd0b2af06f72230da4691ac70018234b86d043b8de8e40103f` |

## Abläufe und Redesign auf Stage

Der abschließende Live-Lauf gegen die aktive Stage-Version besteht mit
**134 bestandenen, 2 übersprungenen und 0 fehlgeschlagenen Fällen** in Chromium
und WebKit (136 Fälle, 5,8 Minuten). Die beiden Übersprünge betreffen
WebKit-Offline-Emulation: PDF offline und Navigation der installierten Shell.
Die entsprechenden Chromium-Fälle bestehen.

Geprüft wurden alle drei Editoren, Uploads und wiederhergestellte Bilder,
Projektarchive und JSON-V6-Import/-Export, tatsächliche JPG-/PNG-/PDF-Downloads,
Carousel-Auswahl, Entwürfe bei Modulwechsel, Tab-Sperre mit Übergabe und alte
Autosaves. Die Redesignprüfung umfasst 320, 360, 390, 768 und 1440 Pixel,
erreichbare Vorschauaktionen, sticky Kontext, Fokus und Kontrast, lokalisierte
Navigation, gemeinsame Header/Footer und statische Seiten ohne JavaScript.
Auch die aus der ersten Stage-Prüfung korrigierten Fälle bestehen erneut.

Manuelle Browserkontrolle auf Stage: Desktop und 320-Pixel-Ansicht,
Wechsel zur Vorschau und normales Scrollen. Alle sechs Aktionen waren sichtbar
und per Hit-Test erreichbar; die Seite hatte keinen horizontalen Überlauf.
Die Browserkonsole meldete keine Fehler.

## Grenzen der Prüfung

Firefox konnte auf dieser macOS-Laufzeit nicht zuverlässig starten und ist
damit nicht validiert. Echte iPhone-/iPad-Bedienung, installierte Alt-PWA auf
Hardware, echter 200-%-Browserzoom und Screenreader-Ausgabe bleiben offen.
Der lokale PWA-Upgrade-Test wird nicht als Live-Stage-Upgrade ausgegeben.
Rechtstexte und Analytics benötigen weiterhin die im Audit benannten
Betreiberfreigaben. Die vollständige Geräte- und Redesignfreigabe folgt daraus
nicht automatisch.
