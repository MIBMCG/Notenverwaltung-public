# Notenverwaltung · Umsetzungsplan für die 14 Reviewbefunde vom 13.12.2026

> **Für die Umsetzung mit Codex** · Aufgaben einzeln mit `superpowers:subagent-driven-development` (empfohlen) oder `superpowers:executing-plans` bearbeiten. Die Kontrollkästchen dokumentieren den Fortschritt.

**Ziel** · Die 14 Befunde R01–R14 beheben, vorhandene Noten und Gutachten schützen und die Fehlerabläufe durch wiederholbare Tests absichern.

**Architektur** · Die bestehende Offline-Anwendung behält ihre Speicherformate und die gemeinsame Berechnungslogik. Fachprüfungen liegen in den vorhandenen Domänen- und Transfermodulen. Dialoge arbeiten mit bestätigten Zuständen, prüfen Änderungen vor der Übernahme erneut und erhalten Entwürfe bei Abbruch.

**Technik** · JavaScript, HTML-Dialoge, Web Crypto, esbuild, Node.js ab 20, `node:test`, bestehende Testumgebung unter `tests/harness/` und ergänzende Chrome-Proben.

**Grundlage** · Lokales Projektreview R01–R14 (`Review_2026-12-13/Code-Review.md`), [Entwurf zum Gutachtendialog](../specs/2026-12-13-gutachten-design.md), [Fachregeln](../../../DOKUMENTATION.md). Der Reviewordner liegt lokal neben dem Repository. Die Testfälle sind unten auch ohne diesen Ordner beschrieben.

**Stand** · Die 15 Aufgaben und der ergänzende R09-Test sind lokal umgesetzt und geprüft. Der Gesamtlauf mit 1.854 Tests und die Browserprüfungen sind abgeschlossen. Die Ergebnisse stehen im [Prüfbericht](../reports/2026-12-13-review-korrekturen.md).

## Entscheidung und Reihenfolge

| Paket | Umfang | Wann ist es abnahmefähig? |
|---|---|---|
| A · Bestandsschutz | A1 und A2 für R01 | Ein Tippfehler kann den Neustart nicht blockieren. Betroffene V1-Kopien sind ohne Überschreiben des Originals reparierbar. |
| B · Gutachtendialog | B1 R02, B2 R03, B3 R11, B4 R14 | Auch bei langsamer Speicherung, wiederholtem Escape und Ansichtswechsel bleiben Eingaben und Navigation nutzbar. |
| C · Noten und Zeiträume | C1 R04, C2 R05, C3 R08, C4 R12 | Änderungen mit Einfluss auf die Wertung sind vorab erkennbar, die Q4-Zulassung ist überall gleich und Fehldatierungen lassen sich korrigieren. |
| D · Import und Berichte | D1 R06, D2 R13, D3 R07, D4 R09, D5 R10 | Fehlerhafte Sicherungen werden abgefangen. Kennungen, Anmeldungen und Jahresberichte bleiben konsistent. |

**Empfohlene Reihenfolge** · A1 → A2 → B1 → B2 → C1 → C2 → C3 → C4 → D1 → D2 → D3 → D4 → D5 → B3 → B4. A1 ist eigenständig für 1.8.0 prüfbar. Die nachgelagerte Reparaturfunktion A2 soll den vorbeugenden Schutz nicht verzögern. Die fünf dringenden Befunde werden mit den ersten sechs Aufgaben bearbeitet.

**Abhängigkeiten.** A2 und C4 bauen auf A1 auf. B2 nutzt die Dialogverwaltung aus B1. D4 muss die Q4-Vorschau aus C1 beim Überspringen von Zeilen erneut berechnen. C1 und C3 im selben Kurs gemeinsam prüfen. Die Pakete sind getrennt abnehmbar. Schreibende Arbeiten an `src/legacy/application.js`, am HTML-Build und am Befundregister nacheinander durchführen.

## Übergreifende Vorgaben

- Arbeitsordner `Notenverwaltung-public`. Reviewbasis `codex/gutachten-bedienung` auf `870386c53f7fc026115700e29779443f084877e5`. Vergleichsbasis `main` und `v1.8.0` auf `3d71382c0677c95257376920d9234d9d3fdf66ff`. Vor Umsetzung `git status --short --branch`, `git rev-parse HEAD main` und `git diff --stat main..HEAD` prüfen. Fremde Dateien unverändert lassen.
- A1 auch gegen die Quellen von 1.8.0 isoliert prüfen. Den Gutachtendialog nicht zur Voraussetzung für den V1-Schutz machen. Eine spätere separate Veröffentlichung aus `main` ist eine eigene Entscheidung.
- Nur synthetische Daten und getrennte Browserprofile verwenden. Kein Klartext-Export für die Reparatur, keine echten Passwörter oder Schülerdaten in Protokollen. Lokale Schutzformate V1 und V2 erhalten.
- Ein wirksamer Notenwert 0 bleibt gültig. „Offen“, „fehlt“, „entschuldigt“ und „nicht vorgesehen“ getrennt behandeln. Ausgeblendete Berichtszeilen zählen unverändert zum tatsächlichen Ergebnis. Festsetzungen und historische Gutachten bleiben erhalten.
- Die Sitzungssperre hat Vorrang. Abbruch, Speicherfehler und eine veraltete Vorschau dürfen keinen ungeprüften Ersatzbestand erzeugen. Für Änderungen am aktiven Bestand `commitStateChange` mit synchroner Änderung am Kandidaten verwenden. Bestätigungen vor dem Commit einholen.
- Alle Pfade und Befehle gelten ab dem Repository. Die Angaben „App“ und „Reviewordner“ stehen unten für `src/legacy/application.js` und `../Review_2026-12-13/`. Positionsangaben beziehen sich auf die Reviewbasis. Funktionsnamen bleiben die Suchanker.
- Produktcode unter `src/` ändern. `Notenverwaltung.html` nur über `npm run build` erzeugen. Keine neue Laufzeitabhängigkeit, Versionsanhebung, Zusammenführung, Veröffentlichung oder Änderung an persönlichen Beständen im Rahmen dieses Plans.

