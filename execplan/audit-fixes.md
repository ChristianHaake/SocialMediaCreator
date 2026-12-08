# Auditbefunde beheben und Redesign erneut prüfen


## Purpose / Big Picture


Nutzer sollen auf kleinen Bildschirmen Projekte speichern und exportieren können, ohne Entwürfe durch Navigation, Import, Bilder oder Updates zu verlieren. Alle 16 Befunde aus `docs/AUDIT-2026-12-08.md` werden korrigiert und mit passenden Prüfungen abgeglichen. Der Audit bleibt als historische Ausgangslage erhalten; ein neuer Abnahmebericht dokumentiert Ergebnisse und reale Prüfgrenzen.

## Progress


- [x] Ausgangsstand und 16 Befunde gelesen; vorhandene Änderungen bleiben erhalten.
- [x] (2026-12-08) P1: mobile Aktionen, modulbezogene Restore-Invalidierung und sichere Reloads implementiert und gezielt getestet.
- [x] (2026-12-08) Exportaufnahme und Uploadlebenszyklus gesichert; Messenger-Entwurf aus dem austauschbaren Editor gehoben.
- [x] (2026-12-08) Automatischen Ablauf entfernt; Web Locks verhindern einen zweiten schreibenden Editor.
- [x] (2026-12-08) Fokus, gemeinsame statische Shell, Sticky-Kontext und semantische Auswahl korrigiert.
- [x] (2026-12-08) Einführung gekürzt, tote Sprach-CSS entfernt und echte mobile Downloadprüfungen ergänzt.
- [x] (2026-12-08) Vor dem Stage-Commit 179/179 Unit-/Komponententests in einem vollständigen Lauf bestanden. Lokal 138 Browserfälle bestanden und 4 dokumentiert übersprungen; Lint, Build, SEO und Referenzhashes geprüft. Firefox-Start bleibt durch lokale Browserlaufzeit blockiert.

## Surprises & Discoveries


Der bisherige mobile Test prüft DOM-Sichtbarkeit, obwohl Vorfahren die Aktionen abschneiden. Browserprüfungen müssen daher echte Pointer-Erreichbarkeit und einen Download nachweisen. Auf diesem Rechner ist Node 22 unter `/opt/homebrew/opt/node@22/bin` installiert; der Standard-Node 26 liegt außerhalb des Projektvertrags. Firefox und externe Analytics-Anfragen verursachten beim Audit Laufzeitprobleme.

Die erste Integration zeigte, dass eine Sperre um sämtliche App-Routen auch öffentliche Informationen blockiert und dort die PWA-Registrierung verloren gehen kann. Direkt geöffnete Inhaltsseiten besitzen jetzt eine separate Shell ohne Sitzungszugriffe, aber mit eigenem PWA-Updatehinweis. Ein einfaches Verwerfen aller Uploads beim Unmount war zu weitgehend: Ergebnisse überleben nun normale Modulwechsel und werden anhand aktueller Ziel-IDs und Generationen geprüft. Appgesteuerte Reloads warten zusätzlich auf laufende Projektoperationen und bestätigte Bildübernahmen.

## Decision Log


Entscheidung vom 8. Dezember 2026: Die bestehende Architektur und das Archivformat bleiben erhalten. Keine neue Abhängigkeit. Synchronisierte Creator-Dateien werden nicht abweichend editiert; appseitige CSS-Regeln setzen den nötigen Fokuskontrast.

Entscheidung: Ein gescheiterter oder abgebrochener Import darf keinen Restore invalidieren. Erst bestätigte Übernahme sperrt die Wiederherstellung ihres Moduls. Reloads werden bei Speicherfehler oder Timeout abgebrochen, statt Arbeit zu verwerfen.

Entscheidung: Automatische lokale Projekte werden nicht nach 24 Stunden verworfen. Der Nutzer löscht sie ausdrücklich; Browser können Website-Daten weiterhin entfernen. Für gleichzeitige Tabs wird ein einzelner schreibender Editor bevorzugt, statt einen neuen Projekt-Merge zu bauen.

