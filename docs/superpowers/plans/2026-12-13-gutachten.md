# Gutachten – Umsetzungsplan

**Lokal umgesetzt und geprüft am 13.12.2026.** Die drei Arbeitsschritte wurden getrennt umgesetzt und jeweils unabhängig geprüft. Der geprüfte Anwendungsstand ist `3cb2057` auf dem Arbeitszweig `codex/gutachten-bedienung`. Die Versionsanzeige bleibt bei 1.8.0. Es gab keine Veröffentlichung.

## Ergebnisse und Grenzen der Prüfung

- Im Gesamtlauf mit `npm test` bestanden alle 1.742 Tests. Auch die 21 Release-Prüfungen, die Syntaxprüfung, der bytegenaue Vergleich der erzeugten HTML-Datei mit den Quellen, das Befundregister, die lokalen Dokumentationslinks und `git diff --check` waren erfolgreich.
- Mit einem verschlüsselten Beispielkurs im Browser wurden Einstieg, Tastaturführung, Sprachmatrix, Notenübernahme, Abbruch beim Überschreiben, Wiederöffnen, Sperre und Rückkehr zur gefilterten Tabelle geprüft. Bei 25 von 32 BE und 13 Sprachpunkten kamen nach ausdrücklicher Übernahme 11 NP in der Tabelle an. Die Ansichten wurden bei 320, 375, 820 und 1280 Pixel Breite geprüft.
- Bei einer fehlenden Sprachnote und nach Entfernen einer leeren Aufgabe pulsierte jeweils genau ein Ziel zweimal. Auch „Nur Hinweise“ und „Hilfe aus“ wurden geprüft. Bei ausgeschalteter Hilfe blieb die Fehlermeldung zu ungültigen BE sichtbar.
- Die Gesamtprüfung deckte einen möglichen Entwurfsverlust beim Wechsel des globalen Kurses auf. Nach der Korrektur blieben die unmittelbar vorher eingetragenen 2 BE auch nach dem Neuladen im richtigen Kurs erhalten. Die gleichnamige Klausur im zweiten Kurs blieb unberührt. Automatisierte Tests sichern den Wechsel vor der automatischen Speicherung und nach einem Speicherfehler ab. Sie prüfen auch den erneuten Speicherversuch und die anschließende Übernahme in die richtige Tabelle.
- Beim Einzel-, Auswahl- und Nachdruck prüfte ein zusätzlicher Test die erzeugten Dokumente über ein simuliertes Druckfenster. Das separate Druckfenster war im eingebauten Browser nicht einsehbar. Ein Test auf einem echten Tablet und ein Papierausdruck stehen aus.

## Ursprünglicher Plan

**Ziel** ist es, Gutachten direkt über einer schriftlichen Leistung zu bearbeiten, die Note sicher zu übernehmen und mit optionaler Führung zur nächsten Arbeit zu gelangen.

Ein gemeinsamer Editor bedient Dialog und Reiter. Die Oberfläche leitet Fortschritt und Hinweise aus dem vorhandenen Bewertungsstand ab. Die bestehende Sitzung bleibt für verschlüsselte Speicherung, Sperre und Druck zuständig.

Die Umsetzung nutzt JavaScript, HTML-Dialog, CSS, esbuild, Node ab 20, `node:test` und die bestehende DOM-Testumgebung.

[Freigegebener Entwurf vom 13.12.2026](../specs/2026-12-13-gutachten-design.md)

## Übergreifende Vorgaben

- „Gutachten“ in der Tabelle und Leistungsliste, „Klausuren & Gutachten“ in der Navigation.
- Die Anwendung bleibt eine offline nutzbare HTML-Datei. Nur aus den Quellen bauen.
- Berechnung, Profile, Sprachmatrix, ausdrückliche Übernahme, Druckinhalte, Archivrechte, Schnellrechner und Sicherungsformat erhalten.
- Keine personenbezogenen Daten in Bedienpräferenzen. Alle Proben verwenden synthetische Daten.
- Die Änderungen bleiben lokal auf dem Arbeitszweig. Keine Veröffentlichung.

## Prüfschwerpunkte

