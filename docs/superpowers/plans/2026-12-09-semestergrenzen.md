# Semestergrenzen und Reihenfolge der Umsetzung

**Lokal umgesetzt.** Der [Prüfbericht](../reports/2026-12-09-notenverwaltung-abnahme.md) hält Ergebnisse und Abweichungen vom ursprünglichen Ablauf fest. Die folgenden Schritte dokumentieren die Planung.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Ziel** ist der Semesterwechsel zum 1. Januar in neuen Sek-II-Beständen und eine kontrollierte Umstellung bestehender Kurse.

**Architektur** Die Fachlogik liefert die Standarddaten und berechnet die Auswirkungen einer Änderung. Die Oberfläche zeigt dieselben Änderungen vor der gemeinsamen verschlüsselten Speicherung an.

**Technik** JavaScript-Module, bestehende HTML-Oberfläche, Node ab 20, node:test und esbuild.

**Freigegebenes Konzept** [Semester, Notentabelle und Klausurkorrektur](../specs/2026-12-09-notentabelle-klausurkorrektur-design.md). Nach Paket 1 folgen [Pakete 2 bis 5](2026-12-09-notentabelle.md) und [Paket 6](2026-12-09-klausurkorrektur.md). Jedes Paket erhält Fachprüfung, Codeprüfung und einen eigenen lokalen Commit. Für Migration, Rechenregeln und unabhängige Prüfung hohe Denktiefe wählen. Begrenzte Darstellungsänderungen separat bearbeiten.

## Gemeinsame Grenzen

Offline-Einzeldatei erhalten. Nur synthetische Testdaten benutzen. Keine Veröffentlichung. Sek I behält ihre bisherigen Werte. Keine pauschale Neuzuordnung beim Öffnen, Importieren oder Ändern von Bezeichnungen. H1/H2 bleiben die internen Schlüssel. Q1 bis Q4 folgen dem Kursjahr. Bestehende Kursgrenzen und Archive haben Vorrang.

## Prüfschwerpunkte

- Der 1. August eröffnet auch bei westlicher Zeitzone das richtige Schuljahr.
- Bei fehlender Jahreszahl liegt ein Dezemberende im Startjahr.
- Ein alter vollständiger Februarwechsel bleibt beim Öffnen stabil.
- Umbenennen allein bewegt keine Januarleistung.
- Nach Abbruch, konkurrierender Änderung oder Speicherfehler stimmt die Anzeige mit dem bestätigten Bestand überein.

## 1a. Neue Bestände und Datumsberechnung

- [ ] In `tests/initial-state.test.js` die Stufen getrennt prüfen. In `tests/terms.test.js` für beide Kursjahre und lokal geparste Daten prüfen. Für Startjahr 2026 ergeben 01.08. und 31.12. jeweils `2026-H1`, 01.01. und 31.07. des Folgejahres jeweils `2026-H2`. Den 01.08.2027 und eine westliche Zeitzone einschließen. Sek I wechselt weiterhin am 01.02.
- [ ] `node --test tests/initial-state.test.js tests/terms.test.js` muss zunächst beim Januarwechsel fehlschlagen.
- [ ] In `src/domain/state.js` die reine Funktion `createUpperSecPeriods(startYear)` mit den neun vorhandenen Datumsfeldern bereitstellen. August und Dezember gehören zu startYear, Januar zu startYear + 1. In `createDefaultSettings` das feste Bezugsjahr beibehalten. In `src/domain/initial-state.js` das lokal ermittelte Startjahr nutzen.
- [ ] In `src/domain/terms.js` fehlende Sek-II-Vorgaben stufengerecht auflösen. Explizite Jahre, Kursgrenzen und historische Einstellungen respektieren. Bei fehlendem Grenzjahr Monat und Tag relativ zum Schuljahresbeginn einordnen. Keine Sek-I-Daten als neue Sek-II-Vorgabe übernehmen.
- [ ] Obigen Testlauf und `node --test tests/domain-terms-module.test.js` grün nachweisen. Historische Vergleichsfälle mit expliziten alten Daten erhalten. Quellen und Tests lokal sichern.

## 1b. Alte Bestände und Jahreswechsel

- [ ] Die bestehende Reihenfolge beim Backup-Import absichern. Eine vollständig vorhandene Stufe aus dem Backup hat Vorrang. Fehlt die Gruppe, übernimmt `supplementMissingImportPeriods` in `src/transfer/import-validation.js` zuerst die vorhandene lokale Einstellung derselben Stufe. Erst bei fehlenden Angaben greifen Ersatzwerte. Dies für V1 und V2 prüfen.
- [ ] In `tests/domain-migrations-module.test.js` fehlende Stufe, teilweise vorhandene Grenzen, explizite historische Daten, wiederholte Migration und August prüfen. In `tests/school-year-dialog.test.js` nach Fortschreibung Dezember im neuen Startjahr und Januar im Folgejahr sowie unveränderte Archive prüfen. In `tests/backup-import-file.test.js` beide Profile nach Wiederherstellung unterscheiden.
- [ ] `node --test tests/domain-migrations-module.test.js tests/school-year-dialog.test.js tests/backup-import-file.test.js` ausführen und falsche Ersatzwerte nachweisen.
- [ ] In `src/domain/migrations.js` nur fehlende Sek-II-Felder ergänzen. Vorhandene historische Grenzwerte berücksichtigen, fehlende Jahre relativ zum tatsächlichen Start herleiten. Den lokalen Bezugszeitpunkt einmal lesen. Bestehende gültige Leistungszuordnungen erhalten. In `src/legacy/application.js` den bestehenden Jahresversatz für beide Grenzen anhand der Tests prüfen.
- [ ] Den Testlauf wiederholen, dazu `node --test tests/initial-state.test.js tests/archive-ui.test.js`. Änderungen nach erfolgreichem Durchlauf lokal sichern.