## Besondere Prüffälle

| Risiko | Erwartung | Zugehöriger Test |
|---|---|---|
| 1000 ist vierstellig, der Schuljahresbeginn kann 999 sein | Auch das berechnete Semester wird geprüft. | A1 |
| Sperre genau während eines nativen Dialogschlusses | Kein Wiederöffnen personenbezogener Inhalte. | B2 |
| Die CSV-Entscheidung wird durch ausgeschlossene Zeilen überholt | Keine Übernahme einer zuvor bestätigten, inzwischen anderen Q4-Änderung. | C1 und D4 |
| Eine eigene Kursgrenze überlagert den globalen Semesterwechsel | Die Archivreaktivierung berücksichtigt den wirksamen Stichtag. | C2 |
| Zwei Kurse beanspruchen über unterschiedliche Schlüssel dasselbe Ziel | Abbruch vor jeder Zustandsänderung. | D3 |

## Arbeitsweise und Dateien

Jede Aufgabe beginnt mit dem angegebenen Testnamen und den Kernprüfungen. Die Variablen in den Assertions sind die im jeweiligen Test ermittelten Werte. Vorhandene Hilfen wie `buildCourseState`, `addAssessment`, `setScore`, `loadDashboardUi`, `openStorageSession` und `createImportHarness` wiederverwenden. Bei neuen Fällen den Fehler auf den unveränderten Quellen nachweisen. Einige Tests extrahieren Funktionen aus dem HTML. Neue Hilfsfunktionen dort ebenfalls laden, insbesondere in `tests/gradesheet.test.js` und `tests/reporting.test.js`. Der neue Test muss am beschriebenen Verhalten scheitern. Positive Kontrollfälle dürfen bereits bestehen.

Die lokalen Diagnoseprogramme sind ergänzende Beispiele. Falls der Reviewordner auf einem anderen Gerät fehlt, dieselben Eingaben und Sollwerte mit den angegebenen Projekttests und Browserabläufen nachstellen.

**Gemeinsamer Abschluss je Aufgabe**

1. Tests nach jeder Änderung erneut ausführen. Für Tests am erzeugten HTML vorher neu bauen. Modul- und Oberflächentests müssen denselben fachlichen Stand zeigen.
2. Die Änderung in `DOKUMENTATION.md` und bei geändertem Bedienweg in `docs/KURZANLEITUNG.md` beschreiben. Für neue versionierte Dateien die sortierte Liste in `scripts/public-files.json` ergänzen. Lokale Reviewdaten bleiben außerhalb des Pakets.
3. `npm run build` ausführen und die betroffenen SHA-256-Werte in `docs/quality/current-findings.json` unter `sourceSnapshot.files` aus den geprüften Dateien aktualisieren. UTF-8 lesen und CRLF sowie CR vor dem Hashen zu LF vereinheitlichen. Die 78 historischen Einträge behalten. Die neuen R-Nummern gehören zum Review vom 13.12.2026. Neue Produktmodule zusätzlich in `scripts/verify-findings-register.js` und `tests/findings-register.test.js` erfassen.
4. `npm run verify:artifact`, `npm run check:findings`, `git diff --check` und die jeweils genannten Tests müssen fehlerfrei sein. Die genannte lokale Änderung nur mit ihren zugehörigen Dateien vormerken, mit `git diff --cached --check` und `git diff --cached --stat` prüfen und einzeln unter dem angegebenen Titel festhalten. Keine pauschale Aufnahme unversionierter Dateien.

---

## A · Bestandsschutz

### A1 · R01 · P1 · Unlesbare Semester vor dem Schreiben verhindern

**Dateien und Schnittstellen** · `src/domain/terms.js` verwendet `isCanonicalTerm(term)` aus `src/domain/assessments.js`. `resolveAssessmentTermFromDateValue(date, course, settings)` liefert ein kanonisches Halbjahr oder `null`. App, Datumsfelder und Übernahme bei 8724–8929 sowie 9748–9955. `src/infrastructure/storage.js`, `_saveStateNow` und `enableEncryption`.

- [x] **Test „R01 – Datum und Neustart“** in `tests/domain-terms-module.test.js`, `tests/gradesheet.test.js` und `tests/storage.test.js` ergänzen. Für 11.03.0207 und 11.03.1000 gilt `assert.equal(term, null)`. Für 11.03.2027 gilt `assert.equal(term, '2026-H2')`. Bei einem erzwungenen ungültigen Kandidaten mit `206-H2` muss `await assert.rejects(() => storage.saveState(candidate))` gelten, anschließend `assert.deepEqual(bytesAfter, bytesBefore)`. Anlegen und Bearbeiten mit V1 und V2 über Sperren und neue Sitzung prüfen. Leeres Datum und gültige manuelle Zuordnung mitprüfen.
- [x] **Fehler zeigen.** `node --test tests/domain-terms-module.test.js tests/gradesheet.test.js tests/storage.test.js` ausführen. Aktuell entsteht `206-H2` und V1 akzeptiert es.
- [x] **Eingabe absichern.** Die errechnete Zuordnung im Resolver prüfen. In beiden Formularen ein vorhandenes Datum auch bei manueller Zuordnung separat auf ein darstellbares Schuljahr prüfen. Ohne Datum die bisherige Zuordnungsregel beibehalten. Unzulässige Datumsangaben und Zielsemester am aktuellen Kandidaten ablehnen, aus Vorschlagslisten fernhalten und den Entwurf mit Feldhinweis erhalten. Die allgemeine Datumsverarbeitung etwa für Geburtstage unverändert lassen.
- [x] **Speicherung absichern.** V1 vor dem Schreiben auf einer separaten JSON-Kopie mit `_parseStoredState(json)` wie beim Neustart prüfen, einschließlich erstmaliger Aktivierung. Den ursprünglichen, geprüften JSON-Text verschlüsseln. Die strengere V2-Prüfung beibehalten. Ungültige Altdaten für Tests mit `createLocalEncryptedFixture` aus `tests/storage.test.js` gezielt erzeugen.
- [x] **Abnahme.** Den Testlauf wiederholen, dazu `node --test tests/storage-module.test.js tests/storage-recovery.test.js tests/terms.test.js`. In beiden Profilen müssen gültige Werte nach Neustart vorhanden und fehlerhafte Versuche ohne Schreibzugriff geblieben sein.
- [x] **Lokaler Commit** · `fix: ungültige Leistungssemester vor der Speicherung abweisen`