1. Während der offenen Sprachmatrix sperren. Beide Dialoge und Druckfenster verschwinden.
2. Fehler beim Speichern oder Konflikt. Keine stille Übernahme und kein Verlust beim Abbruch.
3. Identische Titel und gefilterte Ansicht. Nach Rückkehr stimmen Spalte, Werte, Fokus und Scrollposition.
4. Eine gültige Null, geänderte Punkte bei gleicher Endnote und reines Feedback zählen unterschiedlich.
5. Wiederholte Eingaben oder reduzierte Bewegung verursachen keine zusätzlichen Pulse.

---

### Schritt 1 — Sicherer Einstieg und Rückkehr

**Betroffene Dateien**

`src/legacy/application.js`, `src/ui/exam-workspace.js`, `src/ui/exam-editor.js`, `src/styles/legacy.css`. Tests in `tests/dashboard-integration.test.js`, `tests/exam-workspace.test.js`, `tests/exam-concept-view.test.js` und `tests/exam-dialog.test.js`.

**Schnittstellen**

`renderExamWorkspace(container, view, actions)` gibt weiterhin die Aufräumfunktion zurück. `actions.embedded` bindet den Dialog an Kurs- und Leistungs-ID. `actions.back(courseId, assessmentId)` schließt ihn nach geschütztem Speichern. `actions.navigate(next)` ersetzt nur den inneren Arbeitsbereich im Dialog. Der Reiter nutzt dieselben Speicher- und Druckaktionen.

- [x] Tests „Gutachten nur für schriftliche Leistung“, „Rückkehr zur gefilterten Spalte“, „Sperre bei offener Matrix“ und „Speicherfehler erneut versuchen oder ausdrücklich verwerfen“ ergänzen. Namensprüfungen im Reiter aktualisieren.

```js
assert.equal(actions.length, 2)
assert.equal(actions[0].textContent, 'Gutachten')
assert.equal(dialog.querySelector('.exam-calculator'), null)
assert.equal(app.root.querySelector('.exam-dialog'), null) // nach Schließen oder Sperre
assert.equal(app.document.activeElement, restoredTrigger) // bei normaler Rückkehr
```

- [x] `node --test tests/exam-dialog.test.js tests/exam-workspace.test.js tests/exam-concept-view.test.js tests/dashboard-integration.test.js` zeigt zunächst die fehlenden Einstiege.
- [x] Vor dem Öffnen Tabelleneditoren abschließen und IDs erneut prüfen. Dialog mit Titel, Schließen und Escape einbinden. Innere Dialoge zuerst schließen. Unterdialoge und Arbeitsbereich mit der Sitzung aufräumen.
- [x] Schließen, Navigation und Übernahme gegen konkurrierende Aktionen sichern. Bei Speicherfehlern erneuten Versuch und bestätigtes Verwerfen nur des ungespeicherten Entwurfs anbieten. Tabellenwerte aus dem aktuellen Zustand anzeigen und die Ausgangsansicht wiederherstellen.
- [x] Obigen Testlauf einschließlich Sperre und Rückkehr grün prüfen. Lokaler Commit `feat: Gutachten sicher aus der Notentabelle öffnen`.

### Schritt 2 — Fortschritt und nächste offene Arbeit

**Betroffene Dateien**

`src/ui/exam-progress.js` neu, `src/ui/exam-workspace.js`, `tests/exam-progress.test.js` neu und `tests/exam-transfer-ux.test.js`.

**Schnittstellen**

`examProgress({course,assessment,settings,people,sheet,invalidIds})` liefert `{total,complete,accepted,openIds}` in bestehender Personenreihenfolge. `nextOpen(people,openIds,currentId)` liefert eine andere ID oder null. Beide verwenden den aktuellen Entwurf.

- [x] Gemischten Kurs mit sechs bewertbaren Personen sowie den vier ausgeschlossenen Fällen testen. Drei vollständige Arbeiten, davon zwei bestätigt einschließlich einer Null. Nach reinem Feedback bleibt der Zähler gleich, nach Änderung der Bewertungsbasis sinkt er.

