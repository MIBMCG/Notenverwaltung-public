# Klausurkorrektur – Umsetzungsplan

**Lokal umgesetzt.** Der [Prüfbericht](../reports/2026-12-09-notenverwaltung-abnahme.md) hält Ergebnisse und Abweichungen vom ursprünglichen Ablauf fest. Die folgenden Schritte dokumentieren die Planung.

> Für die Umsetzung paketweise `superpowers:executing-plans` oder bei gewählter Delegation `superpowers:subagent-driven-development` verwenden. Die Kästchen dokumentieren den Fortschritt.

**Ziel** ist ein gemeinsamer Korrekturbogen je schriftlicher Leistung mit Einzelansicht, Kursübersicht, bewusster Übernahme und nachdruckbarem Gutachten.

**Architektur** Die bestehende Leistung trägt einen optionalen verschlüsselten Korrekturbestand im normalen App-Zustand. Reine Fachfunktionen liefern Rechnung, Vergleich und Übernahmevorschau. Beide Ansichten und der Druck lesen daraus. Nur die bestätigte Übernahme ändert `scores`.

**Technik** JavaScript-Module, DOM, bestehende verschlüsselte Speicherung, Node ab 20, node:test und bestehender HTML-Build.

**Grundlage** [Freigegebener Entwurf, Abschnitt 6 und vollständige Sprachmatrix](../specs/2026-12-09-notentabelle-klausurkorrektur-design.md#6-klausurkorrektur), [fachliche Quellen](../../TODO.md). Nach den Paketen 1–5 auf deren aktuellem Stand umsetzen. Vor Beginn die gemeinsamen Einstiegspunkte der Notentabelle erneut abgleichen.

## Übergreifende Vorgaben

- Offline in einer HTML-Datei, ohne externe Dienste. Schnellrechner, direkte Eingabe, Kursgewichtung und Berichtsregeln erhalten. Keine neue Leistung beim Öffnen.
- Ein gemeinsamer Pflichtbogen einschließlich Nachschreiben mit gleichem Bogen. Abweichende Fassungen, individuelle Wahlaufgaben und vollständige Versionshistorie bleiben außerhalb dieser Fassung.
- Nur synthetische Testdaten. Kein Klartext in Protokollen, URLs, temporären Dateien oder Nebenspeichern. Ausdrucke und explizite vollständige Sicherungen gemäß bestehendem Schutz behandeln.
- Die folgenden Feldnamen und Modulgrenzen sind Umsetzungsvorschläge. Pfade gelten ab Repositorywurzel. Neue Module über den bestehenden Importgraphen von `src/legacy/application.js` einbinden. Tests mit `tests/harness/load-esm-graph.js` bzw. bestehendem App-Harness aufbauen. Bei Artefakttests vor jedem Lauf `npm run build` ausführen. `Notenverwaltung.html` ausschließlich generieren.
- Je Paket erst den genannten Test schreiben, den fachlich passenden Fehlschlag nachweisen, dann implementieren und denselben Lauf ohne Fehler wiederholen. Vor jedem lokalen Commit nur zugehörige Dateien einschließlich geändertem Bauprodukt vormerken und `git diff --cached --check` prüfen. Kein Push oder Release in diesem Plan.

## Besondere Prüffälle

1. Zwei gleiche Namen und neue IDs beim Import dürfen keine Rückmeldungen vertauschen (4).
2. Ein angezeigter gerundeter Grenzwert darf weder Note noch Farbe anheben (1).
3. Sperren während der letzten Eingabe muss die Privatsphäre auch bei Schreibfehler schützen (5, 8).
4. Eine zweite Änderung zwischen Vorschau und Bestätigung macht die Freigabe ungültig (7).
5. Zurückgezogene Druckfreigabe und geänderte Vorlagentexte dürfen aktuellen Druck und historischen Nachdruck nicht vermischen (8).

## 1. Rechenkern und Profile

- [ ] In `tests/exam-marking.test.js` unabhängige Sollwerte festhalten. `node --test tests/exam-marking.test.js` muss zunächst wegen fehlender Fachfunktionen scheitern. Für jede der 16 unten genannten Grenzen genau diesen BE-Wert von 100 einsetzen, alle Sprachwerte durchlaufen und insgesamt 256 Ergebnisse zählen.

```js
for (let f = 0; f <= 15; f++) {
  for (let s = 0; s <= 15; s++) {
    const expected = Math.min(f === 0 ? 1 : 15, Math.floor((9*f+s+5)/10))
    assert.equal(berlinCase(f,s).final, expected)
  }
}
```

- [ ] Testhelfer `berlinCase` auf die echte BE-Rechnung setzen. Jede Grenze exakt und beidseits im zulässigen Bereich prüfen. 94999/100000 bleibt 14 NP, 1/1 plus 0/9 ergibt 0 Fach-NP. Für 0 Fach-NP und 15 Sprach-NP sind Rohwert 1,5, gerundet 2 und gedeckelt 1 getrennt zu erwarten. Je Farbgrenze knapp darunter und darauf testen.
- [ ] Neu in `src/domain/exam-marking.js` die Funktionen `suggestProfile(course,phase)`, `validateProfile(profile)` (Fehlerliste), `evaluate(sheet,row,settings)` (Summen, offene Felder, Fehler, Fachwert, Sprachwert, Rohwert, Rundung, Deckel, finale Note oder null) und `taskBand(value,max,profile)` (Anteil, Band, Fehler) anlegen. Für Biologie, Chemie, Physik Sek II ab Q1 Berlin geschützt vorschlagen, ab Q3 auf Abiturmaßstäbe hinweisen. Für sonstige oder unklare Fächer eigene Vorlage mit expliziter Prüfung vor Freigabe. Fach und Phase beim Einrichten sichtbar machen. Vorschläge überschreiben keine gespeicherten Profile.
- [ ] Berlin fest auf ganze BE, 15 bis 0 NP mit Mindestprozenten `[95,90,85,80,75,70,65,60,55,50,45,40,33,27,20,0]`, 10 % Sprache, kaufmännische Rundung der Summe und Deckel 1 bei 0 Fach-NP setzen. Summierte BE mit summierten Maxima vergleichen. Dezimalgrenzen verlustfrei skalieren und per Kreuzprodukt vergleichen. Ganze oder halbe BE intern exakt in Halbeinheiten rechnen. Nur die Anzeige runden. Ganzzahlige Sprach-NP 0–15 verlangen, wenn gewichtet.
- [ ] Eigenes Schema als Kopie mit streng fallenden vollständigen Grenzen in [0,100] bis 0, Sprache 0–99 %, Schritt 1 oder 0,5, nächster ganzer Wert ab Hälfte aufwärts, alternativ Auf- oder Abrunden, Deckel an/aus. Unzulässige oder doppelte Grenzen, 100 % Sprache, Bruchteile bei NP und inkompatible Wechsel testen. Bei 0 % vorhandene Sprachdaten ignorieren und erhalten. Leere Eingaben bleiben null, echte 0 zählt. Negative, überhöhte, nicht endliche oder schrittfremde Werte als Fehler behandeln. Bei offenen Pflichtwerten nur vorläufige BE und keine Endnote.
- [ ] Sek I mit schulinternem vollständigem Schlüssel samt Tendenzen und Kurszuordnung aus `src/domain/grading.js` und `getSettingsForCourse` anbinden. Ohne Sprache Fachzeichen direkt verwenden. Mit Sprache beide Zeichen eindeutig in gültige Rechenwerte übersetzen und gewichten. Alle zulässigen Endzeichen zur ausdrücklichen Festsetzung anbieten, Bestätigung an aktuelle Eingaben und Zuordnung binden. Fehlende oder mehrdeutige Eingabewerte sperren. Gleiche Rechenwerte verschiedener Zeichen erlauben keine automatische Rückübersetzung. Test mit zwei solchen Zeichen, frei abweichender Festsetzung, geänderter Zuordnung und fehlendem Mapping. Kein Berlin und keine NP-Matrix in Sek I.
- [ ] Bänder für Sek II unter 5 rot, ab 5 orange, ab 7 gelb, ab 10 hellgrün, ab 13 grün. Sek I nach Hauptnote 5/6 rot bis 1 grün in derselben Folge, Tendenzen eingeschlossen. Leer neutral. Alle Fälle grün testen und als `feat: calculate exam results and bands` committen.

## 2. Bogen, Personen und bestätigter Stand

- [ ] `tests/exam-sheet.test.js` anlegen und `node --test tests/exam-sheet.test.js` zunächst rot ausführen. Zwei gleichnamige Personen, Aufgaben 1a und 1b, Umordnung, Umbenennung und Löschung mit 0 BE prüfen. Nach Abbruch muss der Zustand tief gleich bleiben. Ein bestätigter Stand muss Änderungen am Original unverändert überstehen.
- [ ] Neu in `src/domain/exam-sheet.js` den Vertrag für optionales `assessment.correction` definieren. Fehlend bleibt kompatibel. `createSheet(profile)` liefert `{version:1,profile,tasks:[],rows:[]}`. Geordnete Aufgaben tragen stabile ID, Titel, positives schrittgerechtes Maximum. Nur bewertete Blätter der Gliederung erfassen, Gruppensummen rein anzeigen. Kein leerer Bogen übernehmbar. Bestehendes Leistungsgewicht und Schnellrechner-Maximum unangetastet lassen.
- [ ] Je Zeile `studentId`, BE je Aufgaben-ID oder null, manuelle Sprache, Matrixauswahl mit Text, persönliche Druckfreigabe, optionaler Kommentar, ggf. bestätigtes Sek-I-Zeichen mit Eingabebasis und optionales `lastAccepted` speichern. Profil einschließlich Schlüssel, Version und verwendeter Textvorlage einfrieren. `changeSheet(sheet,edit,confirmedLoss)` liefert validierte Kopie oder Fehler. Vor Löschung belegter Aufgaben betroffene Werte zählen und explizit warnen. Nach Bestätigung nur aktuelle zugehörige Werte entfernen. Maxima, Schrittwechsel und Rückkehr zu Berlin gegen sämtliche Zeilen prüfen.
- [ ] `snapshotFor(context,row,instant)` erzeugt eine tiefe, eigenständig druckbare Kopie ohne rekursive Historie oder fremde Zeilen. Zielidentität über Elternleistung und Zeile, damalige Anzeigenamen, Datum, Aufgaben, Profil, Zuordnung, Eingaben, Rechnung, Endzeichen, bestätigte Zelle und nur freigegebene Ausgabe sichern. `compareRow(context,row)` vergleicht bewertungsrelevante Daten nach ID und Zielzelle separat. Punkteänderungen trotz gleicher Note, Schemaänderung und manuelles Leeren erkennen. Reihenfolge, reine Textänderung und deaktivierte Sprache lösen keine neue Übernahme aus. Separaten Feedbackunterschied anzeigen. Tests grün, Commit `feat: model correction drafts and accepted results`.

## 3. Speicherung, Importprüfung und Lebenszyklus

- [ ] In `tests/exam-lifecycle.test.js` Altbestand, vollständigen und offenen Bogen, manipulierte Sicherungen, Archiv und Jahreswechsel aufbauen. `node --test tests/exam-lifecycle.test.js tests/import-validation.test.js tests/lifecycle-acceptance.test.js` zunächst rot ausführen.
- [ ] In `src/transfer/import-validation.js` eine `validateRawCorrections(state)` vor jeder reparierenden Normalisierung neben `validateRawTermResults` in `src/legacy/application.js` sowie im validierten Endzustand ausführen. Aktive Daten, Einzelarchive, vollständigen Ersatz und Merge abdecken. Version, erlaubte Felder, Typen, eindeutige sichere IDs, Person/Kurs/Leistungsbezug, Aufgabenreferenzen, Werte, Profile, Matrixbereiche, Freigaben, Zeitpunkt und konsistente historische Rechnung prüfen. Historische Aufgaben und Texte gegen ihren eigenen Stand validieren. Abweichende aktuelle Zellen sind zulässig. Keine fehlerhaften Zusatzdaten still entfernen. Fehler ohne vertrauliche Inhalte melden.
- [ ] Erhalt in `src/domain/migrations.js` und durch verschlüsseltes Speichern, Entsperren, V1/V2-Wiederherstellung und neue Sicherung mit tiefem Vergleich nachweisen. Bestehende Speicherformate weiterverwenden. Bei beschädigter Eingabe kein Teilimport.
- [ ] In `src/domain/courses.js`, `src/domain/students.js` und den Löschdialogen in `src/legacy/application.js` auch reine Entwurfsreferenzen berücksichtigen. Abmeldung erhält Daten und sperrt Übernahme. Personen-, Leistungs- und Kurslöschung mit Verlusthinweis, Abbruch und konsistenter Bereinigung prüfen. Archiv schreibgeschützt samt Nachdruck und Löschschutz erhalten. Einzelarchiv muss alle referenzierten Personen enthalten. Wiederherstellung erhält Bogen, Nachfolger erhält keine personenbezogenen Daten. Inkompatiblen Stufenwechsel bei vorhandenem Bogen gegen Umdeutung schützen, vor Änderung blockieren und Grund nennen. Ändert sich die schriftliche Zuordnung, vorhandene Daten weiter lesbar halten und Übernahme neu prüfen.
- [ ] Sentinel-Kommentar und Matrixtext in CSV und entpacktem regulärem XLSX ausschließen, ebenfalls in Fehlerprotokollen und Klartextspeichern. Bestehende Exportpfade nur bei nachgewiesenem Leck ändern. Tests grün, Commit `feat: validate and protect stored exam corrections`.

## 4. Zusammenführen ohne Datenverlust

- [ ] `tests/import-merge.test.js` und `tests/import-merge-bundle.test.js` erweitern und beide mit `node --test` rot prüfen. Gleiche Namen bei verschiedenen IDs, neu zugeordnete IDs, reine Entwurfsreferenz, identischer Zweitimport, disjunkte Personen, kollidierende Aufgaben, abweichende Texte, Notenzellen und bestätigte Stände sowie geschütztes Archiv abdecken. Im Konfliktfall null Schreibvorgänge erwarten.
- [ ] In `src/transfer/import-merge.js` das Feld aus `assessmentMetadata` ausnehmen und im Leistungsdurchlauf explizit verarbeiten. Auch beim Klonen einer neuen Leistung Zeilen erst nach Remapping einsetzen. `noteStudentReference`, `studentIdMap`, `courseIdMap` und tatsächliche Zielleistung verwenden. Aufgaben-IDs bleiben innerhalb des Bogens stabil. Fehlende, mehrdeutige oder kollidierende Referenzen sperren. Keine Zuordnung anhand von Namen oder Reihenfolge.
- [ ] Leeren Bestand ergänzen, identische Daten einmal behalten, getrennte Personen nur bei kompatiblem Bogen und widerspruchsfreien Zielzellen vereinigen. Für geschützte bestehende Archive ausschließlich Gleichheit prüfen. Bei unvereinbaren Metadaten, Profilen, Zeilen, Ständen oder zugehörigen Noten Konflikte in der Vorschau verständlich benennen. `commitImportedState` bis zur externen Klärung und erneuten konfliktfreien Prüfung für den gesamten Import sperren. Geänderte Basis vor Speichern neu prüfen. Tests grün, Commit `feat: merge exam corrections by mapped identity`.

## 5. Einstieg, Einrichtung und sichere Navigation

- [ ] `tests/exam-workspace.test.js` neu anlegen. `node --test tests/exam-workspace.test.js tests/exam-calculator.test.js tests/manual-lock-flush.test.js` zunächst rot ausführen. Beide Einstiege müssen dieselbe ID öffnen, die Leistungsanzahl bleibt gleich. Letzte Eingabe ohne Blur, abgebrochener Wechsel, verzögertes Speichern, Fehler und Wiederholung prüfen.
- [ ] In `src/legacy/application.js` bei `renderExamSection` Kurs und schriftliche Leistung auswählbar machen. In beiden Tabellen über `appendAssessmentActionControls` „Korrigieren“ ergänzen. Statistik und Bearbeiten separat lassen. Schriftliche Rolle aus Kurskontext ermitteln, in Sek I bei unklarer Kategorie die schriftliche Zuordnung durch bewusste Auswahl klären. Vor Wechsel offene Tabelleneditoren abschließen. Rückkehr zu Kurs, Leistung und Fokus ermöglichen.
- [ ] Neu in `src/ui/exam-workspace.js` mit `renderExamWorkspace(container,context,actions)` Einrichtung und Ansichtswechsel aufbauen. Aufgaben hinzufügen, benennen, ordnen, entfernen. Geschütztes Berlin, „Eigenes Schema“, Prüfung, Abweichungen, fachliche Hinweise und kompatibles Zurücksetzen sichtbar machen. Auf schulische Vorgaben und Grenzen der technischen Wahl hinweisen. Sek-I-Schlüssel und Festsetzung aus Paket 1 anbieten.
- [ ] Editor bei `dashboardTransition.register` anmelden und beim Verlassen abmelden. Über `persistenceBoundary.capture()` auch Navigation, Backup und Sperre erfassen. Gültige Teilstände zeitnah über `commitStateChange` im aktuellen Kandidaten sichern. Eingaberevision beachten, damit spätere Eingaben beim Abschluss älterer Schreibvorgänge erhalten bleiben. Ungültige Rohtexte im aktiven Editor mit Fehlermeldung behalten und Wechsel verhindern. Abbruch erhält Eingaben. Bei Fehler letzten bestätigten Zustand erhalten und Wiederholung anbieten. Sperre niemals durch fehlerhafte Felder aufhalten, vorhandenen geschützten Fehler-/Verwerfungsweg nutzen. Nach Sperre keine lesbaren Eingaben oder verspäteten UI-Aktualisierungen. Tests grün, Commit `feat: open and persist the exam workspace`.

## 6. Beide Korrekturansichten und Sprachmatrix

- [ ] In `tests/exam-workspace.test.js` Wechsel Kurs → Person → Kurs, Eingabe 0 und Leeren, Enter vorwärts und Umschalt+Enter rückwärts bei gleicher Aufgabe, erste/letzte Person, Teilmatrix, Abwahl, Abbruch und Wechsel 10 → 0 → 10 % prüfen. `node --test tests/exam-workspace.test.js` zunächst rot ausführen.
- [ ] In `src/ui/exam-workspace.js` Kursansicht mit allen Aufgaben oder einer Aufgabe, Gesamt-BE, Sprachnote, Ergebnis, Bearbeitungsstand, letzter Übernahme und aktuell wirksamer Zelle aufbauen. Je Person vor/zurück, gleicher Eingabestand, Rechenweg, Kommentar und Gutachtenzugang. Unvollständige Summen als vorläufig ausweisen. Keine zweite veränderliche Kopie der Punkte führen.
- [ ] In `src/styles/legacy.css` schmale Ansichten, Fokus, Kontrast, horizontales Scrollen und Legende gestalten. Anteile am Maximum per Fokus und Touch anzeigen. Profilwechsel aktualisiert Grenzen, Bänder und Legende. Fehler mit Feldbezug und Text, Status auch ohne Farbe verständlich.
- [ ] Neu in `src/domain/exam-language.js` alle 18 bestätigten Texte aus der Tabelle im Entwurf wortgetreu mit Version hinterlegen und gegen eine feste Solltabelle testen. Sprachliche Normen, Ausdruck und Aufbau sowie äußere Form unabhängig in 13–15, 10–12, 7–9, 4–6, 1–3 oder 0 NP wählen. Auswahl optional, abwählbar, Abbrechen verwirft nur Dialogänderungen. Keine Mittelung, keine Kopplung an manuelle Spracheingabe. Fachliche Fehler nur im Fachteil. Druckfreigabe je Person ausdrücklich setzen, standardmäßig aus. Bei 0 % Sprache und Matrix ausblenden und vollständig erhalten. Tests grün, Commit `feat: share exam entries and individual language feedback`.

## 7. Einzelne oder mehrere Noten atomar übernehmen

- [ ] Neu in `tests/exam-transfer.test.js` Einzel-, Teil- und Mehrfachübernahme, leere gültige Zelle, echte 0, vorhandene Note, abweichende manuelle Änderung, veraltete Vorschau, Doppelklick, Abbruch, Speicherfehler und Wiederholung simulieren. `node --test tests/exam-transfer.test.js tests/state-commit.test.js tests/gradesheet.test.js` zunächst rot ausführen. Nach Fehler müssen alle Zellen und Schnappschüsse dem Ausgangszustand entsprechen. Nach Erfolg genau ein gemeinsamer Schreibvorgang für die Auswahl.
- [ ] Neu in `src/domain/exam-transfer.js` mit `previewTransfer(state,assessmentId,studentIds)` je Ziel Kurs, Leistung, Person, bisherige und neue Note oder konkreten Ausschlussgrund liefern. Aktive Einschreibung, schriftliche Rolle, persönliche Q4-Zulassung gemäß `isAssessmentNotScheduledForStudent`, Archiv, gültiges Schema, vollständige Werte und ggf. Sek-I-Festsetzung prüfen. Gemeinsame Q4-Regel bei Bedarf aus dem Legacy-Code auslagern. Fehlende Zelle oder leere gültige Zelle zulassen. Explizites „fehlt“, „entschuldigt“, nicht vorgesehen, abgemeldet und unvollständig auch mit hinterlegtem Wert überspringen.
- [ ] In der Oberfläche „Note übernehmen“ und „Vollständige Noten übernehmen“ mit Auswahl, Ausschlussliste und Bestätigung anbieten. Überschreiben bereits erfasster oder seit letzter Übernahme geänderter Zellen einschließlich zwischenzeitlicher Leerung ausdrücklich freigeben. Während des Schreibens erneute Auslösung sperren.
- [ ] `applyTransfer(candidate,approvedPreview,instant)` synchron innerhalb **eines** `commitStateChange` ausführen. Vorschau samt tatsächlichen Eingaben, Feedbackfreigaben, Zielstatus und Auswahl aus dem aktuellen Kandidaten erneut bilden. Bei jeder relevanten Änderung komplett abbrechen und neu bestätigen lassen. Sonst nur freigegebene `scores[studentId]` im bestehenden Format von `createScoreEntry` und je einen ersetzenden `lastAccepted` schreiben. Keine Folge einzelner Speicheraufrufe. Erst nach erfolgreichem Commit aktualisieren und Erfolg melden.
- [ ] Testen, dass geänderte Punkte und Profile die wirksame Note bis zur nächsten Übernahme erhalten. Manuelle Tabellenänderungen erkennen, reines Feedback separat behandeln. Kursrechnung übernimmt das Ergebnis genau einmal, bestehende Festsetzungen unangetastet lassen und nötige Kontrolle anzeigen. Erneute Bestätigung auch bei gleicher Note für aktualisierten Stand ermöglichen. Tests grün, Commit `feat: confirm and commit exam grades atomically`.

## 8. Einzelgutachten, Sammeldruck und Nachdruck

- [ ] Neu in `tests/exam-report.test.js` zwei Personen mit unterschiedlichen Freigaben, langem Kommentar, HTML-Sonderzeichen, später geändertem Profil und widerrufener Freigabe prüfen. `node --test tests/exam-report.test.js tests/privacy.test.js tests/reporting.test.js` zuerst rot ausführen. Im Einzel-DOM darf kein fremder Testname oder Kommentar vorkommen.
- [ ] Neu in `src/ui/exam-report.js` mit `buildExamReport(context,studentId,mode)` nur eine Person projizieren. Aktuell vor erster Übernahme, unvollständig oder abweichend deutlich „Entwurf“. Regulärer Sammeldruck enthält ausschließlich aktuelle vollständige übereinstimmende Fälle, ausgelassene Personen vorab nennen. Reine Feedbackänderung erlaubt regulären aktuellen Druck. Historischen Nachdruck separat mit Übernahmedatum und ausschließlich damals bestätigten Inhalten einschließlich damaliger Freigabe anbieten. Bei abweichender heutiger Freigabe vor historischem Druck darauf hinweisen.
- [ ] Aufgaben, erreichte und mögliche BE, Summen, Profil und Grenzen, Gewichtung, Rechenweg samt Rundung und ggf. Deckelgrund, Endnote, freigegebene ausgewählte Texte und optionalen Kommentar ausgeben. Sek I mit Sprachanteil trennt Rechenwert und Festsetzung. Bei 0 % sämtliche Sprachausgabe unterdrücken. Texte sicher als Text einsetzen. A4 mit Seitenbeginn je weiterer Person, umbrechenden langen Zeilen und ohne feste Seitenhöhe.
- [ ] In `src/legacy/application.js` über `openReportWindow` und `printWhenAssetsReady` integrieren. Blockiertes Fenster melden. Sperre über `maskPrivateRoot` auch während der Druckvorbereitung testen, verspätete Rückrufe dürfen nichts wieder öffnen. Tests grün, Commit `feat: print current and accepted exam reports`.

## 9. Abnahme und Übergabe

- [ ] Mit künstlichem Kurs in der lokal geöffneten HTML-Datei beide Tabellen, Rechner und Rückkehr per Maus, Tastatur und Touch bei 320/375 Pixeln sowie großem Kurs erproben. Null, leere Pflichtaufgabe, Nachschreiben, Profilwechsel, Sek-I-Festsetzung, Q4-Ausnahme und Teilauswahl durchspielen. Vor und nach Übernahme Kursrechnung und Status vergleichen.
- [ ] Dieselbe Korrektur in beiden Ansichten nach Sperre, Neustart, V1/V2-Wiederherstellung, Zusammenführung, Archiv und Rückholung vergleichen. Konflikt, Abbruch, Schreibfehler und Wiederholung einschließlich zweitem Fenster prüfen. Keine echten Schuldaten verwenden.
- [ ] A4-Vorschau einzeln und gesammelt mit und ohne Matrix sowie mehrseitigem Kommentar visuell prüfen. Historischen Nachdruck nach Profil- und Feedbackwechsel vergleichen. Seitenwechsel, Überläufe, fremde Daten und Schließen offener Fenster beim Sperren kontrollieren.
- [ ] `DOKUMENTATION.md` um Bedienung, Profilgrenzen, Abweichungen, vertrauliche Sicherung und Druck ergänzen. In `ARBEITSSTAND.md` geprüften Stand, Browser, Befunde und offene Grenzen dokumentieren. Aufgabenstatus in `docs/TODO.md` nur nach belegter Abnahme aktualisieren.
- [ ] Ab Repositorywurzel nacheinander ausführen. Jeder Befehl muss mit Code 0 enden, alle erwarteten Tests laufen, das erzeugte HTML muss bytegleich zum Kontrollbau sein. Bei Abweichung Ursache beheben und betroffene Abnahme wiederholen.

```powershell
npm run build
npm test -- --test-concurrency=1
npm run check
npm run verify:artifact
npm run check:findings
npm run check:doc-links
git diff --check
git status --short
```

- [ ] Nur nachvollziehbar geprüfte Änderungen lokal als `docs: record exam correction acceptance` abschließen. Offene Prüfungen ausdrücklich ausweisen. Veröffentlichung bleibt eine separate Entscheidung.
