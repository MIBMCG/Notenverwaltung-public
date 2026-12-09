# Semester, Notentabelle und Klausurkorrektur

Am 9. Dezember 2026 einschließlich der ergänzenden Vorschläge freigegeben. Grundlage sind der lokale Entwicklungsstand ab `0008998`, die [To-do-Liste mit Quellen](../../TODO.md) und die erprobte Vorschau. Die Sprachmatrix und die Farben sind bestätigt. Die als Vorschläge gekennzeichneten Entscheidungen gehören zum freigegebenen Umfang. Die Vorschau enthält nur Beispieldaten.

## Ziel und gewählter Ansatz

Lehrkräfte erfassen eine Bewertung einmal, können sie begründen und für den Kurs sowie das individuelle Gutachten nutzen. Die Anwendung bleibt eine offline nutzbare HTML-Datei. Es gibt keinen externen Bewertungsdienst. Der bisherige Schnellrechner und die direkte Noteneingabe bleiben verfügbar.

Ein separater Rechner würde doppelte Eingaben erfordern. Eine ausschließlich personenbezogene Korrektur erschwert den Vergleich derselben Aufgabe im Kurs. Gewählt ist daher eine mit der Leistung verknüpfte Korrektur mit zwei Ansichten desselben Datenbestands. Eine ausdrückliche Übernahme trennt laufende Korrekturen von den bereits wirksamen Kursnoten. So kann die Lehrkraft auch einzelne vollständige Arbeiten vor dem restlichen Kurs abschließen.

**Vorgeschlagener Umfang der ersten Fassung.** Alle Personen einer Leistung bearbeiten denselben Aufgabensatz mit denselben Maxima. Nachschreibarbeiten mit demselben Bogen sind möglich. Abweichende Fassungen und individuelle Wahlaufgaben bleiben zunächst offen. Ausgelassene Pflichtaufgaben erfordern eine bewusste Bewertung, gegebenenfalls mit 0 BE.

Die sechs Pakete sind einzeln prüfbar. Die Reihenfolge folgt der Abstimmung. Dateiaufteilung, interne Feldnamen und technische Umsetzung bleiben der Entwicklung überlassen.

## 1. Semestergrenzen

Neue Sek-II-Bestände beginnen am 1. August. Q1 und Q3 enden einschließlich 31. Dezember. Q2 und Q4 laufen vom 1. Januar bis einschließlich 31. Juli. Sek I behält ihre bisherigen Vorgaben. Dieselben Regeln müssen für Initialisierung, fehlende Vorgaben, Einstellungen und Schuljahreswechsel gelten. Q1/Q2 oder Q3/Q4 ergeben sich aus dem Kurskontext.

Vollständig gespeicherte Zeiträume bleiben erhalten, auch wenn sie früheren Standardwerten entsprechen. Für aktive Bestände bietet die Einstellung eine bewusste Übernahme an. Vorher betroffene Kurse, Leistungen sowie alte und neue Zuordnung anzeigen. Individuelle Kursgrenzen, manuelle Zuordnungen, undatierte Leistungen und Archive erhalten. Bei betroffenen festgesetzten Ergebnissen auf die erforderliche Kontrolle hinweisen. Abbruch und Speicherfehler lassen den bisherigen Zustand bestehen.

**Abnahme.** Beide Semesterpaare an allen vier Grenztagen prüfen, auch nach Jahreswechsel, Wiederöffnen und Backup-Import. Ein bestehender Januarwert wandert nur nach bestätigter Übernahme.

## 2–5. Notentabelle

2. Neben Titel und Datum steht der Leistungsfaktor, etwa „Klausur 1 · 17.11. · ×2“. Kategorieanteil und Faktor bleiben unterscheidbar. Beide Tabellenvarianten verwenden dieselbe Kopfzeile.
3. Der Titel öffnet per Klick, Touch oder Tastatur die Statistik derselben Leistung. Die Bearbeitung bleibt separat erreichbar. Mittelwert, Median, Anzahl und beschriftete Verteilung folgen der bestehenden Einzelstatistik. Gültige Null zählt. Offene, fehlende, entschuldigte und nicht vorgesehene Einträge getrennt ausweisen. Die persönliche Q4-Zulassung hat Vorrang. Ohne gültige Leistung erscheint ein Strich beim Mittelwert und Median. Verdeckte Einzelzeilen in Berichten bleiben nach den bestehenden Regeln rechenwirksam.
4. Sortierung je Kurs nach Erteilungsdatum, Titel oder eigener Reihenfolge. Datum und Titel in beiden Richtungen, fehlendes Datum zuletzt, Gleichstände stabil. Bisherige Reihenfolge als Ausgangspunkt übernehmen. Beim ersten manuellen Verschieben die sichtbare Reihenfolge übernehmen. Ziehen sowie Schaltflächen nach links und rechts unterstützen Touch und Tastatur. Automatische Sortierung erhält die zuletzt gespeicherte manuelle Reihenfolge. Neue Leistungen dort anhängen. Innerhalb bestehender Tabellenblöcke sortieren, ausgeblendete Leistungen behalten ihre relative Reihenfolge. Keine Noten, Halbjahre oder Zuordnungen ändern.
5. „Noch nicht bewertet“ bezeichnet fehlende Einträge und leere gültige Felder. Dieser Zustand kann aus den bestehenden Daten abgeleitet werden. Bei Eingabe einer zulässigen Note in ein offenes Feld wird diese gültig. Explizites „fehlt“ oder „entschuldigt“ bleibt bis zum bewussten Wechsel erhalten. Hinterlegte Noten bleiben dabei reversibel. Das Leeren einer Note entfernt deren Wert. Keinen neuen numerischen Ersatzwert einführen.

