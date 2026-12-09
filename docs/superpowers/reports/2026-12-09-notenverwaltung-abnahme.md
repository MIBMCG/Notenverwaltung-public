# Prüfung der Semestergrenzen, Notentabelle und Klausurkorrektur

Stand 9. Dezember 2026 auf dem lokalen Entwicklungsbranch. [Freigegebenes Konzept](../specs/2026-12-09-notentabelle-klausurkorrektur-design.md) und [Bedienung](../../../DOKUMENTATION.md). Keine Veröffentlichung oder Änderung der Versionsnummer.

## Beobachtete Ergebnisse

- **Zeiträume.** Neue Sek-II-Bestände beginnen am 1. August und wechseln am 1. Januar. Im Browser wurden 26 betroffene Leistungen in der Vorschau geprüft, die Umstellung abgebrochen, anschließend gespeichert und nach erneutem Entsperren sowie beim Schuljahreswechsel kontrolliert. Individuelle Stichtage gelten weiter. Der zusätzliche Augusttest deckt eine Änderung des gemeinsamen Schuljahresbeginns bei unverändertem individuellem Februarwechsel ab.
- **Tabelle.** In Chrome mit 24 Personen und 14 Leistungen je Testkurs wurden beide Stufen, Spaltenfolge, Titelstatistik, Fokus, Null und Leeren geprüft. Die Ansichten bei 1280, 375 und 320 CSS-Pixeln umfassten Maus, Tastatur und emulierte Touch-Bedienung. Die Reihenfolge blieb nach dem verschlüsselten Neustart erhalten.
- **Bewertung.** Alle 256 Kombinationen von Fach- und Sprachpunkten im Berliner Profil sind automatisiert geprüft. Im Browser ergaben 8 von 10 BE und 10 Sprachpunkte insgesamt 12 NP. Eine spätere Änderung auf 9 BE wurde erst nach Bestätigung als 14 NP übernommen. 0 Fachpunkte und 15 Sprachpunkte ergaben 1 NP. In Sek I wurde eine gewichtete Arbeit mit ausdrücklich festgesetztem Endzeichen übernommen.
- **Übernahme.** Der Test mit 34 Personen prüfte die lange Vorschau, Namensgleichheit, Abbruch und erneute Bestätigung. Bei gleichen Anzeigenamen ergänzt die Bedienoberfläche vorhandene Klassendaten und eine Kennung. Im Gutachten bleiben interne Kennungen ausgeblendet.
- **Druck und Sperre.** Einzelgutachten, bestätigter Nachdruck und Sammelausgabe in Chrome geprüft. Die vier A4-Seiten eines Sammeldrucks mit langem Kommentar wurden gerendert und einzeln angesehen. Die nächste Person beginnt auf einer eigenen Seite. Nur freigegebene Sprachtexte erscheinen. Beim Sperren schloss sich das kontrollierte Ausgabefenster. Der direkt davor bearbeitete Kommentar war nach dem Entsperren vorhanden.
- **Sicherungen.** Automatisierte Tests für V1 und V2 prüfen verschlüsselten Export, Wiederherstellung, erneutes Öffnen und Rückholung aus dem Archiv mit geändertem Entwurf und früherem bestätigtem Stand. Zusammenführung prüft IDs, wiederholten Import und Konflikte bei Rückmeldungen, Zielnoten und Identitäten.

## Entscheidungen aus der Prüfung

Eine Änderung der globalen Vorgaben darf historische Zuordnungen beim Öffnen nicht still verschieben. Auch beim Zusammenführen werden tatsächlich wechselnde importierte Leistungen vorab genannt. Die Vorschau zeigt längere Listen scrollbar an.

Eine ungültige BE-Eingabe konnte beim Wechsel zur Matrix aus dem Blick geraten und die Navigation blockieren. Der Wechsel führt nun zum betroffenen Feld zurück. Änderungen des Sek-I-Rechenwerts und zusätzliche zulässige Endzeichen werden berücksichtigt. Bei leerem aktuellem Aufgabenbogen bleibt ein früher bestätigter Nachdruck erreichbar.

Die drei Arbeitspläne beschreiben die ursprünglich vorgesehene Zerlegung. Die Umsetzung teilt mehrere Speicher-, Import- und Oberflächenpfade. Der lokale Integrationsstand bündelt die Änderungen mit dem passenden HTML-Build und den Prüfsummen. Maßgeblich für die tatsächlich ausgeführten Prüfungen ist dieser Bericht.

## Grenzen

Nur synthetische Daten. Touch wurde emuliert. Der Druck wurde über die PDF-Ausgabe von Chrome geprüft. Physische Drucker, andere Browser und echte Schulbestände waren nicht Teil dieser Prüfung. Bereits früher als „fehlt“ gespeicherte Fälle bleiben unangetastet. Je Leistung gilt ein gemeinsamer Aufgabenbogen. Der Nachdruck umfasst den jeweils letzten bestätigten Stand.

## Abschließende Prüfungen

- Der vollständige Testlauf mit drei parallelen Testprozessen und dem regulären temporären Windows-Verzeichnis bestand alle 1.657 Tests. Kein Test wurde übersprungen.
- Alle 21 Paket- und Dokumentationstests bestanden.
- Die Projektprüfung und der Abgleich der Befunde bestanden. Die ausgelieferte lokale HTML-Datei stimmt bytegenau mit dem Build überein.
- Die lokalen Dokumentationslinks wurden geprüft. Externe Links waren nicht Teil dieses abschließenden Durchlaufs.
