# Korrekturen zum Review der Version 1.7.3

Entwicklungsstand vom 9. Dezember 2026 auf Basis von `9975c2b`. Die Nummern entsprechen dem lokalen Review vom 20. November. Das öffentliche Release 1.7.3 enthält diese Änderungen noch nicht.

| Nr. | Geändertes Verhalten | Gegenprobe |
| --- | --- | --- |
| 1 | Escape stellt Note und Status auch in der separaten Halbjahrestabelle wieder her. | Q1 in Chrome mit Escape, Tab, Ansichtswechsel und erneutem Entsperren. Zusätzlich automatisierte Tests mit ausstehender Speicherung und für Sek I. |
| 2 | Bei „fehlt“ und „entschuldigt“ bleibt ein zulässiger Rohwert gespeichert. Er zählt erst wieder mit gültigem Status. | Statuswechsel und Wiederöffnen mit V1 und V2. |
| 3 | Schülerberichte zeigen inaktive Einzelnoten als Strich. | Einzel- und Sammeldruck für ein Halbjahr und alle Halbjahre. |
| 4 | Eine ausgetragene Person verschwindet aus der aktiven Erfassung. Die frühere Einschreibung und das schriftliche Q4-Prüfungsfach bleiben für historische Berichte erhalten. | Aus 15 und 3 bleibt auch im wiederhergestellten Archiv ein Rechenwert von 9. |
| 5 | Gleicher Vorlagenname und unterschiedliche Gewichte ergeben beim Zusammenführen getrennte Vorlagen. | Die Kurswerte 1,80 und 4,20 bleiben bei wiederholtem Import erhalten. |
| 6 | Die Sperre schließt von der App geöffnete Berichtsfenster. | Manueller und zeitgesteuerter Sperrvorgang in Chrome mit gleichzeitig geöffnetem Einzel- und Sammelbericht. |
| 7–9 | CSV-Kursklassen ohne Kennung bleiben getrennt. Beim Zusammenführen werden eindeutige externe Personenkennungen wiederverwendet und Konflikte gemeldet. Die beiden unterstützten Schreibweisen eines Geburtsdatums gelten beim Abgleich als identisch. | Umgekehrte Zeilenfolge, wiederholter Import und abweichender Geburtstag. |
| 10–12 | Das Löschen eines Vorgängerkurses bereinigt den Verweis im Nachfolger. Beim Schuljahreswechsel bleibt der Jahresversatz der Stichtage je Stufe erhalten. Ein Schemawechsel aktualisiert automatische Halbjahreszuordnungen sofort. | Sofortiges Backup mit Wiederherstellung in V1 und V2, getrennte Stichtage und Vergleich vor und nach dem Laden. |
| 13–14 | Excel erhält das eingegebene Sek-I-Notenzeichen. Durchschnitte verwenden den Rechenwert. Die Einzelstatistik zählt Q4-Klausuren nur für berechtigte Personen. | Erzeugte XLSX eingelesen, vom Zeichen abweichender Rechenwert und gültige 0 Punkte geprüft. |
| 15 | Beim Abbrechen des Neuladens bleibt der Entwurf bedienbar. Beim tatsächlichen Verlassen sperrt die Sitzung. | Beide Entscheidungen im nativen Chrome-Dialog. |
| 16–17 | Scheitert die Startaktualisierung am Speicherplatz, bietet die App das verschlüsselte Original und bei erfolgreicher Aufbereitung ein importierbares Backup an. Ein bewusst geleerter Bestand bleibt leer. | Simulierter voller Speicher mit echtem Backup-Import. Kaltstart nach Zurücksetzen für V1 und V2. |
| 18–19 | Der Rechner akzeptiert ganze Maximalpunktzahlen von 1 bis 10.000. Unterkategorien akzeptieren ganze Gewichte von 0 bis 100 Prozent. | Anzeige und CSV mit `1e2` und ungültigen Bruchwerten. Kein Speichervorgang bei ungültigem Gewicht. |
| 20 | Manuelles Sperren weist auf den Verlust geänderter Formulare hin. Die Meldung enthält keine eingegebenen Personendaten. | Unter anderem Personenanlage, Zeitraumnamen und Schulprofil. |
| 21 | Der Unterkategorien-Dialog hat einen zugänglichen Namen und passt sich der Fensterbreite an. | Chrome mit 320 und 375 CSS-Pixeln. Alle Eingaben und Schaltflächen lagen im sichtbaren Bereich. |
| 22 | Der öffentliche Quellsnapshot enthält die verlinkten Entwicklungsunterlagen. | Der Linkprüfer läuft im Test gegen eine vom Snapshot-Werkzeug erzeugte Kopie. |

## Hinweise für bestehende Daten

Die Korrekturen verhindern weitere Verluste. Einen bereits entfernten Notenrohwert oder eine bereits gelöschte Q4-Prüfungsfachentscheidung können sie nicht rekonstruieren. Dafür ist eine frühere Sicherung oder eine andere verlässliche Aufzeichnung erforderlich.

Die Prüfungen verwenden synthetische Daten. Bereits gespeicherte PDFs und Druckaufträge des Betriebssystems bleiben von der App-Sperre unberührt. Reale Speicherquoten, schulisch verwaltete Browser, physische Mobilgeräte und Screenreader wurden nicht getestet.

## Ergebnis der Abschlussprüfung

Unter Windows bestanden alle 1.612 automatisierten Tests ohne Fehler, Abbruch oder übersprungene Tests. Der Neubau der HTML-Datei stimmte bytegenau mit der lokalen Anwendung überein. Syntaxprüfung, historisches Befundregister mit 44 Quellhashes und Prüfung der 73 lokalen Links in den 25 Einstiegsdokumenten bestanden. Der Snapshot-Test prüfte die Links zusätzlich in der erzeugten öffentlichen Quellkopie.