### A2 · R01 · Bestehende V1-Schäden an einer Kopie beheben

**Dateien und Schnittstellen** · `src/infrastructure/storage.js` bei `loadState`, `_parseStoredState` und `_stateContentError`. App bei `startApplication` und `renderStartupFailure`. Neues Modul `src/ui/term-repair.js` mit `findRepairableTerms(raw) → Array<{assessmentId, date, term}>` und `repairTermCopy(raw, datesById) → State`. Für die Dateiverarbeitung die vorhandenen Methoden `Storage.importStateEncryptedFromText(text, password)` und `Storage.exportStateEncrypted(password, state)` verwenden.

- [x] **Test „R01 – Reparatur nur an Kopie“** in `tests/storage-hardening-ui.test.js` und neu `tests/term-repair.test.js` anlegen. Ein aktiver V1-Kurs enthält 11.03.0207 mit automatischem `206-H2`. Nach ausdrücklicher Wahl von 11.03.2027 gilt `assert.equal(repaired.term, '2026-H2')` und `assert.deepEqual(originalBytesAfter, originalBytesBefore)`. Mehrere betroffene Leistungen vollständig korrigieren oder abbrechen. Für falsches Passwort, offenes Journal, V2, fremden Defekt, Abbruch oder geänderte Quelle gilt `assert.equal(repairedDownloads, 0)`.
- [x] **Fehler zeigen.** `node --test tests/storage-hardening-ui.test.js tests/term-repair.test.js`. Der bisherige Startfehler bietet keine Reparatur an.
- [x] **Original sichern.** Nur nach erfolgreicher Authentifizierung eines vollständigen V1-Datensatzes ohne offenes Journal den Sonderfall `ASSESSMENT_TERM_INTEGRITY_INVALID` erkennen. Am Startfehler eine unveränderte verschlüsselte Originalkopie im vorhandenen Format `notenverwaltung_enc_v1` mit Salt und Payload anbieten. Keine Sitzung freischalten. Die bestehende Funktion `getConfirmedEncryptedBackup()` setzt bereits eine offene Sitzung voraus.
- [x] **Reparatur begrenzen.** Die gesicherte Datei erneut auswählen und authentifizieren. Die verschlüsselte Datei mit der für diesen Versuch gesicherten Quelle abgleichen. Nur beim aktuellen Versuch fortfahren. Nur datierte automatische Leistungen aktiver Kurse zulassen, bei denen die alte fehlerhafte Berechnung exakt den gespeicherten Wert ergibt. Dafür die alte Jahresdarstellung anhand von `resolveSchoolYearBoundaries` rekonstruieren. Jede Korrektur durch die Lehrkraft wählen lassen. Vorher und nachher Datum sowie Halbjahr zeigen. Keine Jahreszahl raten. Manuelle Zuordnungen, Archive oder weitere unklare Defekte abbrechen lassen.
- [x] **Ausgabe prüfen.** Nur `date` und `term` der bestätigten IDs an einer tiefen Kopie ändern. Rohdaten, Migration einer weiteren Kopie und Ergebnis prüfen. Unveränderte Personen, Kurse, Scores, Festsetzungen, Gutachten und Archive vergleichen. Als eigene verschlüsselte Datei ausgeben, erneut einlesen und in einem getrennten Profil über die normale Wiederherstellung testen. Bei Abbruch, Sperre oder Neustart alle temporären Inhalte entfernen. Kein automatischer Ersatz des Browserbestands.
- [x] **Abnahme.** Beide Tests wiederholen, dazu `node --test tests/storage.test.js tests/manual-lock-flush.test.js tests/backup-import-file.test.js`. Original und reparierte Datei müssen getrennt vorliegen. Nur die geprüfte Kopie startet wieder. Den sicheren Ablauf in der Anleitung beschreiben.
- [x] **Lokaler Commit** · `fix: beschädigte automatische Halbjahre in einer V1-Kopie reparieren`

## B · Gutachtendialog

### B1 · R02 · P1 · Einstieg während einer Tabellenänderung sperren

**Dateien und Schnittstellen** · App, `openCorrection`, `deleteAssessment`, `editAssessment`, `saveOrder`, Leistungsanlage und `render`. Neue lokale Funktion `withTableChange(work) → Promise` umfasst die Strukturänderung einschließlich ihres abschließenden Renderns.

- [x] **Test „R02 – Leistung wird noch gespeichert“** in `tests/exam-dialog.test.js`. Den ersten Speichervorgang wie in `verzoegerung.cjs` kontrolliert anhalten. Einstieg aus Liste und Spaltenkopf versuchen. Währenddessen `assert.equal(dialog, null)`. Nach Freigabe öffnen, 2 BE eingeben, schließen und neu lesen. `assert.equal(savedRow.points.a, 2)`. Auch abgelehnte Speicherung und Kurswechsel prüfen.
- [x] **Fehler zeigen.** `node --test tests/exam-dialog.test.js`. Heute ist der Einstieg möglich, die frühere Aktion verwirft den neu geöffneten Bogen.
- [x] **Umsetzen.** Strukturaktionen vor dem ersten Warten markieren. Solange eine läuft, die Gutachtenaktionen deaktivieren. Den Marker in `finally` lösen, auch nach Fehler oder Wechsel. In `openCorrection` vor und nach `finishActiveEditors()` die laufende Änderung, aktive Ansicht, Kurs-ID und Ziel-ID prüfen. Kein pauschales Warten auf die eigene Speicherwarteschlange. Die automatische Speicherung des Bogens behält 250 ms.
- [x] **Abnahme.** Vorigen Lauf und `node --test tests/assessment-column-order.test.js tests/state-persistence-ui.test.js tests/manual-lock-flush.test.js` bestehen lassen. Der Kontrolllauf mit abgewarteter Anlage speichert weiterhin 2 BE. Bei abgewiesener Anlage ist der Einstieg wieder möglich.
- [x] **Lokaler Commit** · `fix: Gutachten erst nach Abschluss laufender Tabellenänderungen öffnen`

