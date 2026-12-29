# Teilnoten in Notenübersichten

Ziel ist eine gemeinsame Berechnung in der Offline-Anwendung mit JavaScript und Node-Tests gemäß [Entwurf](../specs/2026-12-29-teilnoten-design.md).

## Global Constraints
Nur synthetische Daten. Ohne neue Abhängigkeiten. Keine Veröffentlichung. Unabhängige Prüfung und ein gemeinsamer Build aus den Quellen.

## Review Focus
Null Punkte, Halbjahreswechsel, unbesetzte Kategorien, archivierte Rollen, fehlgeschlagene Speicherung.

### Task 1: Persistenz und Kategorien
- [x] In src/domain und src/transfer das Feld category.part (AT/ST) und course.partGradeOverrides mit studentId, term, part, value sichern. Migration, Archiv und Zusammenführen mit Tests auf Duplikate, 0 und widersprechende Zuordnung prüfen.
- [x] DomainModel.setPartGrade(state, courseId, studentId, term, part, valueOrNull) und deleteCategory(state, categoryId) mit Schutz vor Datenverlust testen.

### Task 2: Rechenweg
- [x] In src/domain/grading.js und grading-logic.js computePartGrades(assessments, course, studentId, settings, term) bereitstellen. AT und ST enthalten average, value, manual und weight (effektiver Anteil von 0 bis 1). overall ist die gewichtete Summe oder null. Prüfen mit Halbwerten, leerer Kategorie und Q4.
- [x] Vorhandene Rechentests mit unabhängig nachgerechneten Ergebnissen aktualisieren.

### Task 3: Notentabelle
- [x] In src/legacy/application.js die AT/ST-Felder einbauen. Eingabe, Löschen, Kurswechsel, H2-Jahreswert und Aktualisierung nach Einzelnotenänderung mit tests/gradesheet.test.js prüfen.

### Task 4: Einstellungen und Ausgaben
- [x] Einstellungen, Details, Einzel- und Klassendruck, Excel und integrierte Selbsttests in src/legacy/application.js anpassen. Gezielte Tests vor und nach der Änderung.
- [x] npm run build, npm test, npm run check, npm run check:findings, npm run check:doc-links, npm run verify:artifact, git diff --check und unabhängige Prüfung. Stand und Praxisproben dokumentieren.

## Prüfung am 29. Dezember 2026

Ausgangsstand 1.8.2, lokaler Zweig `codex/teilnoten-at-st`. Die neue Rechnung gilt für aktive und archivierte Kurse. Rückweg und Datensicherung sind im [Arbeitsstand](../../../ARBEITSSTAND.md) beschrieben.

- Alle 1.910 automatisierten Tests bestanden, einschließlich der Paketprüfungen. Windows erlaubte keine symbolischen Dateilinks. Verzeichnisverknüpfungen wurden real und drei Antworten der Systemprüfung simuliert getestet. Syntaxprüfung, 78 Befunde gegen 58 Quellprüfsummen, 107 lokale Dokumentationslinks, der bytegenaue Vergleich der HTML-Datei und die Prüfung auf unerwünschte Leerzeichen waren erfolgreich.
- Die unabhängige Prüfung und die Nachprüfung betrafen insbesondere die Jahresnote bei ausschließlich in H1 erfassten Leistungen, die Q4-Ausnahmen, abweichende Vorlagen, den Sicherungsimport und die Vorschau beim Zusammenführen. Für die Befunde gibt es Regressionstests.
- Mit Dezimalgewichten bleibt die Rundung auch in umgekehrter Reihenfolge stabil. Der Wiederherstellungstest mit beiden verschlüsselten Backupformaten erhält eine manuelle 0 auch nach erneutem Öffnen. Nach dem Zurücksetzen erscheinen wieder 8 Punkte.
- Chrome mit isoliertem Profil und synthetischen Daten bei 390, 1.280 und 1.366 Pixeln Breite. Manuelle Auswahl, Neuladen, Auto, Zuordnung und Löschen einer neuen Kategorie bestanden. In Q4 ergaben sich bei AT 11 und ST 8 genau 10 Punkte mit Klausur und 11 ohne Klausur. Mit AT 0 und Klausur lautete der Rechenwert 2,67. In Sek I wechselte das Jahresergebnis bei der manuellen Änderung des AT von 4 auf 3 und zurück.
- Der Sammeldruck erzeugte für Sek I und Sek II jeweils zwei A4-PDF-Seiten für zwei Testpersonen. Die Druckansichten enthielten Teilnoten und Anteile. Für die Person ohne Klausur in Q4 enthielt die Zusammenfassung ausschließlich den AT.

## Noch offen für die gemeinsame Praxisprobe

- Auf einem echten Tablet im Testkurs AT oder ST per Touch ändern, den Kurs wechseln und erneut öffnen. Die Auswahl soll erhalten bleiben und sich über Auto zurücksetzen lassen.
- Einen Testbericht auf Papier ausgeben. Beide Teilnoten mit den Angaben im Kurs vergleichen und Lesbarkeit, Seitenumbruch und Unterschriftenbereich prüfen.
- Vor der Übernahme eigener Daten eine separate verschlüsselte Sicherung erstellen. Mit einer Kopie die Zuordnung eigener Kategorien und die Vorlagen der Fachkonferenz prüfen. Veröffentlichung und praktische Abnahme durch Marco stehen aus.