**Abnahme.** In beiden Ansichten Reihenfolge, Zellnavigation, Escape, Rückkehr aus der Statistik, Statuswechsel und erneutes Laden prüfen. Große Tabellen und 320/375 Pixel breite Ansichten müssen bedienbar bleiben.

## 6. Klausurkorrektur

### Einstieg und Arbeitsablauf

Kurs und schriftliche Leistung im Rechner auswählen oder „Korrigieren“ an der Leistung öffnen. Stabile IDs verbinden Kurs, Leistung, Person und Aufgabe. Gleiche Namen sind kein Identitätsmerkmal. Keine zweite Leistung erzeugen.

- **Einrichten.** Teilaufgaben benennen, ordnen und positive Maxima festlegen. Jede bewertete Zeile zählt einmal, etwa 1a und 1b ohne zusätzliche bewertete Summe für 1. Aufgaben mit Punkten nur nach ausdrücklicher Verlustwarnung entfernen. Unvereinbare Maxima oder Schrittweiten blockieren. Aufgaben beim Umbenennen oder Verschieben über ihre ID wiederfinden.
- **Kursübersicht.** Alle Aufgaben oder eine Spalte anzeigen. Enter wechselt zur nächsten Person, Umschalt+Enter zurück. Gesamt-BE, Sprachnote, Ergebnis, Bearbeitungsstand und übernommene Note getrennt anzeigen.
- **Einzelkorrektur.** Dieselben Werte je Person, Navigation vor und zurück, Rechenweg, Kommentar und Gutachten. Beim Wechsel Eingaben sichern oder auf Fehler hinweisen. Unvollständige Korrekturen verschlüsselt als Entwurf behalten.
- **Eingaben.** Leer bleibt offen, null ist bewertet. Negative, überhöhte und nicht zum Schritt passende Werte verhindern die Übernahme. Zwischensummen eindeutig als vorläufig ausweisen. Keine Gesamtnote bei fehlenden Pflichtwerten.
- **Farben.** Je Aufgabe den ungerundeten Anteil am Maximum mit dem gewählten Schlüssel vergleichen. Unter 5 NP rot, ab 5 orange, ab 7 gelb, ab 10 hellgrün und ab 13 grün. Leere Felder neutral, Fehler zusätzlich mit Text markieren. Prozentwert auch per Tastatur und Touch zugänglich machen. Legende bei Profilwechsel aktualisieren.

### Bewertung und Sprache

Für Biologie, Chemie und Physik der Sek II ab Q1 das geschützte Berliner Profil vorschlagen. Spätestens ab Q3 die Abiturmaßstäbe beachten. Andere Fächer erhalten eine ausdrücklich zu prüfende eigene Vorlage. Die [To-do-Liste](../../TODO.md) dokumentiert die Rechtsgrundlagen. Die Mindestanteile in Prozent für 15 bis 0 NP sind der Reihe nach 95, 90, 85, 80, 75, 70, 65, 60, 55, 50, 45, 40, 33, 27, 20 und 0. Eigene Schlüssel müssen alle Ergebnisse eindeutig abdecken, mit streng geordneten Grenzen und einer Untergrenze von 0 %. Das gespeicherte Schema gehört zur konkreten Klausur.

Fach-NP aus der Summe erreichter BE im Verhältnis zur Summe möglicher BE bestimmen. Die Mindestgrenzen vor jeder Anzeigerundung prüfen. Ganze BE im Berliner Profil. Die Lehrkraft vergibt eine ganzzahlige Sprachnote von 0 bis 15. Gesamtergebnis = 90 % Fach-NP + 10 % Sprach-NP. Erst die Summe auf ganze NP runden, ab 0,5 aufwärts. Bei 0 Fach-NP auf höchstens 1 Gesamtpunkt begrenzen. Im Gutachten auch die Begrenzung erklären.