Entscheidung: Die App wird während der abschließenden Speicherung über `inert` gegen neue Eingaben gesperrt. Die Aktivierungsanforderung selbst darf nicht dauerhaft sperren; beim tatsächlichen Workerwechsel folgt eine neue Speicherprüfung. Nicht hinzugefügte Messengertexte verhindern den appgesteuerten Reload und zeigen den Hinweis zum Hinzufügen. Öffentliche Inhaltsseiten blockieren keinen Editor-Lock.

## Outcomes & Retrospective


Alle 16 Befunde wurden korrigiert und im Ergebnisbericht mit Nachweisen zugeordnet. Die erneute Browserabnahme umfasst erfolgreiche echte mobile Downloads, unveränderte Referenzdateien, Zustandserhalt, Tab-Schutz und PWA-Updates. 138 Chromium-/WebKit-Fälle bestehen; vier dokumentierte Übersprünge sowie Firefox auf dieser macOS-Laufzeit und echte Geräte-/Betreiberprüfungen bleiben als Grenzen ausdrücklich benannt. Vor dem Stage-Commit bestanden 179/179 Unit-/Komponententests in einem vollständigen Lauf. Keine Produktionsbereitstellung ist Bestandteil dieses Auftrags. Commit und Stage-Deploy sind anschließend ausdrücklich beauftragt worden.

## Context and Orientation


Das Repository ist eine React/Vite-Anwendung. `src/app/App.tsx` hält die drei Module und verbindet Hooks. `useSessionPersistence.ts` stellt aus IndexedDB gespeicherte `.smc`-Archive wieder her und sichert Änderungen nach kurzer Wartezeit. `useProjectStorage.ts` lädt und speichert explizite Dateien. `usePwaUpdate.ts` steuert den Versionswechsel der installierbaren Anwendung. Bildfelder optimieren Dateien asynchron. `useExportController.ts` lädt die Exportbibliothek und braucht zuvor eine unveränderliche Vorschau. Die CSS-Dateien in `src/styles` werden nacheinander geladen; `ui-family.css` ist die letzte Ebene. `scripts/generate-seo-pages.mjs` erzeugt ohne JavaScript lesbare Inhaltsseiten.

## Plan of Work


Zunächst verhindern die mobilen CSS-Regeln das Abschneiden. Der Import wird erst nach Validierung und Bestätigung wirksam; Tests verzögern den Restore und prüfen erhaltene andere Module. Der PWA-Hook wartet vor jeder selbst ausgelösten Neuladung auf Exporte und erfolgreiches Speichern. Fehler bleiben sichtbar mit einer Dateisicherung.

Danach wird die Exportvorschau vor Bibliotheksimporten aufgenommen. Uploads bekommen einen gültigen Ziellebenszyklus, damit Ergebnisse nach Reset oder Ersatz verworfen werden. Der Messengerentwurf überlebt den Modulwechsel außerhalb des austauschbaren Editors. Ein einzelner Editor hält einen Browser-Lock für lokale Schreibzugriffe; weitere Tabs werden bis zum Freigeben blockiert. Die automatische 24-Stunden-Löschung entfällt.

Der Footer erhält sichtbaren Tastaturfokus, der Exportabschluss Fokus und eine höfliche Statusmeldung. Statische Seiten nutzen dieselben lokalisierten Definitionen für Pflichtlinks und volle Sprachnamen. Editorcontainer dürfen den Sticky-Kontextkopf nicht an eine falsche Scrollfläche binden. Die Beitragsauswahl bekommt sichtbaren und semantischen Aktivzustand. Wiederholte Einführungstexte und unbenutzte Sprachbutton-Regeln entfallen.

## Concrete Steps