```js
assert.deepEqual([p.total, p.complete, p.accepted], [6, 3, 2])
assert.equal(afterFeedback.accepted, 2)
assert.equal(afterPointsChange.accepted, 1)
assert.equal(nextOpen(people, [first], last), first)
assert.equal(nextOpen(people, [first], first), null)
```

- [x] `node --test tests/exam-progress.test.js tests/exam-transfer-ux.test.js` scheitert zunächst an der fehlenden Fortschrittsanzeige.
- [x] Aktuelle Gültigkeit mit `evaluate`, `compareRow`, Kursstatus und Q4-Regel bestimmen. „X von Y korrigiert · Z Noten übernommen“ in beiden Ansichten zeigen. Kursauswahl für Druck und Übernahme vom Zähler trennen.
- [x] „Nächste offene Arbeit“ zyklisch einbinden, keine Navigation bei ungültigen Werten. „Übernehmen und weiter“ behält die normale Reihenfolge. Berechnetes Ergebnis und Tabellennote gegenüberstellen.
- [x] Testlauf grün prüfen und lokal als `feat: Korrekturfortschritt und offene Arbeiten anzeigen` sichern.

### Schritt 3 — Bedienhilfen, Gestaltung und Gesamtprüfung

**Betroffene Dateien**

`src/ui/exam-guidance.js` und `tests/exam-guidance.test.js` neu, `src/ui/exam-workspace.js`, `src/styles/legacy.css`, `src/legacy/application.js`, `DOKUMENTATION.md`, `docs/KURZANLEITUNG.md`, generierte `Notenverwaltung.html`.

**Schnittstellen**

`createExamGuidance(root, view)` verwaltet Hinweistext, Einstellung und ein Ziel je Zustandswechsel. `update({key,text,target})` bekommt einen stabilen Schritt, Hilfetext und die optionale Schaltfläche. Die Einstellung ist lokal und ohne Personendaten. Die Fachlogik bleibt davon unabhängig.

- [x] Tests „Vollständig nach Sprachnote“, „Kein Wiederholen beim Tippen“, „Kein Puls bei Fehler, reduzierter Bewegung oder überschreibender Bestätigung“ und „Auswahl und Nachdruck bleiben erhalten“ anlegen.

```js
assert.equal(root.querySelectorAll('.exam-pulse').length, 1)
assert.equal(root.querySelector('.exam-pulse').textContent, 'Übernehmen und weiter')
assert.equal(repeatedStarts, 0)
assert.equal(root.querySelector('.exam-pulse'), null) // nach Abschalten
```

- [x] `node --test tests/exam-guidance.test.js tests/exam-workspace.test.js tests/exam-transfer-ux.test.js` zeigt fehlende Führungszustände.
- [x] „Hinweise mit Puls“, „Nur Hinweise“ und „Hilfe aus“ einbinden. Fehler vor Pflichtangaben, dann Einrichtung oder Übernahme, anschließend Druck bei Verbleib. Zweimal sanft die Farbe betonen, nie automatisch fokussieren oder bestätigen.
- [x] Kopf, Ansichten, Eingaben, Fortschritt, Ergebnis und feste Aktionsleiste nach Vorschau gestalten. Grün für Übernahme, Blau für Navigation, Violett für Sprache und Druck, Orange für offene Angaben, Rot für Fehler und Verwerfen. Tastaturfokus und Text unabhängig von Farben sichtbar halten.
- [x] Anleitungen und Bedienbegriffe angleichen. `npm run build` erzeugt die Anwendung. Testlauf wiederholen und `npm test`, `npm run check`, `npm run verify:artifact`, `npm run check:findings`, `npm run check:doc-links`, `npm run test:release` und `git diff --check` ohne Fehler ausführen.
- [x] Im Browser mit Beispieldaten bei 320, 375, Tablet- und Desktopbreite prüfen. Helle und dunkle Ansicht, Tastatur, Schließen, Übernahme, erneutes Öffnen, Matrix, Sperre, Druck und Eingabefehler abdecken. Grenzen der Abnahme festhalten.
- [x] Nur eigene Änderungen lokal als `feat: Gutachten mit dezenten Hinweisen und klaren Aktionen führen` sichern. Gesamtdifferenz gegen `main` unabhängig prüfen und Korrekturen erneut testen.