### B2 · R03 · P1 · Nativen Dialogschluss mit dem Editor abgleichen

**Dateien und Schnittstellen** · App, `openCorrection` und `disposeCorrection`. `src/ui/exam-workspace.js`, `cancel`, `guarded` und `dispose`. Lokaler Handler `onNativeClose(event) → void` für das äußere Dialogelement.

- [x] **Test „R03 – nicht abbrechbarer Dialogschluss“** in `tests/exam-dialog.test.js`. 12 von 10 BE eingeben. Zwei abbrechbare und ein nicht abbrechbares `cancel` mit anschließendem `close` auslösen. `assert.equal(dialog.open, true)`, `assert.equal(input.value, '12')`. Bei gleichzeitiger Sperre stattdessen `assert.equal(root.querySelector('.exam-dialog'), null)`.
- [x] **Fehler zeigen.** `node --test tests/exam-dialog.test.js` und `node ../Review_2026-12-13/escape.cjs`. Im Browser bleibt der Fehler derzeit unsichtbar und „Kurse“ reagiert nicht.
- [x] **Umsetzen.** Unbeabsichtigtes natives Schließen eines noch montierten Editors abfangen. Bei blockierten oder laufenden Vorgängen denselben Dialog samt Eingaben wieder anzeigen. Reguläres Schließen nur über den bestehenden Abschlussweg. Abbau vor `close()` markieren, Listener entfernen und Unterdialoge getrennt behandeln. Bei Sperre, abgebautem Editor oder veraltetem Ziel niemals wieder öffnen.
- [x] **Abnahme.** Tests wiederholen, dazu `node --test tests/exam-workspace.test.js tests/manual-lock-flush.test.js`. In Chrome bei ungültigen BE, unbestätigter Einrichtung und Speicherfehler mehrfach Escape drücken. Nach Korrektur müssen Schließen, Wiederöffnen und „Kurse“ funktionieren. Die Diagnose für den Erfolgsfall nach dem dritten Escape um Korrektur und reguläres Schließen ergänzen. Ein offener Unterdialog schließt zuerst.
- [x] **Lokaler Commit** · `fix: nativen Gutachtenschluss und Sitzungssperre koordinieren`

### B3 · R11 · P2 · Gelöschte Aufgabenfilter zurücksetzen

**Dateien und Schnittstellen** · `src/ui/exam-workspace.js`, `grid()` und `view.taskId`. Der leere Schlüssel bedeutet „Alle Aufgaben“.

- [x] **Test „R11 – gelöschter Aufgabenfilter“** in `tests/exam-dialog.test.js`. Im Reiter eine Aufgabe filtern, im Dialog löschen, zum Reiter zurückkehren. Bei sechs Personen und drei übrigen Aufgaben `assert.equal(select.value, '')` und `assert.equal(fields.length, 18)`. Eine weiterhin vorhandene ID behält ihren Filter.
- [x] **Fehler zeigen.** `node --test tests/exam-dialog.test.js`. Bei weggefallener ID fehlen alle BE-Felder.
- [x] **Umsetzen.** Vor Aufbau von Auswahl und Gitter die ID gegen `sheet.tasks` prüfen. Nur die fehlende Aufgaben-ID löschen. Personenauswahl und Druckumfang erhalten.
- [x] **Abnahme.** `node --test tests/exam-dialog.test.js tests/exam-workspace.test.js` und `node ../Review_2026-12-13/wechsel.cjs --folge`. Bereits vor einer manuellen Wahl erscheinen 18 Felder und Auswahlindex 0.
- [x] **Lokaler Commit** · `fix: veraltete Aufgabenfilter nach Bogenänderungen auflösen`

### B4 · R14 · P3 · Tabellenzustand beim Schließen erhalten

**Dateien und Schnittstellen** · App, `openCorrection`, `back` und `renderTermSection`. `returningHeader.expandedByTerm` als lokale `Map<string, boolean>` mit Semester als Schlüssel.

- [x] **Test „R14 – eingeklapptes Folgesemester“** in `tests/exam-dialog.test.js`. Q2 zuklappen, Gutachten in Q1 öffnen und schließen. `assert.equal(q2.getAttribute('aria-expanded'), 'false')`. Filter, Fokus und horizontale Scrollposition müssen dem Ausgangspunkt entsprechen.
- [x] **Fehler zeigen.** `node --test tests/exam-dialog.test.js`. Das Folgehalbjahr öffnet sich derzeit erneut.
- [x] **Umsetzen.** Zustand über die Zuordnung von `aria-controls` zu Semesterblöcken erfassen. Beim Wiederaufbau vor Fokus und Scrollposition wiederherstellen. Der auslösende Spaltenkopf muss erreichbar bleiben. Keine zusätzliche dauerhafte Einstellung speichern.
- [x] **Abnahme.** Vorigen Lauf und `node ../Review_2026-12-13/wechsel.cjs --folge` wiederholen. Vorher und nachher steht Q2 auf `false`. Beide Einstiege sowie geteilte und kombinierte Tabelle prüfen.
- [x] **Lokaler Commit** · `fix: eingeklappte Semester beim Schließen des Gutachtens erhalten`

## C · Noten und Zeiträume

### C1 · R04 · P1 · Änderungen des Q4-Prüfungsfachs bestätigen

**Dateien und Schnittstellen** · `src/transfer/csv-import-orchestrator.js`, `prepareCsvImport` liefert zusätzlich `writtenExamChanges` mit `{courseId, studentId, from, to}` je abweichender vorhandener Einschreibung. App, `importCsvText`, `commitCsvOutcome` und `formatCsvImportSummary`.

