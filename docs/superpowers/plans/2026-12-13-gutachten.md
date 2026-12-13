# Gutachten Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Gutachten direkt über einer schriftlichen Leistung bearbeiten, sicher übernehmen und mit optionaler Führung zur nächsten Arbeit gelangen.

**Architecture:** Ein gemeinsamer Editor bedient Dialog und Reiter. Die Oberfläche leitet Fortschritt und Hinweise aus dem vorhandenen Bewertungsstand ab. Die bestehende Sitzung bleibt für verschlüsselte Speicherung, Sperre und Druck zuständig.

**Tech Stack:** JavaScript, HTML-Dialog, CSS, esbuild, Node ab 20, node:test und bestehende DOM-Testumgebung.

**Spec:** [Freigegebener Entwurf vom 13.12.2026](../specs/2026-12-13-gutachten-design.md)

## Global Constraints

- „Gutachten“ in der Tabelle und Leistungsliste, „Klausuren & Gutachten“ in der Navigation.
- Die Anwendung bleibt eine offline nutzbare HTML-Datei. Nur aus den Quellen bauen.
- Berechnung, Profile, Sprachmatrix, ausdrückliche Übernahme, Druckinhalte, Archivrechte, Schnellrechner und Sicherungsformat erhalten.
- Keine personenbezogenen Daten in Bedienpräferenzen. Alle Proben verwenden synthetische Daten.
- Die Änderungen bleiben lokal auf dem Arbeitszweig. Keine Veröffentlichung.

## Review Focus

1. Während der offenen Sprachmatrix sperren. Beide Dialoge und Druckfenster verschwinden.
2. Fehler beim Speichern oder Konflikt. Keine stille Übernahme und kein Verlust beim Abbruch.
3. Identische Titel und gefilterte Ansicht. Nach Rückkehr stimmen Spalte, Werte, Fokus und Scrollposition.
4. Eine gültige Null, geänderte Punkte bei gleicher Endnote und reines Feedback zählen unterschiedlich.
5. Wiederholte Eingaben oder reduzierte Bewegung verursachen keine zusätzlichen Pulse.

---

### Task 1 — Sicherer Einstieg und Rückkehr

**Files:** `src/legacy/application.js`, `src/ui/exam-workspace.js`, `src/ui/exam-editor.js`, `src/styles/legacy.css`. Tests in `tests/dashboard-integration.test.js`, `tests/exam-workspace.test.js`, `tests/exam-concept-view.test.js` und `tests/exam-dialog.test.js`.

**Interfaces:** `renderExamWorkspace(container, view, actions)` gibt weiterhin die Aufräumfunktion zurück. `actions.embedded` bindet den Dialog an Kurs- und Leistungs-ID. `actions.back(courseId, assessmentId)` schließt ihn nach geschütztem Speichern. `actions.navigate(next)` ersetzt nur den inneren Arbeitsbereich im Dialog. Der Reiter nutzt dieselben Speicher- und Druckaktionen.

- [ ] Tests „Gutachten nur für schriftliche Leistung“, „Rückkehr zur gefilterten Spalte“, „Sperre bei offener Matrix“ und „Speicherfehler erneut versuchen oder ausdrücklich verwerfen“ ergänzen. Namensprüfungen im Reiter aktualisieren.

```js
assert.equal(actions.length, 2)
assert.equal(actions[0].textContent, 'Gutachten')
assert.equal(dialog.querySelector('.exam-calculator'), null)
assert.equal(app.root.querySelector('.exam-dialog'), null) // nach Schließen oder Sperre
assert.equal(app.document.activeElement, restoredTrigger) // bei normaler Rückkehr
```

- [ ] `node --test tests/exam-dialog.test.js tests/exam-workspace.test.js tests/exam-concept-view.test.js tests/dashboard-integration.test.js` zeigt zunächst die fehlenden Einstiege.
- [ ] Vor dem Öffnen Tabelleneditoren abschließen und IDs erneut prüfen. Dialog mit Titel, Schließen und Escape einbinden. Innere Dialoge zuerst schließen. Unterdialoge und Arbeitsbereich mit der Sitzung aufräumen.
- [ ] Schließen, Navigation und Übernahme gegen konkurrierende Aktionen sichern. Bei Speicherfehlern erneuten Versuch und bestätigtes Verwerfen nur des ungespeicherten Entwurfs anbieten. Tabellenwerte aus dem aktuellen Zustand anzeigen und die Ausgangsansicht wiederherstellen.
- [ ] Obigen Testlauf einschließlich Sperre und Rückkehr grün prüfen. Lokaler Commit `feat: Gutachten sicher aus der Notentabelle öffnen`.

### Task 2 — Fortschritt und nächste offene Arbeit

**Files:** `src/ui/exam-progress.js` neu, `src/ui/exam-workspace.js`, `tests/exam-progress.test.js` neu und `tests/exam-transfer-ux.test.js`.

