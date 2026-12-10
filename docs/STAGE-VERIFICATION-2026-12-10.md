# Stage-Verifikation (10. Dezember 2026)

## Deploy

- Auslieferungsstand: `main` bei `0e7b8db` („fix: keep the messenger draft and give resets their own undo step", PR #88).
- Branch `stage` wurde per Fast-Forward von `44a8eb9` auf `0e7b8db` nachgezogen; `origin/stage` ist damit inhaltlich gleich `origin/main`.
- Ein Push auf `stage` löst keinen Stage-Deploy aus (siehe `docs/CLOUDFLARE.md`). Die Bereitstellung lief über lokalen Build und `npm run deploy:stage`.
- Worker: `socialmediacreator-stage`, Version `14b19a01-406a-4e58-9899-d298514bed0d`, Domain `stage.smc.haak3.de`, 54 Assets hochgeladen.

## Geprüfte Zustände

- Aktionsleiste: `Laden`, `Speichern`, `Daten löschen`, `Rückgängig`, `Wiederholen`, `Exportieren`.
- Export-Dropdown: `PNG`, `JPG`, `PDF`; Escape schließt das Menü.
- Undo stellt den Ausgangstext wieder her.
- Artikel-Abschnitt mit externem Link auf allen fünf Lehrkräfte-Seiten: `/de/lehrkraefte`, `/en/educators`, `/fr/enseignants`, `/es/docentes`, `/nl/docenten`, jeweils mit `target="_blank"` und `rel="noopener noreferrer"`.
- HTTP: `/`, `/de/lehrkraefte`, `/en/educators`, `/fr/enseignants`, `/es/docentes`, `/nl/docenten`, `/de/impressum`, `/de/datenschutz`, `/de/nutzungsbedingungen`, `/unterstuetzung` liefern 200; unbekannte Routen liefern 404.
- Stage-Kopfzeilen: `X-Robots-Tag: noindex`, `Cache-Control: public, max-age=0, must-revalidate, no-transform`.
- `node scripts/smoke-production.mjs https://stage.smc.haak3.de`: alle Prüfungen bestanden.

## Asset-Vergleich mit der Produktion

Beide Deployments liefern dieselbe Oberfläche, aber unterschiedliche Chunk-Hashes: Stage `index-B8akebwk.js` mit `ContentRoute-DjP9ha_p.js`, Produktion `index-CcSTPHTq.js` mit `ContentRoute-v1NbH5Q-.js`. Beide Bundles sind exakt 401.638 Byte groß und unterscheiden sich nur in den Dateinamen der Lazy-Chunks (Byte 82); die Inhalte sind identisch, der Artikel-Link liegt in beiden ContentRoute-Chunks.

## Bekanntes Verhalten

- `/de/unterstuetzung` und die lokalisierten Support-Pfade (`/en/support`, `/fr/soutenir`, `/es/apoyar`, `/nl/steunen`) liefern 404. Das ist gewollt und in Produktion identisch: die Unterstützen-Seite liegt unter `/unterstuetzung`.