- [x] **Test „R04 – bestehendes Q4-Kennzeichen“** in `tests/csv-import-orchestrator.test.js`, `tests/csv-decision-refresh.test.js` und `tests/csv-import-file.test.js`. Bei 14 mündlich und 2 schriftlich, gleich gewichtet, Ja → Nein erwarten `assert.equal(changes.length, 1)`, nach Abbruch `assert.equal(afterCancel, 8)`, nach Bestätigung und Neustart `assert.ok(Math.abs(after - 14) < 1e-10)`. Gegenrichtung ergibt 8. Bei leerem Feld, identischer Zeile und Neuanmeldung keine Änderungswarnung.
- [x] **Fehler zeigen.** `node --test tests/csv-import-orchestrator.test.js tests/csv-decision-refresh.test.js tests/csv-import-file.test.js`. Der bisherige Import ändert den Wert ohne Freigabe.
- [x] **Umsetzen.** Vorher und nachher anhand der ursprünglichen Einschreibung vergleichen, doppelte identische Zeilen nur einmal zählen. Widersprüche innerhalb einer Datei bleiben fatal. Vor dem Speichern Betroffene, Kurs, Ja/Nein-Wechsel und Auswirkung auf die schriftliche Wertung anzeigen. „Abbrechen“ verwirft den gesamten Import. „Änderungen übernehmen“ bestätigt genau diese Vorschau. Die Abschlussmeldung zählt geänderte Kennzeichen getrennt.
- [x] **Veraltete Entscheidungen abfangen.** Nach „Überspringen“ die Änderungsmenge aus den verbleibenden Zeilen neu bilden. Hat sie oder der Bestand sich geändert, die frühere Zustimmung verwerfen. Vor dem Commit gegen den aktuellen Kandidaten neu prüfen. Testfall mit weggefallener Q4-Zeile verlangt `assert.equal(appliedChanges.length, 0)`.
- [x] **Abnahme.** Vorigen Lauf und `node --test tests/csv-accepted-lines.test.js tests/csv-transfer.test.js tests/csv-bundle.test.js` grün. Browserfall aus `q4.cjs --q4 --v2` mit gezielt abgebrochener und bestätigter Vorschau durchführen. Zweimal 8,00 bei Abbruch und Neustart, nach Zustimmung 14,00. Der schriftliche Altwert 2 bleibt vorhanden.
- [x] **Lokaler Commit** · `fix: Änderungen am schriftlichen Q4-Prüfungsfach vor CSV-Import bestätigen`

### C2 · R05 · P1 · Semester bei Reaktivierung eines Archivs prüfen

**Dateien und Schnittstellen** · App, neue gemeinsame Funktion `restoreWithPeriods(candidate, courseId) → PeriodChange[]` für Vorschau und tatsächlichen Commit. Vorhandene Funktionen `DomainModel.restoreCourse`, `describePeriodChange` aus `src/domain/terms.js` und `confirmPeriodChanges` verwenden. Der direkte Rückgabewert von `restoreCourse` bleibt boolesch.

- [x] **Test „R05 – Wechsel Februar auf Januar“** in `tests/archive-ui.test.js` und `tests/lifecycle-acceptance.test.js`. Klausur vom 15.01.2027 mit 3 NP, mündlich 13 NP in Q3. Vorher `assert.equal(q3, 8)`. Nach Zustimmung und Neustart `assert.equal(exam.term, '2026-H2')` und `assert.equal(q3After, 13)`. Für eigene Februargrenze, manuelle oder undatierte Zuordnung bleibt H1. Abbruch lässt den gesamten Kurs archiviert.
- [x] **Fehler zeigen.** `node --test tests/archive-ui.test.js tests/lifecycle-acceptance.test.js`. Aktuell bleibt die datierte automatische Leistung in H1.
- [x] **Umsetzen.** An einer Kopie die bisherigen Archivangaben sichern, den Kurs über die vorhandene Funktion reaktivieren und nur seine datierten automatischen Leistungen gegen die jetzt wirksamen Grenzen prüfen. Alte und neue Zuordnung samt betroffenen Festsetzungen anzeigen. `previewPeriodChanges` allein genügt hier nicht, da es Archive überspringt. Die Domänenmodule `courses.js` und `terms.js` müssen frei von Importzyklen bleiben.
- [x] **Übernahme prüfen.** Bei Zustimmung dieselbe Funktion auf dem aktuellen Kandidaten ausführen. Wenn Bestand oder Vorschau inzwischen abweichen, abbrechen und neu berechnen. Archivverlauf, manuelle Festsetzungen, Gutachten und lokale Kategoriezuordnungen erhalten.
- [x] **Abnahme.** Beide Tests und `node --test tests/domain-courses-module.test.js tests/half-year-settings.test.js tests/domain-architecture.test.js` bestehen lassen. Den gespeicherten Stand nach Sperre und erneutem Öffnen prüfen.
- [x] **Lokaler Commit** · `fix: automatische Semester bei Archivreaktivierung mit Vorschau abgleichen`

### C3 · R08 · P2 · Persönliche Q4-Zulassung einheitlich auswerten

**Dateien und Schnittstellen** · `src/domain/grading.js` exportiert `isAssessmentNotScheduledForStudent(course, assessment, studentId, settings) → boolean`. `src/domain/exam-transfer.js` nutzt und reexportiert diese Funktion für bestehende Aufrufer. App, bisherige lokale Prüfung ab Zeile 1207, Tabellen, Statistik, Schülerberichte und Excel.