**Interfaces:** `examProgress({course,assessment,settings,people,sheet,invalidIds})` liefert `{total,complete,accepted,openIds}` in bestehender Personenreihenfolge. `nextOpen(people,openIds,currentId)` liefert eine andere ID oder null. Beide verwenden den aktuellen Entwurf.

- [ ] Gemischten Kurs mit sechs bewertbaren Personen sowie den vier ausgeschlossenen Fällen testen. Drei vollständige Arbeiten, davon zwei bestätigt einschließlich einer Null. Nach reinem Feedback bleibt der Zähler gleich, nach Änderung der Bewertungsbasis sinkt er.

```js
assert.deepEqual([p.total, p.complete, p.accepted], [6, 3, 2])
assert.equal(afterFeedback.accepted, 2)
assert.equal(afterPointsChange.accepted, 1)
assert.equal(nextOpen(people, [first], last), first)
assert.equal(nextOpen(people, [first], first), null)
```

- [ ] `node --test tests/exam-progress.test.js tests/exam-transfer-ux.test.js` scheitert zunächst an der fehlenden Fortschrittsanzeige.
- [ ] Aktuelle Gültigkeit mit `evaluate`, `compareRow`, Kursstatus und Q4-Regel bestimmen. „X von Y korrigiert · Z Noten übernommen“ in beiden Ansichten zeigen. Kursauswahl für Druck und Übernahme vom Zähler trennen.
- [ ] „Nächste offene Arbeit“ zyklisch einbinden, keine Navigation bei ungültigen Werten. „Übernehmen und weiter“ behält die normale Reihenfolge. Berechnetes Ergebnis und Tabellennote gegenüberstellen.
- [ ] Testlauf grün prüfen und lokal als `feat: Korrekturfortschritt und offene Arbeiten anzeigen` sichern.

### Task 3 — Bedienhilfen, Gestaltung und Gesamtprüfung

**Files:** `src/ui/exam-guidance.js` und `tests/exam-guidance.test.js` neu, `src/ui/exam-workspace.js`, `src/styles/legacy.css`, `src/legacy/application.js`, `DOKUMENTATION.md`, `docs/KURZANLEITUNG.md`, generierte `Notenverwaltung.html`.

**Interfaces:** `createExamGuidance(root, view)` verwaltet Hinweistext, Einstellung und ein Ziel je Zustandswechsel. `update({key,text,target})` bekommt einen stabilen Schritt, Hilfetext und die optionale Schaltfläche. Die Einstellung ist lokal und ohne Personendaten. Die Fachlogik bleibt davon unabhängig.

- [ ] Tests „Vollständig nach Sprachnote“, „Kein Wiederholen beim Tippen“, „Kein Puls bei Fehler, reduzierter Bewegung oder überschreibender Bestätigung“ und „Auswahl und Nachdruck bleiben erhalten“ anlegen.

```js
assert.equal(root.querySelectorAll('.exam-pulse').length, 1)
assert.equal(root.querySelector('.exam-pulse').textContent, 'Übernehmen und weiter')
assert.equal(repeatedStarts, 0)
assert.equal(root.querySelector('.exam-pulse'), null) // nach Abschalten
```

- [ ] `node --test tests/exam-guidance.test.js tests/exam-workspace.test.js tests/exam-transfer-ux.test.js` zeigt fehlende Führungszustände.
- [ ] „Hinweise mit Puls“, „Nur Hinweise“ und „Hilfe aus“ einbinden. Fehler vor Pflichtangaben, dann Einrichtung oder Übernahme, anschließend Druck bei Verbleib. Zweimal sanft die Farbe betonen, nie automatisch fokussieren oder bestätigen.
- [ ] Kopf, Ansichten, Eingaben, Fortschritt, Ergebnis und feste Aktionsleiste nach Vorschau gestalten. Grün für Übernahme, Blau für Navigation, Violett für Sprache und Druck, Orange für offene Angaben, Rot für Fehler und Verwerfen. Tastaturfokus und Text unabhängig von Farben sichtbar halten.
- [ ] Anleitungen und Bedienbegriffe angleichen. `npm run build` erzeugt die Anwendung. Testlauf wiederholen und `npm test`, `npm run check`, `npm run verify:artifact`, `npm run check:findings`, `npm run check:doc-links`, `npm run test:release` und `git diff --check` ohne Fehler ausführen.
- [ ] Im Browser mit Beispieldaten bei 320, 375, Tablet- und Desktopbreite prüfen. Helle und dunkle Ansicht, Tastatur, Schließen, Übernahme, erneutes Öffnen, Matrix, Sperre, Druck und Eingabefehler abdecken. Grenzen der Abnahme festhalten.
- [ ] Nur eigene Änderungen lokal als `feat: Gutachten mit dezenten Hinweisen und klaren Aktionen führen` sichern. Gesamtdifferenz gegen `main` unabhängig prüfen und Korrekturen erneut testen.
