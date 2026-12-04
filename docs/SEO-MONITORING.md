# SEO-Messung

## Ausgangswert vor der SEO-Veröffentlichung

Abgelesen am 3. Dezember 2026 in der bestehenden Google-Search-Console-Property `https://smc.haak3.de/`:

| Kennzahl | Ausgangswert | Bezugszeitraum / Stand |
| --- | ---: | --- |
| Indexierte Seiten | 7 | Indexierungsbericht, letzter Stand 30. November 2026 |
| Nicht indexierte Seiten | 1 | `/hilfe`, „Gecrawlt – zurzeit nicht indexiert“; letzter Crawl 3. Juli 2026 |
| Impressionen in der Websuche | 2 | Voreinstellung „3 Monate“, sichtbare Daten 29. November bis 1. Dezember 2026 |
| Klicks in der Websuche | 0 | Derselbe Zeitraum |
| Suchanfragen | keine ausgewiesen | Derselbe Zeitraum; bei geringer Datenmenge blendet Google Anfragen aus |
| Seite mit Impressionen | `/verantwortungsvoll` (2) | Derselbe Zeitraum |
| Eingereichte Sitemaps | 0 | Sitemap-Bericht am 3. Dezember 2026 |

Die Property besteht bereits. Die geplanten neuen Seiten sind in diesen Werten noch nicht enthalten. Die drei Suchintentionen „Social Media Simulation Unterricht“, „Chatverlauf erstellen Unterricht“ und „Quellenkritik Social Media Unterricht“ sind Hypothesen; die Search Console belegt derzeit für keine davon ein Suchvolumen.

## Stage-Stand am 4. Dezember 2026

Die SEO-Umsetzung ist mit dem Redesign auf `stage` bei `66b5b85` integriert und unter `https://stage.smc.haak3.de` bereitgestellt. Der Live-Smoke-Test bestätigte HTML-Inhalt und Canonicals, `robots.txt` und `sitemap.xml` mit korrektem MIME-Typ, die Weiterleitung von `/hilfe`, einen HTTP-404 für unbekannte Pfade und `Cache-Control: no-transform` auf den geprüften Sprachseiten. Alle 40 lokalisierten HTML-Varianten wurden auf dem vorigen Code-Stand auf Inhalt, Canonical, Sprachangabe und `X-Robots-Tag: noindex` am Stage-Host geprüft. Der aktuelle [CI-Lauf](https://github.com/ChristianHaake/SocialMediaCreator/actions/runs/47300496601) bestand einschließlich SEO-Prüfung und E2E-Suite. Auf `/de/lehrkraefte` wurde im Browser genau ein Analytics-Beacon und ein erfolgreicher RUM-Request beobachtet.

Die Produktionsadresse liefert diese neue Auslieferung noch nicht. Deshalb sind die Produktionsprüfung, Sitemap-Einreichung und Messung neuer Suchergebnisse weiterhin offen; die manuelle Freigabe ist in [Redesign verification](UI-OVERHAUL.md) dokumentiert.

Eine erneute HTTP-Prüfung der Produktion am 4. Dezember bestätigte den Ausgangsfehler: `/robots.txt` und `/sitemap.xml` antworteten mit `200 text/html`, ein unbekannter Pfad mit `200 text/html`. Diese Antworten sind erst nach der Produktionsveröffentlichung erneut zu bewerten.

## Nach Freigabe und Produktionsveröffentlichung

1. `https://smc.haak3.de/robots.txt`, `/sitemap.xml`, die fünf Unterrichtsseiten, Sprach-URLs, 301-Weiterleitungen und eine unbekannte URL am Produktionshost prüfen. Die unbekannte URL muss 404 liefern; Preview und Stage müssen `X-Robots-Tag: noindex` senden.
2. `sitemap.xml` in der bestehenden Property unter **Indexierung → Sitemaps** einreichen. Erst nach dem Produktionsdeploy: Vorher liefert die Live-Adresse noch keine gültige XML-Sitemap.
3. In der URL-Prüfung mindestens `/`, `/de/lehrkraefte`, `/de/unterricht/quellenpruefung` und `/en/educators` auf Abrufbarkeit, Canonical und Indexierbarkeit prüfen. Bei der alten URL `/hilfe` die 301-Weiterleitung kontrollieren. Für `noindex` markierte Rechtsentwürfe keine Indexierung beantragen.
4. Den Veröffentlichungszeitpunkt und das erste Search-Console-Datum mit neuen URLs hier ergänzen. Wegen verzögerter Search-Console-Daten nicht den Veröffentlichungstag als vollständiges Suchergebnis bewerten.

## Monatlicher Vergleich

Jeweils für abgeschlossene Kalendermonate denselben Zeitraum mit dem Vormonat vergleichen. In **Leistung → Suchergebnisse** Klicks, Impressionen, CTR, durchschnittliche Position, Suchanfragen und Seiten erfassen. Seiten nach Startseite, Lehrkräfte-/Hilfeseiten, fünf Unterrichtsseiten und übrigen Seiten gruppieren. In **Indexierung → Seiten** indexierte und ausgeschlossene URLs samt Gründen erfassen. Bei internationalen Seiten die Berichte nach Land und Seite prüfen.

| Monat | Indexierte URLs | Ausgeschlossene URLs / Grund | Unterrichts-Impressionen | Unterrichts-Klicks | Top-Suchanfragen | Übergänge zum Editor | Maßnahmen |
| --- | ---: | --- | ---: | ---: | --- | ---: | --- |
| Vor Veröffentlichung | 7 | 1: `/hilfe` | 0 | 0 | keine ausgewiesen | nicht messbar | Technische Auslieferung korrigieren |

Ein Übergang zum Editor lässt sich aus Search Console allein nicht ablesen. Die bereits eingebundene [Cloudflare Web Analytics erfasst SPA-Routenwechsel](https://developers.cloudflare.com/web-analytics/get-started/web-analytics-spa/) und bietet Pfade sowie Referrer-Pfade in der [GraphQL-Auswertung](https://developers.cloudflare.com/web-analytics/data-metrics/dimensions/). Nach Produktionsfreigabe prüfen, ob Seitenaufrufe von `/` mit einem Referrer-Pfad `/de/unterricht/*` erscheinen. Nur wenn das für echte Routenwechsel belegt ist, diese Zahl als Übergänge verwenden. Cloudflare Web Analytics [unterstützt derzeit keine eigenen Ereignisse](https://developers.cloudflare.com/web-analytics/faq/); aus Seitenaufrufen allein keinen Übergang ableiten. Bis zur Prüfung die Spalte als **nicht messbar** führen. Suchanfragen und organische Klicks bleiben ausschließlich Search-Console-Kennzahlen; ein einzelner Übergang lässt sich damit nicht sicher einer Suchanfrage zuordnen.