## 1c. Wiederöffnen und Zusammenführen

- [ ] In `tests/lifecycle-acceptance.test.js` eine gültige historische Januarzuordnung trotz abweichender Vorgabe beim Start erhalten. In `tests/import-merge.test.js` denselben Unterschied zwischen Quelle und Ziel erzeugen. Bei Abbruch bleibt das Ziel unverändert. Ohne Abweichung gibt es keine Zusatzwarnung.
- [ ] `node --test tests/lifecycle-acceptance.test.js tests/import-merge.test.js tests/backup-import-file.test.js` zunächst mit unerwarteter Verschiebung nachweisen.
- [ ] In `src/legacy/application.js` beim Start gültige gespeicherte Zuordnungen respektieren. Fehlende Zuordnungen weiterhin über die Migration ergänzen. In `src/transfer/import-merge.js` bei tatsächlich neu übernommenen automatischen Leistungen Wechsel zwischen Quell- und Zielsemester sammeln. In der vorhandenen Importvorschau Kurs, Leistung und beide Semester nennen. Die Zielzuordnung erst nach bestätigter Vorschau speichern. Keine Änderungen an lokalen Konfliktgewinnern oder Archiven.
- [ ] Obigen Testlauf einschließlich Neustart nach Import erfolgreich wiederholen und Änderungen lokal sichern.

## 1d. Vorschau und bewusste Übernahme

- [ ] In `tests/settings-concept-view.test.js` die Schaltfläche „Sek-II-Standard einsetzen“ prüfen. Sie befüllt nur den Entwurf für das gewählte Startjahr. Im gemischten Testkurs darf allein die automatisch zugeordnete Januarleistung von Q1 nach Q2 wechseln. Manuelle, undatierte, archivierte und individuell geregelte Fälle sowie Sek I unverändert prüfen. Eine Festsetzung von 0 muss den Warnhinweis auslösen. Abbruch, umbenannte Halbjahre, veraltete Vorschau, Speicherfehler und Wiederholung abdecken.
- [ ] `node --test tests/settings-concept-view.test.js tests/half-year-settings.test.js` ausführen und fehlende Übernahmefunktion nachweisen.
- [ ] In `src/legacy/application.js` die Einstellungen mit derselben Vorgabe befüllen. Den Helfer über den bestehenden Modulzugang verfügbar machen. `previewPeriodChanges(state, nextSettings)` liefert ohne Mutation pro betroffenem Eintrag Kurs-ID, Leistungs-ID, Datum, alte und neue Zuordnung und Hinweis auf betroffene Festsetzungen. Alte und neue wirksame Grenzen vergleichen. Bereits abweichende historische Zuordnungen ohne tatsächliche Grenzänderung unangetastet lassen.
- [ ] Vor Speichern eine vollständig lesbare Liste mit Kurs, Leistung und verständlichen Semesterbezeichnungen anzeigen. Bei Abbruch keine Transaktion starten. In `commitStateChange` die bestätigte Liste gegen den aktuellen Kandidaten prüfen, bei Abweichung abbrechen und neue Vorschau verlangen. Nur bestätigte Änderungen anwenden. Festsetzungen unverändert lassen. Entwurf bei Fehler erhalten.
- [ ] Testlauf wiederholen. In der gebauten Datei Neuanlage, Umstellung, Abbruch, Neustart und Jahreswechsel mit synthetischen Daten prüfen. In `DOKUMENTATION.md` Umstieg erläutern und `docs/TODO.md` nach Nachweis aktualisieren.

## Abschluss je Paket

- [ ] Änderungen an erfassten Quellen fachlich prüfen und in `docs/quality/current-findings.json` die betroffenen SHA-256-Werte nach derselben Textnormalisierung wie in `scripts/verify-findings-register.js` nachführen. Neue Produktionsmodule auch in dessen Pfadliste aufnehmen. Offene Befunde bleiben bis zum Nachweis offen.
- [ ] `npm run build` erzeugt `Notenverwaltung.html`. Anschließend `npm test`, `npm run check`, `npm run check:findings`, `npm run verify:artifact`, `npm run check:doc-links` und `git diff --check` ohne Fehler abschließen. Bei Tests gegen die gebaute Datei vorher neu bauen.
- [ ] Unabhängig gegen das Konzept prüfen, Befunde beheben und betroffene Prüfungen wiederholen. Nur zugehörige Dateien einschließlich HTML und Prüfvermerk lokal committen. Offene Nachweise ausdrücklich dokumentieren.
