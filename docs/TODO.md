# Wünsche zur Notenverwaltung

## In Version 1.8.4 umgesetzt · 29. Dezember 2026

- [x] [Teilnoten farbig anzeigen und Spaltengruppen je Kurs anordnen](KURZANLEITUNG.md#at-und-st-prüfen-und-ändern).
- [x] Danksagung um Dr. Martin Linke ergänzen.

## In Version 1.8.3 umgesetzt · 29. Dezember 2026

- [x] [Gerundete Teilnoten je Person und Zeitraum ändern und zurücksetzen](KURZANLEITUNG.md#at-und-st-prüfen-und-ändern).
- [x] Alle Kategorien AT oder ST zuordnen und ungenutzte Kategorien löschen.

## In Version 1.8.2 umgesetzt · 17. Dezember 2026

- [x] **Gewichtungen anzeigen.** Schülerdetails, Einzel- und Sammeldruck zeigen die Gewichtung direkt neben der Note.
- [x] **Stammklasse beim Schuljahreswechsel aktualisieren.** Die bestätigte Zuordnung führt die 7n als 8n fort. Historische Berichte verwenden die frühere persönliche Einschreibung. Veraltete Stammdaten lassen sich [mit einer Vorschau korrigieren](KURZANLEITUNG.md#eine-veraltete-stammklasse-korrigieren).
- [x] **Klassenausdruck vereinfachen.** Unter [Stammdaten](KURZANLEITUNG.md#eine-ganze-klasse-drucken) die Klasse auswählen und **Ganze Klasse drucken** wählen.

## Stand der Version 1.8.1

Version 1.8.1 vom 13. Dezember 2026 ergänzt den Gutachtendialog und die [Korrekturen aus dem Review](superpowers/reports/2026-12-13-review-korrekturen.md). Alle sechs ursprünglichen Pakete sind seit 1.8.0 enthalten. Unterschiedliche Nachschreibfassungen und individuelle Wahlaufgaben bleiben Optionen für später. Pro Leistung gilt weiterhin ein gemeinsamer Bogen. Der [Prüfbericht](superpowers/reports/2026-12-09-notenverwaltung-abnahme.md) dokumentiert die Ergebnisse und Grenzen. Reihenfolge der Arbeit: Semestergrenzen, Gewichtung, Statistik, Sortierung, offene Bewertungen, Klausurkorrektur.

Das [Umsetzungskonzept mit Prüfkriterien und Sprachmatrix](superpowers/specs/2026-12-09-notentabelle-klausurkorrektur-design.md) ist seit dem 09.12.2026 freigegeben. Der [technische Einstieg](superpowers/plans/2026-12-09-semestergrenzen.md) verlinkt alle drei Teilpläne.

## Zeiträume

- [x] Voreinstellungen für neue Bestände in 1.7.2, 1.7.3 und im Entwicklungsstand `0008998` geprüft. Alle drei verwenden für beide Stufen den 01.08. als Schuljahresbeginn und den 01.02. als Halbjahreswechsel. Individuell gespeicherte Einstellungen können abweichen.
- [x] In Sek II die folgenden Standardzeiträume einschließlich der Grenztage einstellen.

| Semester | Beginn | Ende | Beispiel |
|---|---|---|---|
| Q1 | 01.08. | 31.12. | 01.08.2026 bis 31.12.2026 |
| Q2 | 01.01. | 31.07. | 01.01.2027 bis 31.07.2027 |
| Q3 | 01.08. | 31.12. | 01.08.2027 bis 31.12.2027 |
| Q4 | 01.01. | 31.07. | 01.01.2028 bis 31.07.2028 |

Beim Schuljahreswechsel die Jahreszahlen fortschreiben. Sek I unverändert lassen. Für bestehende Bestände eine bewusste Übernahme mit Vorschau auf betroffene Leistungen vorsehen. Individuelle Kursgrenzen und historische Zuordnungen schützen. Die Übergänge Dezember/Januar und Juli/August bei Neuanlage, Jahreswechsel und Wiederöffnen prüfen.

## Notentabelle

- [x] Leistungen pro Kurs nach Erteilungsdatum, alphabetisch oder von Hand anordnen. Manuelles Verschieben per Ziehen und alternativ über Pfeiltasten oder Schaltflächen anbieten. Reihenfolge merken und im Backup erhalten.
- [x] Beim Anklicken des Leistungsnamens eine kurze Statistik öffnen. Durchschnitt, Median, grafische Notenverteilung mit Anzahl je Note und Zahl der gewerteten Ergebnisse anzeigen. Offene, fehlende, entschuldigte und nicht vorgesehene Leistungen getrennt ausweisen.
- [x] Neben Name und Datum die Gewichtung der einzelnen Leistung zeigen. Beispiel für einen Faktor ist „Klausur 1 · 17.11. · ×2“. Den Anteil der gesamten Kategorie bei Bedarf zusätzlich erklären.
- [x] Unberührte Felder als „Noch nicht bewertet“ kenntlich machen. Eine gültige 0 zählt weiterhin. Offene, fehlende und entschuldigte Bewertungen bleiben ohne rechnerischen Beitrag.

## Klausuren korrigieren und individuelles Feedback drucken

- [x] Bereits angelegte schriftliche Leistungen im Klausurnotenrechner nach Kurs bzw. Klasse auswählen. Den umgekehrten Weg über „Korrigieren“ an der Leistung anbieten.
- [x] Aufgaben und Teilaufgaben einmal mit erreichbaren Punkten erfassen. Gesamtpunktzahl und Notenschlüssel anzeigen.
- [x] Je Person die erreichten Teilpunkte eintragen und die fachliche Bewertung automatisch berechnen.
- [x] Farbdarstellung im interaktiven Entwurf am 09.12.2026 bestätigt.
- [x] Die bestätigte Farbdarstellung in Kursübersicht und Einzelkorrektur übernehmen. Jedes BE-Feld aktualisiert sich bei der Eingabe anhand des erreichten Anteils an den maximalen BE dieser Aufgabe. Die Grenzen folgen dem gewählten Notenschlüssel. Unter 5 NP gilt Rot, ab 5 Orange, ab 7 Gelb, ab 10 Hellgrün und ab 13 Grün. Eine Legende zeigt die aktuellen Prozentgrenzen. Beim Überfahren des Feldes erscheint der erreichte Prozentsatz. Leere Felder bleiben neutral, ausdrücklich vergebene 0 BE werden rot angezeigt.
- [x] Zwischen aufgabenweiser Korrektur für den ganzen Kurs und Einzelansicht je Person wechseln. Beide Ansichten verwenden dieselben Eingaben. Leere Teilaufgaben sind noch offen, ausdrücklich vergebene null Punkte sind bewertet.
- [x] Sprachliche Darstellungsleistung automatisch als eigenen Bereich mit separater Note und 10 % Anteil anlegen. Die fachliche Leistung zählt 90 % innerhalb dieser Arbeit.
- [x] Gesamtnote berechnen und der richtigen Person in der verknüpften Leistung zuordnen. Unvollständige Korrekturen als Entwurf behalten, bei Abschluss automatisch übertragen und vor dem Überschreiben bereits erfasster Noten warnen.
- [x] Optionalen individuellen Kommentar erfassen. Druckbares Gutachten mit Punkten je Aufgabe, Bewertung, Sprache, Gesamtnote und Feedback anbieten.

Als Orientierung dient das [Berliner Online-Klausurgutachten](https://berlin.klausurgutachten.de/). Der bisherige eigenständige Tabellenrechner bleibt als Schnellrechner erhalten.

### Bewertungsprofile für Klausuren

- [x] Berliner Vorgaben für Biologie, Chemie und Physik geprüft. Stand 09.12.2026.
- [x] Für diese Fächer in der Sek II ab Q1 das Berliner Profil vorauswählen. Spätestens ab Q3 gelten für Klausuren die Bewertungsmaßstäbe des Abiturs gemäß [§ 14 Abs. 6 VO-GO](https://schulgesetz-berlin.de/verordnung-ueber-die-gymnasiale-oberstufe-berlin/paragraph-14_lernerfolgskontrollen.php). Andere Fächer und Sek I gesondert behandeln.
- [x] Ganze BE vergeben. Alle fachlichen BE summieren und vor jeder Rundung die erreichte Mindestgrenze prüfen. Für 15 bis 0 NP gelten der Reihe nach 95, 90, 85, 80, 75, 70, 65, 60, 55, 50, 45, 40, 33, 27, 20 und 0 Prozent. Grundlage sind [Nr. 20 Abs. 5](https://www.berlin.de/sen/bildung/schule/rechtsvorschriften/av-pruefungen.pdf#page=16) und [Anlage 3b Nr. 2.4 der AV Prüfungen](https://www.berlin.de/sen/bildung/schule/rechtsvorschriften/av-pruefungen.pdf#page=148), geändert am 17.07.2026.
- [x] Sprachliche Normen, Ausdruck und äußere Form als Beurteilungshilfe anbieten. Die Lehrkraft legt eine gemeinsame Sprachnote in NP fest. Fachliche Fehler nicht doppelt werten.
- [x] Die optionale Sprachmatrix mit drei Kriterien und je sechs Rückmeldungen wurde am 09.12.2026 im Entwurf bestätigt.
- [x] Die bestätigte Matrix übernehmen. Auswahl und direkte Eingabe der Sprachnote bleiben unabhängig. Die ausgewählten Rückmeldungen lassen sich im Einzel- und Sammeldruck ein- oder ausblenden. Bei 0 % Sprachanteil entfällt die Ausgabe.
- [x] Fachnotenpunkte mit 90 % und Sprachnotenpunkte mit 10 % gewichten. Der [Fachbrief Naturwissenschaften Nr. 6, S. 11–15](https://bildungsserver.berlin-brandenburg.de/fileadmin/bbb/unterricht/fachbriefe_berlin/naturwissenschaften/Fachbrief_Naturwissenschaften_06.pdf#page=11) erläutert Rundung und Sonderfall. Die Summe ab 0,5 aufrunden. Bei 0 Fach-NP das Ergebnis auf höchstens 1 NP begrenzen. Grenzfälle für die Prüfung sind 4/8 → 4, 4/9 → 5 und 0/15 → 1 (Fach/Sprache → Ergebnis).
- [x] Eigene Einstellungen je Klausur für Schlüssel, Gewichte, BE-Schrittweite, Rundung und Deckelung anbieten. Abweichungen sichtbar kennzeichnen und auf die geltenden Vorgaben hinweisen. Rückkehr zum unveränderten Berliner Profil ermöglichen. Das verwendete Schema mit der Klausur sichern, damit spätere Änderungen an Vorlagen abgeschlossene Bewertungen erhalten.

## Geklärte Frage zu leeren Feldern

Im lokalen Entwicklungsstand `0008998` zählt ein leeres Feld bei keinem der drei Status zum Durchschnitt. „Gültig“ ist auch die Vorauswahl für unberührte Felder. Wer eine Note löscht und die leere Eingabe speichert, entfernt ihren Wert. Ein reiner Wechsel auf „fehlt“ oder „entschuldigt“ erhält eine zuvor zulässige Note und nimmt sie aus der Rechnung. Eine ausdrücklich eingetragene gültige 0 in der Sek II zählt mit.

**Frühere Besonderheit beim Wiederöffnen in Sek II.** Ist ein leerer Eintrag ausdrücklich mit „gültig“ gespeichert, konnte die frühere Datenbereinigung ihn beim Laden auf „fehlt“ setzen. Der Durchschnitt bleibt unverändert. Paket 5 erhält die Unterscheidung jetzt auch beim Laden. Bereits als „fehlt“ gespeicherte Fälle lassen sich rückwirkend nicht sicher unterscheiden und bleiben erhalten.