- [x] **Test „R08 – Q4 ohne Klausur“** in `tests/domain-grading-module.test.js`, `tests/gradesheet.test.js`, `tests/reporting.test.js` und `tests/excel-export.test.js`. Mit mündlich 13 und schriftlichem Altwert 2 gilt für aktive, deaktivierte und umbenannte schriftliche Kategorie `assert.equal(editable, false)`, `assert.equal(writtenAverage, null)`, `assert.equal(overall, 13)`. Eine vorgesehene Klausur bleibt regulär bewertbar. Die Liste der erwarteten Exporte im Modultest mitführen.
- [x] **Fehler zeigen.** `node --test tests/domain-grading-module.test.js tests/gradesheet.test.js tests/reporting.test.js tests/excel-export.test.js`. Die deaktivierte Klausur erscheint bisher als gültige 2.
- [x] **Umsetzen.** Genau dann ausschließen, wenn der maßgebliche Kontext `general-only` und die Kategorie die über `resolveUpperSecWrittenCategoryId` bestimmte schriftliche Rolle ist. Bei unklarer Rolle den vorhandenen Prüfhinweis erhalten. Die Gewichtung allein entscheidet nicht über die Zulassung. Die bisherige lokale Funktion als dünne Weiterleitung an `GradingLogic.isAssessmentNotScheduledForStudent` erhalten, weil die Tests diese Funktion aus der App herauslösen. In `src/domain/grading-logic.js` die gemeinsame Prüfung bereitstellen und in `tests/grading-facade.test.js` die zusätzliche Methode neben den bestehenden 23 Methoden ausdrücklich prüfen.
- [x] **Mittelwerte angleichen.** In `computeCategoryAverage` je Leistung vor der Untergewichtung die nicht vorgesehenen Fälle ausschließen, auch in der inneren Unterkategorie-Schleife. Den Altwert nur intern kenntlich machen. Vorgesehene 0 NP, deaktivierte sonstige Kategorien, Q3, LK und eingefrorene Archive gegenprüfen.
- [x] **Abnahme.** Vorigen Lauf sowie `node --test tests/exam-transfer.test.js tests/exam-progress.test.js tests/statistics.test.js tests/uppersec-context.test.js tests/domain-architecture.test.js tests/grading-facade.test.js` bestehen lassen. Mit `node ../Review_2026-12-13/berichte.cjs` und dem CSV-Fall aus C1 kontrollieren, dass die schriftliche Durchschnittsspalte nach Wegfall der Zulassung leer ist.
- [x] **Lokaler Commit** · `fix: persönliche Q4-Zulassung in Eingabe und Auswertung vereinheitlichen`

### C4 · R12 · P2 · Fehlgeleitete Leistungen zurückholen

**Dateien und Schnittstellen** · App, `editAssessment`, Leistungsanlage, `isAssessmentInManagementScope` und „Leistungen verwalten“. Lokale Funktion `isManagedTerm(term, currentTerm) → boolean` gilt für aktuelles und unmittelbar folgendes Halbjahr.

- [x] **Test „R12 – Zielhalbjahr außerhalb der Verwaltung“** in `tests/gradesheet.test.js`. Am 10.03.2027 eine benotete Arbeit auf 11.03.2024 verschieben. Nach Abbruch `assert.equal(stored.term, '2026-H2')`, Entwurf weiterhin sichtbar. Nach bestätigter Verschiebung und Rückkorrektur `assert.deepEqual(restored.scores, original.scores)` und `assert.deepEqual(restored.correction, original.correction)`. Die bisherige Zukunftsplanung für 15.03.2028 ab September 2026 bleibt zulässig.
- [x] **Fehler zeigen.** `node --test tests/gradesheet.test.js`. Nach dem Verschieben fehlt bisher ein Korrekturweg.
- [x] **Umsetzen.** Nach der Prüfung aus A1 vor Anlage und Änderung außerhalb des Bereichs das Zielhalbjahr und die Folge für die Bearbeitung bestätigen lassen. Bei Abbruch Eingaben erhalten. Für aktive Kurse unter „Leistungen verwalten“ einen getrennten Weg „Zeitraum korrigieren“ für außerhalb liegende Leistungen anbieten. Nur Datum und Zuordnungsmodus samt Semester zurück in den bearbeitbaren Bereich ändern. Keine allgemeine Bearbeitung oder Löschung historischer Leistungen freischalten.
- [x] **Abnahme.** Vorigen Lauf und `node --test tests/direct-assessment-entry.test.js tests/terms.test.js tests/archive-ui.test.js` bestehen lassen. Ziel und aktuellen Kurs beim Speichern erneut prüfen, auch bei zwischenzeitlichem Semesterwechsel. In Chrome den Fall aus `zeitraum.cjs --v2` mit Zustimmung, Neustart und Rückkorrektur nachspielen. Sechs ursprüngliche Tabellenzellen müssen wieder erreichbar sein.
- [x] **Lokaler Commit** · `fix: vor Zeitraumswechsel warnen und Fehldatierungen korrigierbar machen`

## D · Import und Berichte

### D1 · R06 · P2 · Archivstatus und Korrekturen beim Import schützen

**Dateien und Schnittstellen** · `src/transfer/import-validation.js`, `validateImportedState` und neue Funktion `assertImportPreserved(before, after) → void`. App bei `commitImportedState` sowie `src/infrastructure/storage.js` bei `_parseRecoveryState` für die Dateiprüfung. Die Migration in `src/domain/migrations.js` verändert ihr Argument. Die isolierte HTML-Prüfung in `tests/import-validation-bundle.test.js` muss auch die neue Funktion erhalten, wenn sie den aufrufenden Ausschnitt lädt.

- [x] **Test „R06 – historische Kennungen im Archiv“** in `tests/import-validation.test.js` und `tests/backup-import-file.test.js`. Archiv mit abweichenden Kategorie-IDs, zwei Leistungen und einem bestätigten Gutachten wie in `archivimport.mjs`. Bei numerischem Zeitstempel einschließlich 0 gilt `assert.throws(() => validateImportedState(raw), /Archiv/)`. Mit regulärem ISO-Wert `assert.equal(result.assessments.length, 2)` und `assert.deepEqual(after.lastAccepted, before.lastAccepted)`.
- [x] **Fehler zeigen.** `node --test tests/import-validation.test.js tests/backup-import-file.test.js`. Die fehlerhafte Variante passiert bislang die Prüfung und verliert beide Leistungen.
- [x] **Umsetzen.** Vor der Unterscheidung aktiv/archiviert den Typ von `archivedAt` prüfen. Fehlend oder `null` für aktive Kurse sowie bisher unterstützte Datumszeichenketten erhalten. Zahlen und widersprüchliche Archivdaten zurückweisen. Ein ungültiger Archivwert darf nicht zum aktiven Kurs werden.
- [x] **Verlustkontrolle.** Auf einer Kopie migrieren. Vor der Vorschau die Leistungs-IDs mit Kurszuordnung und alle vorhandenen Korrekturen einschließlich Bestätigungen vor und nach der Migration vergleichen. Erst danach die Zielzuordnung beim Merge anwenden. Einzelarchive und zulässige Ergänzungen alter Periodenfelder bleiben möglich.
- [x] **Abnahme.** Vorigen Lauf sowie `node --test tests/merge.test.js tests/import-validation-bundle.test.js tests/storage-recovery.test.js` bestehen lassen. Bei Ablehnung bleibt der lokale Bestand bytegleich erhalten. Klartext-JSON, V1 und V2 prüfen.
- [x] **Lokaler Commit** · `fix: ungültige Archivmarker und Verluste vor dem Import abfangen`

