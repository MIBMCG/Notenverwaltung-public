# Wünsche zur Notenverwaltung

Stand 9. Dezember 2026. Die Grundrichtung ist abgestimmt. Die Kästchen kennzeichnen die noch ausstehende Umsetzung. Reihenfolge der Arbeit: Semestergrenzen, Gewichtung, Statistik, Sortierung, offene Bewertungen, Klausurkorrektur.

## Zeiträume

- [x] Voreinstellungen für neue Bestände in 1.7.2, 1.7.3 und im Entwicklungsstand `0008998` geprüft. Alle drei verwenden für beide Stufen den 01.08. als Schuljahresbeginn und den 01.02. als Halbjahreswechsel. Individuell gespeicherte Einstellungen können abweichen.
- [ ] In Sek II die folgenden Standardzeiträume einschließlich der Grenztage einstellen.

| Semester | Beginn | Ende | Beispiel |
|---|---|---|---|
| Q1 | 01.08. | 31.12. | 01.08.2026 bis 31.12.2026 |
| Q2 | 01.01. | 31.07. | 01.01.2027 bis 31.07.2027 |
| Q3 | 01.08. | 31.12. | 01.08.2027 bis 31.12.2027 |
| Q4 | 01.01. | 31.07. | 01.01.2028 bis 31.07.2028 |

Beim Schuljahreswechsel die Jahreszahlen fortschreiben. Sek I unverändert lassen. Für bestehende Bestände eine bewusste Übernahme mit Vorschau auf betroffene Leistungen vorsehen. Individuelle Kursgrenzen und historische Zuordnungen schützen. Die Übergänge Dezember/Januar und Juli/August bei Neuanlage, Jahreswechsel und Wiederöffnen prüfen.

## Notentabelle

- [ ] Leistungen pro Kurs nach Erteilungsdatum, alphabetisch oder von Hand anordnen. Manuelles Verschieben per Ziehen und alternativ über Pfeiltasten oder Schaltflächen anbieten. Reihenfolge merken und im Backup erhalten.
- [ ] Beim Anklicken des Leistungsnamens eine kurze Statistik öffnen. Durchschnitt, Median, grafische Notenverteilung mit Anzahl je Note und Zahl der gewerteten Ergebnisse anzeigen. Offene, fehlende, entschuldigte und nicht vorgesehene Leistungen getrennt ausweisen.
- [ ] Neben Name und Datum die Gewichtung der einzelnen Leistung zeigen. Beispiel für einen Faktor ist „Klausur 1 · 17.11. · ×2“. Den Anteil der gesamten Kategorie bei Bedarf zusätzlich erklären.
- [ ] Unberührte Felder als „Noch nicht bewertet“ kenntlich machen. Eine gültige 0 zählt weiterhin. Offene, fehlende und entschuldigte Bewertungen bleiben ohne rechnerischen Beitrag.

## Klausuren korrigieren und individuelles Feedback drucken

- [ ] Bereits angelegte schriftliche Leistungen im Klausurnotenrechner nach Kurs bzw. Klasse auswählen. Vorschlag für den umgekehrten Weg ist eine Schaltfläche „Korrigieren“ an der Leistung.
- [ ] Aufgaben und Teilaufgaben einmal mit erreichbaren Punkten erfassen. Gesamtpunktzahl und Notenschlüssel anzeigen.
- [ ] Je Person die erreichten Teilpunkte eintragen und die fachliche Bewertung automatisch berechnen.
- [x] Farbdarstellung im interaktiven Entwurf am 09.12.2026 bestätigt.
- [ ] Die bestätigte Farbdarstellung in Kursübersicht und Einzelkorrektur übernehmen. Jedes BE-Feld aktualisiert sich bei der Eingabe anhand des erreichten Anteils an den maximalen BE dieser Aufgabe. Die Grenzen folgen dem gewählten Notenschlüssel. Unter 5 NP gilt Rot, ab 5 Orange, ab 7 Gelb, ab 10 Hellgrün und ab 13 Grün. Eine Legende zeigt die aktuellen Prozentgrenzen. Beim Überfahren des Feldes erscheint der erreichte Prozentsatz. Leere Felder bleiben neutral, ausdrücklich vergebene 0 BE werden rot angezeigt.
- [ ] Zwischen aufgabenweiser Korrektur für den ganzen Kurs und Einzelansicht je Person wechseln. Beide Ansichten verwenden dieselben Eingaben. Leere Teilaufgaben sind noch offen, ausdrücklich vergebene null Punkte sind bewertet.
- [ ] Sprachliche Darstellungsleistung automatisch als eigenen Bereich mit separater Note und 10 % Anteil anlegen. Die fachliche Leistung zählt 90 % innerhalb dieser Arbeit.
- [ ] Gesamtnote berechnen und der richtigen Person in der verknüpften Leistung zuordnen. Als Vorschlag unvollständige Korrekturen als Entwurf behalten, bei Abschluss automatisch übertragen und vor dem Überschreiben bereits erfasster Noten warnen.
- [ ] Optionalen individuellen Kommentar erfassen. Druckbares Gutachten mit Punkten je Aufgabe, Bewertung, Sprache, Gesamtnote und Feedback anbieten.

Als Orientierung dient das [Berliner Online-Klausurgutachten](https://berlin.klausurgutachten.de/). Die 10 % sind der gewünschte Standard für diese Funktion. Rechenweg, Rundung und mögliche Ausnahmen sind noch zu klären. Der bisherige eigenständige Tabellenrechner könnte als Schnellrechner erhalten bleiben.

## Geklärte Frage zu leeren Feldern

Im lokalen Entwicklungsstand `0008998` zählt ein leeres Feld bei keinem der drei Status zum Durchschnitt. „Gültig“ ist auch die Vorauswahl für unberührte Felder. Wer eine Note löscht und die leere Eingabe speichert, entfernt ihren Wert. Ein reiner Wechsel auf „fehlt“ oder „entschuldigt“ erhält eine zuvor zulässige Note und nimmt sie aus der Rechnung. Eine ausdrücklich eingetragene gültige 0 in der Sek II zählt mit.