Die optionale Matrix bietet je eine unabhängige Auswahl für sprachliche Normen, Ausdruck und Aufbau sowie äußere Form. Sechs Bereiche reichen von 13–15 über 10–12, 7–9, 4–6 und 1–3 bis 0 NP. Die bestätigten schülergerechten Texte aus dem Entwurf übernehmen. Abwahl, Teilbelegung und Abbrechen ermöglichen. Kein automatischer Mittelwert. Auswahl und manuelle Sprachnote beeinflussen sich gegenseitig nicht. Die Druckfreigabe der Texte gilt je Person, auch im Sammeldruck.

„Eigenes Schema“ erlaubt je Klausur andere Mindestgrenzen, Sprachanteile von 0 bis 99 Prozent, ganze oder halbe BE, Runden, Auf- oder Abrunden und die Deckelung. Bei 0 Prozent entfallen Sprache und Matrix in Rechnung und Ausgabe. Bereits eingegebene Sprachdaten bleiben erhalten. Abweichungen deutlich kennzeichnen. Zurücksetzen auf Berlin nur bei kompatiblen Eingaben. Die Anwendung weist auf fachliche Vorgaben hin. Eine technische Wahlmöglichkeit begründet keine schulrechtliche Ausnahme.

**Vorschlag für Sek I ab der ersten Fassung.** Die gleiche Punkteerfassung nutzen, den schulinternen Notenschlüssel einschließlich Tendenzen wählen und die Fachnote direkt als Notenzeichen übernehmen. Bei gewünschtem Sprachanteil zunächst beide Einzelnoten über die gültige Kurszuordnung in Rechenwerte übersetzen und gewichten. Vor Übernahme die passende Endnote durch die Lehrkraft bestätigen lassen, da eigene Zuordnungen nicht eindeutig umkehrbar sein müssen. Die Lehrkraft kann jedes im Kurs zulässige Notenzeichen festsetzen. Rechenwert und festgesetzte Note im Gutachten getrennt ausweisen. Ohne eindeutige Eingabewerte die Berechnung sperren. Die Farbgrenzen in Sek I an den Hauptnoten ausrichten, wobei 5 und 6 gemeinsam rot, 4 orange, 3 gelb, 2 hellgrün und 1 grün erscheinen. Tendenzen folgen der Hauptnote. Kein Berliner Sek-II-Profil automatisch auf Sek I anwenden. Die Sprachmatrix mit NP-Bereichen bleibt Sek II vorbehalten.

### Übernahme, Druck und Datensicherheit

- „Note übernehmen“ oder „Vollständige Noten übernehmen“ zeigt Ziel, bisherigen und neuen Wert. Erst nach Bestätigung in die vorhandene Notenzelle schreiben. Ein leeres gültiges Zielfeld darf bei vollständiger Korrektur erstmals befüllt werden. Unvollständig korrigierte, abgemeldete, nicht vorgesehene, fehlende oder entschuldigte Fälle überspringen und begründen. Bereits erfasste Noten und zwischenzeitlich geänderte Zellen vor dem Ersetzen ausdrücklich bestätigen. Auswahl unmittelbar vor dem Speichern erneut prüfen.
- Nach Änderungen an Punkten oder Schema die Korrektur als geändert kennzeichnen. Die bereits übernommene Note bleibt bis zur erneuten Bestätigung wirksam. Manuelle Änderungen in der Notentabelle ebenfalls als Abweichung anzeigen. Reine Feedbackänderungen erfordern keine erneute Notenübernahme. Keine doppelte Gewichtung der Sprache im Kurs.
- **Vorschlag zur Nachvollziehbarkeit.** Den zuletzt bestätigten Stand einschließlich Aufgaben, Werten, Bewertungsprofil und freigegebenem Feedback je Person verschlüsselt aufbewahren. Diesen Stand separat mit Übernahmedatum nachdrucken können. Bei erneuter Übernahme den gespeicherten Stand ersetzen. Eine lückenlose Versionshistorie gehört zunächst nicht zum Umfang. Bis zur ersten Übernahme steht der Einzeldruck als Entwurf bereit. Danach bleibt bei reinen Feedbackänderungen der reguläre Druck mit aktuellem Text möglich.
- A4-Einzelgutachten und Sammeldruck mit neuer Seite je Person. Aufgaben, Maxima, Ergebnisse, Profil, Gewichtung, Rechenweg, Endnote, freigegebene Sprachtexte und optionaler Kommentar erscheinen nachvollziehbar. Unvollständige oder abweichende Gutachten als Entwurf kennzeichnen und vom regulären Sammeldruck ausnehmen. Lange Texte dürfen umbrechen. Keine fremden Schülerdaten im Einzelblatt.
- Neue Daten in der bestehenden verschlüsselten Speicherung, beim Sperren, in vollständigen Backups, im Archiv und bei der Wiederherstellung berücksichtigen. Keine personenbezogenen Daten in Protokollen oder unverschlüsselten Nebenablagen. CSV und reguläre Excel-Ausgabe erhalten keine vertraulichen Korrekturtexte. Die Sperre schließt kontrollierte Druckfenster.
- Alte Bestände ohne Zusatzfelder bleiben lesbar. Neue Daten beim Import streng validieren. Beim Zusammenführen neu zugeordnete IDs beachten und widersprüchliche Korrekturen vor dem Speichern melden. Bei ungelösten Konflikten abbrechen. Keine stillen Überschreibungen. Historische Profile einschließlich verwendeter Rückmeldetexte erhalten. Beim Schuljahreswechsel keine personenbezogenen Korrekturen in den Nachfolger kopieren. Lösch- und Archivschutz auf die neuen Daten ausdehnen.
- Unvollständige Eingaben, Übernahme und Übernahmestand müssen konsistent gespeichert werden. Bei Speicherfehler keine Erfolgsmeldung, bestätigten Zustand erhalten und erneuten Versuch ermöglichen. Bei Abbruch einer Navigation Entwurf bewahren.