### D2 · R13 · P2 · Unbekannte Notenschemata abweisen

**Dateien und Schnittstellen** · `src/transfer/import-validation.js`, `validateImportedState(candidate) → true` oder Fehler mit Kursbezug. Erlaubte Werte aus `SCHEMA_MODES` in `src/domain/state.js`.

- [x] **Test „R13 – unbekanntes Kursschema“** in `tests/import-validation.test.js` und `tests/backup-import-file.test.js`. Für `sekII` ohne weiteren Oberstufenkontext `assert.throws(() => validateImportedState(raw), /Schema/i)`. Für `uppersec` mit 15 und 1 bei gleichen Gewichten `assert.equal(overall, 8)`. `grades` sowie historische Snapshots ohne eigenes Schema behalten ihre bisherige gültige Auswertung.
- [x] **Fehler zeigen.** `node --test tests/import-validation.test.js tests/backup-import-file.test.js tests/merge.test.js` ausführen. Bisher kann ein unbekanntes Schema den Rechenwert verschwinden lassen.
- [x] **Umsetzen.** Explizit unbekannte Kurswerte vor Übernahme und Vorschau abweisen. Für fehlende Werte nur eindeutig belegte Altregeln verwenden. Bei einem Kurs ohne auflösbares Schema mit verständlichem Hinweis abbrechen. Keine stillschweigende Umdeutung zu Sek I.
- [x] **Abnahme.** Testlauf wiederholen. Keine Änderung des Zielbestands bei Ersetzen oder Zusammenführen einer unzulässigen Datei. Die bisherige Archivhistorie bleibt lesbar.
- [x] **Lokaler Commit** · `fix: unbekannte Notenschemata vor der Importvorschau melden`

### D3 · R07 · P2 · Kursidentität über zwei Geräte erhalten

**Dateien und Schnittstellen** · `src/transfer/import-validation.js`, `validateMergeIdentityPreflight(base, incoming)` liefert weiterhin `courseTargetIds`. `src/transfer/import-merge.js`, `mergeImportedStateIntoCurrent` verwendet dieselbe Zielauflösung.

- [x] **Test „R07 – CSV von A nach B, Sicherung zurück nach A“** in `tests/import-merge.test.js` und `tests/csv-import-file.test.js`. A hat eine interne Kurs-ID ohne externe Kennung. B erhält sie als Importschlüssel und erfasst 13 NP. Nach Rückübernahme `assert.equal(summary.coursesAdded, 0)`, `assert.equal(state.courses.length, 1)`. Die 13 gehört zum richtigen Kurs. Ein erneuter CSV-Import ist eindeutig. Auch B → A → B und zwei Ansprüche auf dasselbe Ziel prüfen.
- [x] **Fehler zeigen.** `node --test tests/import-merge.test.js tests/csv-import-file.test.js tests/import-validation.test.js`. Bisher entsteht ein zweiter Kurs.
- [x] **Umsetzen.** Beide Kreuzvergleiche ID ↔ Importschlüssel mit `courseImportScope` auf gleiches Schuljahr, Schema und Archivstatus begrenzen. Bestehende direkte ID-Prüfung mit `courseYearScope` und Schutz lokaler Archive erhalten. Alle passenden Ziel-IDs sammeln. Bei mehr als einem Ziel oder mehrfacher Beanspruchung vor der Übernahme abbrechen.
- [x] **Abnahme.** Vorigen Lauf und `node --test tests/import-merge-bundle.test.js tests/merge.test.js` bestehen lassen. Gleiche Titel allein dürfen keine eigenständigen Leistungen vereinigen. Der Konflikttest muss `assert.deepEqual(localAfter, localBefore)` erfüllen.
- [x] **Lokaler Commit** · `fix: Kurskennungen beim CSV- und Backup-Rundlauf eindeutig auflösen`

### D4 · R09 · P2 · CSV-Zuordnungen unabhängig von der Zeilenfolge machen

**Dateien und Schnittstellen** · `src/transfer/csv-import-orchestrator.js`, `prepareCsvImport(csvText, baseState, { excludeStartLines })`. Bestehende Vorprüfung mit `csvStudentIdentities`, `byExplicitId` und `matchesByKey` nutzen.

- [x] **Test „R09 – namenlose Zeile mit bekannter ID“** in `tests/csv-import-orchestrator.test.js` und `tests/csv-transfer.test.js`. Unter der achtspaltigen Kopfzeile `c1;Bio;Bio;8a;s;;;` und `c2;Mathe;Mathe;8a;s;Demo;Mia;` in beiden Reihenfolgen prüfen. Jeweils dieselbe Warnung an der physisch richtigen Zeile, nach bewusster Übernahme `assert.equal(createdEnrollments, 2)` und `assert.equal(createdStudents, 1)`. Nach Überspringen der unvollständigen Zeile bleibt nur die Mathe-Anmeldung.
- [x] **Fehler zeigen.** `node --test tests/csv-import-orchestrator.test.js tests/csv-transfer.test.js tests/csv-accepted-lines.test.js`. Die erste Reihenfolge liefert bisher nur eine Anmeldung ohne Warnung.
- [x] **Umsetzen.** Eine ID auch vor der ersten vollständigen Zeile gegen eindeutige lokale oder konsolidierte Identität auflösen. Unauflösbare Schülerkennungen melden, keine namenlosen Personen erzeugen. Reine Kurszeilen ohne Schülerkennung erhalten. Widersprüche bleiben fatal. Ausgeschlossene Zeilen dürfen keine Identitäts- oder Q4-Angaben beisteuern.
- [x] **Abnahme.** Vorigen Lauf und `node --test tests/csv-decision-refresh.test.js tests/csv-import-file.test.js` bestehen lassen. Übernehmen, Überspringen, Abbruch, bestehende Person und einen Konflikt mit einer zweiten ID prüfen.
- [x] **Lokaler Commit** · `fix: CSV-Anmeldungen unabhängig von der Zeilenfolge vorbereiten`