Alle Befehle laufen in `/Users/christianhaake/Git-Repos/SocialMediaCreator` mit `PATH=/opt/homebrew/opt/node@22/bin:$PATH`. Zuerst gezielte Vitest-Dateien der veränderten Speicher-/Exportlogik ausführen. Nach Integration `npm test -- --maxWorkers=1`, `npm run lint -- --max-warnings=0`, `npm run build`, `npm run test:seo` ausführen. Anschließend die E2E-Suite gegen einen eindeutig diesem Auftrag zugeordneten lokalen Vorschauserver prüfen. Externe Analytics-Antworten in Tests deterministisch ersetzen, ohne Produktionsverhalten zu verändern.

## Validation and Acceptance


Ein Nutzer kann bei 320, 360 und 390 Pixeln eine Vorschau öffnen und jede Projekt-/Exportaktion erreichen. Ein Test lädt tatsächlich eine Projektdatei und ein Bild herunter. Ungültige und abgebrochene Importe lassen vorhandene Entwürfe wiederherstellen. Ein fehlgeschlagener Speichervorgang verhindert Neuladen und Worker-Abmeldung. Ein Modulwechsel während Export verändert weder Inhalt noch Marker. Ein nach Reset fertiges Bild wird verworfen. Ein zweiter Tab überschreibt oder löscht keine Sitzung. Mehr als 24 Stunden alte Daten bleiben lesbar. Ein Messengertext bleibt beim Wechsel zwischen Formaten erhalten. Fokus auf Support und nach Export ist sichtbar, der aktive Post wird angekündigt, der Kontextkopf bleibt bei langen Formularen sichtbar. Ohne JavaScript sind alle Pflichtlinks in fünf Sprachen vorhanden.

## Idempotence and Recovery


Tests verwenden eigene Browserkontexte und temporäre Ports. Vorhandene Projektarchive, fremde Diagnoseprogramme und andere laufende Server werden nicht gelöscht. Scheitert eine Prüfung, wird die Ursache untersucht und die betroffene Prüfung nach der Korrektur wiederholt. Temporäre eigene Server werden nach Abschluss beendet. Kein Commit wird automatisch erzeugt, da der Arbeitsbaum bereits fremde gestagte Änderungen enthält.

## Artifacts and Notes


Historischer Audit: `docs/AUDIT-2026-12-08.md`. Neuer Ergebnisbericht: `docs/AUDIT-FIXES-2026-12-08.md`. Browserbilder und Logs sollen die tatsächlichen Ergebnisse belegen; offene Geräte- und Betreiberprüfungen werden nicht als bestanden dargestellt.

## Interfaces and Dependencies


Bestehende React-, Vitest- und Playwright-Abhängigkeiten genügen. `cancelPendingSessionRestore` akzeptiert das gezielt ersetzte Modul. `beforeReload` weist einen fehlgeschlagenen Speicherabschluss zurück. Der Exportcontroller liefert einen Abschlussstatus und ein stabiles Fokusziel; Auslöser übergeben ihren Button. Ein neuer Browser-Lock darf nur den einen Editor beschränken, ohne das `.smc`-Format zu verändern.

Revision 1: Ausgangsplan angelegt; Prioritäten und überprüfbare Verhaltensziele konkretisiert.

Revision 2: Alle Korrekturen implementiert; bei der Integration entdeckte Wechselwirkungen mit Uploads, öffentlichen Seiten und PWA-Aktivierung aufgenommen. Gesamtabnahme läuft.

Revision 3: Endergebnisse dokumentiert. Alle 16 technischen Korrekturen sind abgeschlossen; verbleibende Freigabegrenzen stehen im Abnahmebericht statt als vermeintlich bestandene Prüfungen.

Revision 4: Der Nutzer hat Commit und Stage-Deployment ausdrücklich beauftragt.
Die Korrekturen wurden in `e29538a` und `52582ba` committet und ausschließlich
auf `socialmediacreator-stage` bereitgestellt. Live-Ergebnisse und die aktive
Cloudflare-Version stehen in `docs/STAGE-VERIFICATION-2026-12-08.md`.
Vorhandene Diagnoseprogramme bleiben unangetastet.
