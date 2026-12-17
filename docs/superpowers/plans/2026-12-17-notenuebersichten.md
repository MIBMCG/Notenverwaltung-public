# Notenübersichten und Stammklassen – Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Richtige Klassen und Gewichtungen beim Drucken einzelner Notenübersichten und ganzer Klassen.

**Architecture:** Die vorhandenen Berichte und den Schuljahresassistenten erweitern. Klassen aus den Stammdaten und historischen Einschreibungen unterscheiden. Änderungen über die bestehende Speichertransaktion führen.

**Tech Stack:** JavaScript, Node.js ≥20, node:test, esbuild, Offline-HTML.

**Spec:** [Notenübersichten und Stammklassen](../specs/2026-12-17-notenuebersichten-design.md)

## Global Constraints

- Berechnung, Freigaben, Archiv und Sitzungssperre schützen. Ausschließlich synthetische Testdaten verwenden.
- Keine neue Abhängigkeit. Offline-HTML durch den Build erzeugen. Keine Veröffentlichung.

## Review Focus

- Zusätzliche Filter dürfen keine unbemerkte Teilliste als ganze Klasse ausgeben.
- Bei ×0,5 und verborgenen Leistungen den richtigen Faktor anzeigen und die Druckfreigabe einhalten.
- Bei gemischten Kursen die Stammklasse nicht aus dem Kursnamen ableiten.
- Bei Abbruch, Speicherfehler und doppelter Übernahme den Bestand schützen.
- Vorjahr und aktuelles Jahr in einem Bericht unterscheidbar halten.

---

### Task 1: Gewichtungen und direkter Klassendruck

**Files:** `src/legacy/application.js` (Berichtstabellen, Schülerdetails und Filter), `src/styles/legacy.css`, `tests/report-scope-view.test.js`, bei Bedarf `tests/reporting.test.js` und `tests/students-concept-view.test.js`.

**Interfaces:** Vorhandene `getFilteredStudents()`, `termSelect`, `massPrintBtn` und `openReportWindow()` wiederverwenden. Nur Berichtszeilen, Bedienung und Druckumfang ändern. Klassen im Kopf, Klassendaten und das Bauen der HTML-Datei übernimmt die Integration.

- [x] Zuerst über die echte Oberfläche und erzeugtes HTML prüfen. Schülerdetails, Einzel- und Sammeldruck zeigen je sichtbarer Leistung `assert.match(row, /×0,5/)` und ×2 neben der Note, auch bei „Alle Halbjahre“. Verborgene Leistungen bleiben im PDF verborgen.
- [x] Klassenauswahl 8n mit zwei Personen und einer fremden 8a prüfen. `assert.equal(printedCount, 2)` und nur 8n, kein automatisches Druckfenster. Bei zusätzlicher Namenssuche oder Kursfilter die Einschränkung explizit aufheben lassen, ehe „Ganze Klasse drucken“ verfügbar ist. Der normale gefilterte Druck bleibt erhalten.
- [x] Rot nachweisen mit `node --test tests/report-scope-view.test.js` oder gezieltem Namensfilter.
- [x] Spalte „Gewichtung“ in allen Ausgabevarianten mit gemeinsamem Format wie in der Notentabelle darstellen, ohne die Rechenwerte zu ändern. Keine neuen Abhängigkeiten. Den direkten Druck bei der Klassenauswahl sichtbar machen, Zeitraum und Anzahl vorab anzeigen. Nur einen Druckablauf pflegen. Bei leerer Auswahl keinen Klassendruck anbieten. Schmale Ansicht und Tastatur beachten.
- [x] Gezielte Tests einschließlich bestehender Drucktests grün prüfen. Eigene Änderungen prüfen, Commit und Gesamtprüfung mit der Integration koordinieren.

### Task 2: Stammklasse korrigieren und fortführen

**Files:** `src/domain/students.js`, `src/legacy/application.js`, `src/styles/legacy.css`, `tests/school-year-dialog.test.js`, `tests/domain-students-module.test.js`, `tests/students-concept-view.test.js` bzw. eigene fokussierte Testdatei.

**Interfaces:** Die Auswahl ruft eine gemeinsame fachliche Korrektur über `commitStateChange` auf. Die Berichte bestimmen die Klasse für den gewählten Zeitraum aus den Stammdaten und historischen Zuordnungen.

- [x] Rot prüfen mit `node --test tests/school-year-dialog.test.js tests/domain-students-module.test.js` und den neuen Oberflächentests. Nach 7n → 8n soll `assert.equal(student.homeClass, '8n')` gelten. Abgewählte Personen, alte 7n und Bewertungen bleiben unverändert.
- [x] Die Vorschau an die Stammklassenauswahl anbinden. Namen, Klassenziel und Ausnahmen prüfen, Abbruch, Speicherfehler und doppelte Bestätigung absichern. Beim regulären Wechsel nicht mehrfach hochzählen.
- [x] Für Einzelausdruck und Sammeldruck die aktuelle Klasse und bei belegtem Vorjahr 7n anzeigen. Mit gemischten Kursen und mehreren Jahren prüfen. Historische Zuordnungen schützen. Alle betroffenen Tests grün prüfen.
- [x] Bedienhinweise und Aufgabenliste nachführen. Neue öffentliche Dateien in `scripts/public-files.json` aufnehmen. `npm run build`, `npm run verify:artifact`, `npm run check`, `npm run check:findings`, `npm run check:doc-links`, `npm test` und `git diff --check` prüfen. Änderungen lokal sichern und unabhängig nachprüfen.

## Prüfung am 17. Dezember 2026

Alle 1.874 Tests und die 21 Pakettests bestanden. Die erzeugte Offline-Datei stimmt bytegenau mit den Quellen überein. Syntax, Prüfregister und lokale Dokumentationslinks wurden geprüft.

Die Gegenprobe in Chrome mit fiktiven Daten ergab 30 A4-Seiten für 30 aktuelle Klassenmitglieder. Weder eine Person aus einer früheren 8n noch eine aus der 8b erschien im Klassenausdruck. Weitere PDF-Proben deckten Einzelberichte, das Vorjahr und mehrere Schuljahre ab. Die Prüfung umfasste keinen Papierausdruck.

Die unabhängige Nachprüfung hat den Umfang des Klassendrucks und den Jahresbezug archivierter sowie reaktivierter CSV-Kurse bestätigt. Bei undatierten Kursen lässt sich aus Leistungen mehrerer Jahre kein eindeutiges Klassenjahr ableiten.