**Abnahme.** Berliner Berechnung mit allen 256 Kombinationen aus Fach- und Sprach-NP, Grenzprozente, halbe BE im eigenen Schema, Profilwechsel, fehlende Sprache und 0 % prüfen. Dieselbe Korrektur in beiden Ansichten, nach Sperren, V1/V2-Wiederherstellung und Zusammenführen vergleichen. Konflikte, Abbruch, Speicherfehler und Mehrfachübernahme prüfen. Druck mit und ohne Matrix sowie mit langem Kommentar kontrollieren. Zum Abschluss Gesamttests, HTML-Neubau und bytegenauen Vergleich, Register, Dokumentlinks und Browserabläufe prüfen. Veröffentlichung separat entscheiden.

## Bestätigte Rückmeldungen der Sprachmatrix

Die Texte sind frei nach dem [Berliner Fachbrief Naturwissenschaften Nr. 6, S. 15](https://bildungsserver.berlin-brandenburg.de/fileadmin/bbb/unterricht/fachbriefe_berlin/naturwissenschaften/Fachbrief_Naturwissenschaften_06.pdf#page=15) formuliert. Die Bereiche dienen der Orientierung. Fachliche Fehler zählen nur im Fachteil.

| NP | Sprachliche Normen | Ausdruck und Aufbau | Äußere Form |
|---|---|---|---|
| 13–15 | Du schreibst nahezu fehlerfrei. Deine Sätze lassen sich flüssig lesen. | Du formulierst präzise, verknüpfst deine Gedanken schlüssig und beantwortest die Aufgabe gezielt. | Deine übersichtliche Gestaltung macht alle Schritte besonders leicht nachvollziehbar. |
| 10–12 | Dir unterlaufen nur wenige Fehler. Deine Aussagen bleiben durchweg verständlich. | Deine Antwort ist klar gegliedert und auf die Aufgabe ausgerichtet. Nur einzelne Formulierungen sind ungenau. | Deine Arbeit ist gut lesbar und übersichtlich. Kleine Unsauberkeiten stören beim Lesen kaum. |
| 7–9 | Einige Fehler fallen auf. Man kann deinen Gedankengang dennoch gut verfolgen. | Deine Aussagen sind meist klar. Der Zusammenhang einzelner Gedanken bleibt stellenweise offen. | Einzelne Stellen sind unübersichtlich. Insgesamt lässt sich deine Arbeit gut lesen. |
| 4–6 | Wiederkehrende Fehler erschweren das Lesen an einzelnen Stellen. | Die Grundidee ist erkennbar. Gliederung und Bezug zur Aufgabe sind nur teilweise deutlich. | Die Gestaltung erschwert die Orientierung an mehreren Stellen. Deine Arbeit bleibt insgesamt lesbar. |
| 1–3 | Auch bei grundlegenden Regeln treten häufig Fehler auf. Mehrere Aussagen sind schwer verständlich. | Unklare Formulierungen und fehlende Verknüpfungen erschweren es, deine Antwort auf die Aufgabe nachzuvollziehen. | Die Anordnung und Lesbarkeit erschweren es häufig, deiner Lösung zu folgen. |
| 0 | So viele grundlegende Fehler treten auf, dass weite Teile deiner Antwort unverständlich bleiben. | Deine Aussagen sind kaum verständlich. Aufbau und Bezug zur Aufgabe sind nicht erkennbar. | Weite Teile der Arbeit sind wegen ihrer Gestaltung kaum lesbar. |
