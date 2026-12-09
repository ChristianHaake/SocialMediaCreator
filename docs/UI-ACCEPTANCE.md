# UI-Abnahme (Issue #59)

Stand: 09.12.2026, Bezug `main` nach PR #85 (Aktionsleiste mit Export-Dropdown).

## Was geändert wurde

- Die Projektaktionen **Laden**, **Speichern** und **Daten löschen** sind Icon-Buttons. Der sichtbare Text
  ist entfernt, die Bedienung bleibt über Tooltip (`title`) und Screenreader-Name
  (`visually-hidden`-Text) erhalten.
- Die Exportformate **PNG**, **JPG** und **PDF** liegen in einem Dropdown hinter einem einzigen
  Button **Exportieren** (`role="menu"`, Pfeiltasten, Escape, Klick außerhalb). Muster wie in
  StoryboardDesigner.
- Für den Druck gibt es `src/styles/print.css`: gedruckt wird nur die Vorschau, ohne Kopfzeile,
  Editor, Aktionsleiste und Footer.

## Reproduzierbare Testbefehle

```bash
npm test                                   # Unit- und Integrationstests
npm run lint -- --max-warnings=0           # ESLint
npm run build                              # TypeScript, Vite-Build, SEO-Seiten
npm run test:seo                           # SEO-Build-Prüfung
npx playwright test --project=chromium     # Browser-Tests (lokal)
npx playwright test --project=webkit
npm run verify                             # alles zusammen
```

## Automatisierte Abnahmechecks

`tests/e2e/acceptance.spec.ts` (Chromium und WebKit):

| Check | Ergebnis |
| --- | --- |
| Kein horizontaler Überlauf bei 320, 360, 390, 768 und 1440 CSS-Pixeln | bestanden |
| Alle Aktionsleisten-Controls mindestens 44 × 44 CSS-Pixel | bestanden |
| 200 % Zoom (CSS-Zoom 2) ohne horizontalen Überlauf, Export-Button bedienbar | bestanden |
| 200 % Zoom als 640 × 400 Viewport ohne horizontalen Überlauf | bestanden |
| Screenreader-Namen der Icon-Buttons und des Export-Buttons vorhanden | bestanden |
| Export-Dropdown per Tastatur bedienbar (Pfeiltasten, Escape, Fokus zurück) | bestanden |
| Aktionsleiste per Tab erreichbar, sichtbarer Fokus | bestanden |
| Reduzierte Bewegung: Übergänge auf 0,01 ms verkürzt | bestanden |
| Druckansicht zeigt nur die Vorschau | bestanden |
| Exportmenü wird vom Vorschau-Panel nicht abgeschnitten | bestanden |
| Abbruch des Exportdialogs gibt den Fokus an den Export-Button zurück | bestanden |
| Bearbeiten, Rückgängig und Wiederholen im Editor | bestanden |
| Messenger-Entwurf überlebt eine Änderung der Chatdaten | bestanden |
| Rückgängig nach „Zurücksetzen“ stellt den Inhalt wieder her | bestanden |
| Textkontrast in allen drei Modulen mindestens WCAG AA | bestanden |

Die Kontrastprüfung prüft eine Abschaltprobe mit bekannt schlechtem Wert, damit sie nicht
vakuum bestehen kann, und meldet sie, wenn sie läuft. Sie hat dabei einen echten Befund
geliefert: die gedämpfte Simulationsfarbe auf Weiß lag bei 4,04:1. Der Wert `--simulation-muted`
wurde auf `#6d7580` (4,64:1) korrigiert.

Gesamtlauf am 09.12.2026: Unit 184/184, Chromium 88/88, WebKit 84 bestanden und 4 übersprungen
(Browser-Build fehlt lokal), Lint ohne Warnungen, Build und SEO-Prüfung grün. Firefox läuft auf
diesem Rechner nicht (Start-Timeout) und wird ausschließlich im CI-Lauf bewertet.

## Produktionsverifikation (09.12.2026)

- Merge von PR #85 als `553271d`, Cloudflare-Build „Workers Builds: socialmediacreator" erfolgreich.
- Live-Assets: `assets/index-B2fNjbAK.js` und `assets/index-CCaTZ734.css` (neues Druck-Stylesheet).
- Live-Browsercheck (Chromium, deutsch): Dropdown zeigt PNG, JPG und PDF; die Icon-Buttons heißen
  „Laden", „Speichern" und „Daten löschen"; kein horizontaler Überlauf bei 1440 px; das Menü liegt
  bei 320 px vollständig im Viewport.
- Live-Export: PNG erzeugt (`social-media-creator-foto-post.png`, 1080 × 1782), JPG erzeugt
  (`social-media-creator-foto-post.jpg`, 1080 × 1782) und PDF erzeugt
  (`social-media-creator-foto-post.pdf`, 1 Seite, A4 595 × 842 pt). Alle drei visuell geprüft –
  lesbar, korrekt skaliert, kein Beschnitt.
- `npm run smoke:production`: alle Prüfungen bestanden.

## Nicht automatisierbare Betreiberprüfungen

Diese Punkte bleiben manuell und sind nicht Teil der automatisierten Abnahme:

1. Bedienung auf einem echten Smartphone und Tablet in der Stage-Vorschau.
2. Screenreader am echten Gerät (VoiceOver iOS, TalkBack Android).
3. Ausdruck auf einem physischen Drucker inklusive Seitenumbruch und Beschnitt.
4. Betreiberfreigabe der Rechtstexte in allen fünf Sprachfassungen.
5. Datenschutz- und Analytics-Einstellungen des Betreibers.
6. Update einer installierten PWA über einen echten Deploy (siehe Issue #56).

## Umfang der Rückgängig-Funktion

- Die Historie merkt sich die Inhalte aller drei Module, keine Bilder: Bild-URLs werden beim
  Entfernen freigegeben und können nicht wiederhergestellt werden.
- Auswahlwechsel (Beitrag oder Bild) und die Bildverwaltung erzeugen keinen Schritt.
- Änderungen innerhalb von 800 ms bilden einen Schritt. „Zurücksetzen“ und das Hinzufügen oder
  Entfernen von Beiträften und Nachrichten bilden immer einen eigenen Schritt.
- Beim Wiederherstellen wird ein nicht gesendeter Messenger-Entwurf geleert.

## Bekannte Grenzen

- Kontrast, Zoom und Fokus werden nur auf den gerenderten Flächen des Browsers geprüft, nicht auf
  dem physischen Gerät.
- Die Export-Dropdown-Position ist an der Aktionsleiste ausgerichtet und überlagert auf schmalen
  Displays den Vorschauinhalt; das ist bei Overlays üblich, aber nicht durch einen Screenshot der
  Druckansicht abgedeckt.
- `npm run test:e2e` startet alle drei Browserprojekte. Firefox und WebKit benötigen ein
  passendes `npx playwright install`-Build; ein falscher Build führt zu
  `Executable doesn't exist` und ist ein Umgebungs-, kein Anwendungsfehler.
