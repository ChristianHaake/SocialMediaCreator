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

## Produktionsstand am 7. Dezember 2026

Die SEO-Umsetzung ist seit dem 6. Dezember 2026 in Produktion veröffentlicht. Der Produktions-Smoke-Test und die CI-Prüfungen sind bestanden; Einzelheiten und offene manuelle Freigabeschritte stehen in [Redesign verification](UI-OVERHAUL.md). Der Live-Smoke-Test bestätigte HTML-Inhalt und Canonicals, `robots.txt` und `sitemap.xml` mit korrektem MIME-Typ, die Weiterleitung von `/hilfe`, einen HTTP-404 für unbekannte Pfade und `Cache-Control: no-transform` auf den geprüften Sprachseiten. Alle 40 lokalisierten HTML-Varianten wurden auf dem vorigen Code-Stand auf Inhalt, Canonical, Sprachangabe und `X-Robots-Tag: noindex` am Stage-Host geprüft. Der [CI-Lauf für den damaligen Stand](https://github.com/ChristianHaake/SocialMediaCreator/actions/runs/47300496601) bestand einschließlich SEO-Prüfung und E2E-Suite. Auf `/de/lehrkraefte` wurde im Browser genau ein Analytics-Beacon und ein erfolgreicher RUM-Request beobachtet.

Die technische Produktionsprüfung ist bestanden. `sitemap.xml` wurde am 7. Dezember 2026 in der bestehenden Search-Console-Property eingereicht. Kurz nach der Einreichung zeigte die Übersicht noch „Couldn't fetch“; der Detailbericht bestätigte danach „Sitemap processed successfully“, letzter Abruf am 7. Dezember und 29 entdeckte Seiten. Die Startseite ist im Google-Index. Die Live-URL-Prüfung meldete für `/de/lehrkraefte`, `/de/unterricht/quellenpruefung` und `/en/educators` einen erfolgreichen Abruf und erlaubte Indexierung. `/de/lehrkraefte` und die Unterrichtsseite waren im Indexbericht noch unbekannt; `/en/educators` war entdeckt, aber noch nicht indexiert. Der erfolgreiche Live-Test ist keine Zusage einer späteren Indexierung.

Die am 4. Dezember dokumentierten fehlerhaften Produktionsantworten sind historisch. Der aktuelle Produktions-Smoke-Test bestätigt nun korrekte Robots- und Sitemap-Antworten sowie 404 für unbekannte Pfade.

## Noch offene Search-Console-Schritte

1. Die Indexierung der 29 entdeckten Sitemap-Seiten beobachten. Für die neu veröffentlichten URLs sind Indexstatus und von Google gewählte Canonicals erst nach dem Crawl auswertbar.
2. Bei der alten URL `/hilfe` die im Live-Smoke-Test bestätigte 301-Weiterleitung im späteren Search-Console-Bericht kontrollieren. Für `noindex` markierte Rechtsentwürfe keine Indexierung beantragen.
3. Den ersten Search-Console-Datenstand mit neuen URLs hier ergänzen. Wegen verzögerter Search-Console-Daten nicht den Veröffentlichungstag als vollständiges Suchergebnis bewerten.

## Monatlicher Vergleich

Jeweils für abgeschlossene Kalendermonate denselben Zeitraum mit dem Vormonat vergleichen. In **Leistung → Suchergebnisse** Klicks, Impressionen, CTR, durchschnittliche Position, Suchanfragen und Seiten erfassen. Seiten nach Startseite, Lehrkräfte-/Hilfeseiten, fünf Unterrichtsseiten und übrigen Seiten gruppieren. In **Indexierung → Seiten** indexierte und ausgeschlossene URLs samt Gründen erfassen. Bei internationalen Seiten die Berichte nach Land und Seite prüfen.

| Monat | Indexierte URLs | Ausgeschlossene URLs / Grund | Unterrichts-Impressionen | Unterrichts-Klicks | Top-Suchanfragen | Übergänge zum Editor | Maßnahmen |
| --- | ---: | --- | ---: | ---: | --- | ---: | --- |
| Vor Veröffentlichung | 7 | 1: `/hilfe` | 0 | 0 | keine ausgewiesen | nicht messbar | Neue URLs nach Sitemap-Verarbeitung beobachten |

Ein Übergang zum Editor lässt sich aus Search Console allein nicht ablesen. Die bereits eingebundene [Cloudflare Web Analytics erfasst SPA-Routenwechsel](https://developers.cloudflare.com/web-analytics/get-started/web-analytics-spa/) und bietet Pfade sowie Referrer-Pfade in der [GraphQL-Auswertung](https://developers.cloudflare.com/web-analytics/data-metrics/dimensions/). Nach der Veröffentlichung prüfen, ob Seitenaufrufe von `/` mit einem Referrer-Pfad `/de/unterricht/*` erscheinen. Nur wenn das für echte Routenwechsel belegt ist, diese Zahl als Übergänge verwenden. Cloudflare Web Analytics [unterstützt derzeit keine eigenen Ereignisse](https://developers.cloudflare.com/web-analytics/faq/); aus Seitenaufrufen allein keinen Übergang ableiten. Bis zur Prüfung die Spalte als **nicht messbar** führen. Suchanfragen und organische Klicks bleiben ausschließlich Search-Console-Kennzahlen; ein einzelner Übergang lässt sich damit nicht sicher einer Suchanfrage zuordnen.