### D5 · R10 · P2 · Jahresbericht auch bei ausschließlich in H1 bewerteten Leistungen

**Dateien und Schnittstellen** · App, `listReportedTermsForStudent(course, studentId, assessmentTerms, currentTerm = null) → string[]`, `updateTermsInDropdown`, Schülerdetails sowie Periodengruppierung für Einzel- und Sammeldruck. `currentTerm` aus Datum und wirksamen Kursgrenzen bestimmen.

- [x] **Test „R10 – H2-Jahresbericht mit nur einer H1-Note“** in `tests/report-scope-view.test.js` und `tests/reporting.test.js`. Am 10.03.2027 hat eine Person nur einen aktiven Sek-I-Kurs und eine H1-Note 3. In beiden Filtern `assert.ok(terms.includes('2026-H2'))` und für beide Ausdrucke `assert.match(text, /Jahresgesamtnote[\s\S]*3[.,]00/)`. Keine H2-Einzelzeile erfinden.
- [x] **Fehler zeigen.** `node --test tests/report-scope-view.test.js tests/reporting.test.js`. Heute ist nur H1 neben „Alle Halbjahre“ auswählbar.
- [x] **Umsetzen.** Im laufenden H2 bei H1-Leistungen desselben Schuljahrs H2 als Ergebniszeitraum ergänzen. Diesen Zeitraum auch ohne H2-Einzelzeilen in den Berichtsgruppen anlegen, einschließlich „Alle Halbjahre“. Für die Jahresnote die bestehenden H1- und H2-Leistungen gemeinsam gewichten. Keine neue Bewertung speichern.
- [x] **Abnahme.** Vorigen Lauf sowie `node --test tests/grading-acceptance-examples.test.js tests/gradesheet.test.js tests/excel-export.test.js` bestehen lassen. Im laufenden H1, in fremden Schuljahren, Archiven und Sek II keine zusätzlichen Berichtszeiträume erzeugen. H1-Ausdruck und PDF-Sichtbarkeit erhalten.
- [x] **Lokaler Commit** · `fix: Jahresergebnis bei ausschließlicher H1-Bewertung anbieten`

---

## Abschlussprüfung und Freigabeentscheidung

Die folgenden Schritte prüfen die gemeinsame Fassung. Die 1.742 bestandenen Tests des Reviews sind der Ausgangswert. Die neuen Regressionstests kommen hinzu. Die 21 separat ausgeführten Paketprüfungen sind bereits Teil der Gesamtsuite.

- [x] **Nach jedem Paket** den Diff gegen den jeweiligen Ausgangsstand prüfen. Für jeden bearbeiteten Befund in `docs/superpowers/reports/2026-12-13-review-korrekturen.md` neu festhalten, welcher Test vorher scheiterte, was danach beobachtet wurde und welcher Commit geprüft wurde. Restprobleme getrennt nennen. Für den Umsetzungsbericht ausschließlich synthetische Beispiele verwenden.
- [x] **Gesamtlauf** im Projektordner mit installierten Abhängigkeiten aus `package-lock.json`. In einer frischen Prüfumgebung vorher `npm ci`. Alle Befehle müssen mit Exitcode 0 enden. Bei einem Fehler den betroffenen Schritt prüfen und den vollständigen Lauf nach der Korrektur wiederholen.

```powershell
npm run build
npm test
npm run check
npm run verify:artifact
npm run check:findings
npm run check:doc-links
npm run test:release
git diff --check
git status --short --branch
```

- [x] **Windows prüfen.** Falls ausschließlich Snapshot-Tests an Verknüpfungen oder dem Temp-Pfad scheitern, das Protokoll behalten und denselben vollständigen Lauf in einer dafür geeigneten Windows-Umgebung wiederholen. Keine Tests ausblenden.
- [x] **Browserabnahme** mit der gebauten Datei in einem isolierten Profil. V1 und V2 nach gültigem und abgelehntem Speichern neu starten. Einen Q4-Reimport abbrechen und bestätigen, eine Archivreaktivierung mit verschobener Grenze durchführen und danach Notentabelle, Schülerbericht und Excel-Ausgabe vergleichen.
- [x] **Dialogabnahme** bei 320, 375, 820 und 1280 CSS-Pixeln. Beide Einstiege, gleiche Leistungstitel, langsames Speichern, mehrfaches Escape, Tastaturfokus, Suchfilter, eingeklapptes Folgesemester und erneutes Öffnen durchspielen. Die Sitzung bei offener Sprachmatrix und offenem Druckfenster sperren. Danach müssen beide geschlossen und persönliche Inhalte verborgen sein.
- [x] **Druckkontrolle** mit verändertem Kommentar. Aktueller Druck zeigt den Entwurf der Rückmeldung, bestätigter Nachdruck den gespeicherten Stand. Beim Sammeldruck nur ausgewählte Personen ausgeben. H2-Jahresbericht aus D5 in der Druckansicht prüfen.
- [x] **Nachweise auswerten.** Die lokalen Diagnoseskripte aus dem Review beschreiben den alten Ablauf. Ihr Exitcode kann auch bei reproduziertem Fehler 0 sein. Geänderte Dialoge bei der Nachprüfung in separaten Kopien berücksichtigen. Die ursprünglichen Belege unverändert lassen.
- [x] **Entscheidung dokumentieren.** R01 erst schließen, wenn A1 und A2 nachgewiesen sind. Den Dialog mit den Ergebnissen zu R02, R03, R11 und R14 beurteilen. Für die Gesamtfreigabe alle 14 IDs einzeln als behoben oder noch offen ausweisen. Echte Tablet- und Papierproben getrennt als durchgeführt oder ausstehend kennzeichnen. Der Abschlussbericht löst keine Veröffentlichung aus.
