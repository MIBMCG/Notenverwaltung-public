# Notenverwaltung · Nachprüfung der 14 Befunde vom 13. Dezember 2026

Ausgangspunkt ist der Gutachtendialog in `870386c` mit 1.742 bestandenen Tests. Alle Prüfungen verwenden synthetische Kurse, Personen und Zugangsdaten. Die Commitangaben bezeichnen die lokalen Änderungen. Die Ergebnisse beziehen sich auf den Entwicklungszweig. Eine Veröffentlichung ist getrennt zu entscheiden.

**Ergebnis** · Alle 14 Befunde sind in den geprüften Abläufen behoben. 1.854 Tests bestanden. Tablet und Papierausdruck stehen noch aus. Die Einzelheiten stehen am Ende des Berichts.

## A · Bestandsschutz

### R01 · Behoben · Datum und Wiederherstellung

- In der Ausgangsversion ergab der 11.03.0207 die unlesbare Zuordnung `206-H2`. Auch der 11.03.1000 führte zu einer dreistelligen Startjahreszahl. Der V1-Schreibpfad akzeptierte den fehlerhaften Bestand.
- `e8c84e4` prüft das Datum, das errechnete Halbjahr und die Lesbarkeit vor dem Schreiben. Die 12 neuen R01-Tests sowie die betroffenen Domänen-, Tabellen-, Speicher- und Starttests bestanden. Für die bisherigen Lesetests beschädigter Altbestände stellt die Testumgebung die verschlüsselten Eingaben direkt her.
- In Chrome 145 blieben beim Anlegen und Bearbeiten mit ungültigem automatischem oder manuellem Datum der Entwurf und die zuletzt gespeicherten Bytes erhalten. Eine gültige Anlage und die Änderung auf den 11.03.2027 überstanden den Neustart. Das galt für V1 und V2 im Entwicklungszweig und beim separat angewendeten Quellpatch auf `v1.8.0`. Dort bestanden 352 Prüfungen. Vier Tests des ersten Archivexports benötigten die vom Projekt für den Quelltext festgelegten LF-Zeilenenden.
- `85cc042` ergänzt eine Reparatur für nachweisbar falsch berechnete automatische Zuordnungen in einem aktiven V1-Kurs. Am bisher blockierten Start gibt es nach erfolgreicher Authentifizierung die verschlüsselte Originalkopie. Datumsänderungen legt die Lehrkraft fest. Der Browserbestand wird dabei nie ersetzt.
- Im separaten Chrome-Lauf blieben Salt und verschlüsselte Nutzdaten des Originals gleich. Die heruntergeladene Reparatur enthielt nach dem Entschlüsseln nur die bestätigten Änderungen an Datum und Halbjahr. Der normale Import in ein zweites Profil und der Neustart lieferten die frühere Note und `2026-H2`. Abbruch, falsches Passwort, eine andere Originaldatei und ein nachträglich veränderter Ausgangsbestand ergaben jeweils keine reparierte Ausgabe. Die automatisierten Tests decken unter anderem offene Journale, V2, Archive, weitere Defekte und bestätigte Gutachten ab.
- Die unabhängige Prüfung wies zusätzlich nach, dass eine als gültig markierte Sek-I-Note 19 neben einem beschädigten Halbjahr akzeptiert wurde. `845db97` stoppt die Reparatur auch hier. Die Note 2+, ein offener Eintrag und gültige 0 Punkte blieben zulässig. Alle fünf Browserfälle bestanden erneut.

## B · Gutachtendialog

### R02 · Behoben · Laufende Tabellenänderungen

`fed8eca` sperrt beide Einstiege bis zum Abschluss der Strukturänderung einschließlich des Tabellenaufbaus. Vorher konnte ein verspäteter Abschluss den neu geöffneten Dialog samt 2 BE verwerfen. Nachher ließen sich die 2 BE eintragen und erneut lesen. 16 Chrome-Fälle mit verzögerter oder abgewiesener Speicherung, Kurswechsel und normalem Öffnen bestanden auf vier Fensterbreiten.

### R03 · Behoben · Wiederholtes Escape

In Chrome konnte das dritte Escape den Dialog schließen, obwohl noch eine ungültige Eingabe vorlag. `3858878` fängt den nativen Schluss am äußeren Dialog ab. Bei fünfmaligem Escape blieben die Eingaben, der Fokus und dieselbe Dialoginstanz erhalten. Nach Korrektur von 12 auf 7 BE funktionierten Schließen, erneutes Öffnen und der Wechsel zu „Kurse“. Die 12 Fälle mit ungültigen Werten, offener Einrichtung oder Speicherfehler sowie acht Prüfungen zur Sitzungssperre bestanden.

### R11 · Behoben · Gelöschter Aufgabenfilter

Nach Entfernen der gefilterten Aufgabe waren zuvor keine Eingabefelder erreichbar. `ea7c253` verwirft den veralteten Filter. In Chrome erschien sofort „Alle Aufgaben“ mit Auswahlindex 0 und 18 Eingabefeldern für sechs Personen und drei verbleibende Aufgaben. Ein weiterhin gültiger Filter blieb aktiv. Die gewählte Person und Druckauswahl blieben in allen acht Browserfällen erhalten.

### R14 · Behoben · Eingeklapptes Folgesemester

Vorher klappte Q2 nach Verlassen des Gutachtens selbsttätig auf. Nach der Korrektur (`3e52a70`) blieb Q2 in geteilter und kombinierter Tabelle über beide Einstiege eingeklappt. Auf 320, 375, 820 und 1280 CSS-Pixeln blieben der Suchtext, der Tastaturfokus und die horizontale Position erhalten. Der ursprüngliche Ablauf bestätigte den eingeklappten Zustand vor und nach dem Dialog.

## C · Noten und Zeiträume

### R04 · Behoben · CSV-Änderung des schriftlichen Prüfungsfachs

Vorher änderte eine CSV-Zeile das Q4-Kennzeichen ohne Rückfrage. `482d375` zeigt Person, Kurs, Wechsel und Folge für die Wertung. Der Import prüft die freigegebene Änderung erneut. Im V2-Browserprofil blieben bei Abbruch 8,00 Punkte und nach Bestätigung 14,00 Punkte erhalten, jeweils auch nach Neustart. Die Meldung nannte eine Änderung. Die 2 schriftlichen Punkte blieben als Altwert erhalten. Der gesonderte schriftliche Durchschnitt wird unter R08 geprüft.

### R05 · Behoben · Reaktivierung eines Archivs

Bei verschobenem Stichtag blieb eine automatisch zugeordnete Januarklausur bisher in Q3. `fd10d09` ermittelt die wirksame Grenze und zeigt die betroffenen Zuordnungen vor Übernahme. Abbruch beließ den Kurs im Archiv. Nach Bestätigung, Sperre und Neustart lag die Klausur in Q4 und der Verlauf enthielt den früheren Archivstand. Notentabelle, Schülerbericht und Excel zeigten übereinstimmend Q3 mit 13 und Q4 mit 3 Punkten. Die Gegenproben mit eigener Februargrenze, manueller Zuordnung und undatierter Leistung behielten H1.

### R08 · Behoben · Persönliche Q4-Zulassung

Der schriftliche Altwert 2 erschien trotz fehlender Zulassung als Durchschnitt, bei deaktivierter Kategorie sogar als reguläre Note. `de820a0` vereinheitlicht die Prüfung vor der Berechnung einschließlich Unterkategorien. Die erneute CSV-Probe und alle drei Varianten mit aktiver, deaktivierter und umbenannter schriftlicher Rolle bestanden. Die Notentabelle und der Excel-Export ließen den schriftlichen Durchschnitt leer. Der Schülerbericht zeigte „nicht vorgesehen“ ohne Altwert und im gesonderten 13-Punkte-Beispiel den Rechenwert 13,00. Der Altwert blieb intern nachvollziehbar. Die 330 gezielten Tests umfassen auch 0 Punkte, Q3, Leistungskurs und Archive.

### R12 · Behoben · Zuordnung außerhalb des Arbeitszeitraums

Bisher verschwand eine auf März 2024 verschobene Arbeit aus der regulären Bearbeitung. `b30db32` nennt vorab das Ziel und ermöglicht über „Leistungen verwalten → Zeitraum korrigieren“ den Rückweg. Der Chrome-Lauf mit V2 bestätigte Abbruch ohne Speicherung, Verschiebung, Neustart und Rückkorrektur mit sechs erreichbaren Notenzellen. Die automatisierten Tests prüfen den Erhalt der Noten und Gutachten, die bewusste Zukunftsplanung und einen Kurs- oder Halbjahreswechsel während der Bearbeitung.

## D · Import und Berichte

### R06 · Behoben · Archivmarker und historische Korrekturen

Der Import eines numerischen Archivzeitpunkts konnte beide historischen Leistungen einschließlich bestätigter Korrektur löschen. `abea7f8` weist diese Eingabe schon vor der Übernahme ab. Der Vergleich vor und nach der Migration erkennt fehlende Leistungs-IDs, andere Kurszuordnungen und veränderte Korrekturen. Die vier unabhängigen Gegenproben und die Tests mit JSON, V1 und V2 bestanden. Bei korrektem Archivdatum blieben beide Leistungen und die bestätigte Korrektur erhalten. Bereits früher verlorene Daten erfordern eine erhaltene Sicherung.

### R13 · Behoben · Unbekanntes Notenschema

Das unbekannte Kursschema `sekII` passierte zuvor die Validierung. `6998cd0` bricht vor der Vorschau ab. Bei JSON und V1 nennt die Schemafehlermeldung den Kurs. Bei mehreren Defekten kann eine andere Prüfung zuerst greifen. V2 behält die allgemeine Meldung für ungültige Dateninhalte. Alte Archivstände ohne eigenes Schema nutzen die belegte Zuordnung. Alle drei unabhängigen Gegenproben bestanden. Der Kontrollkurs mit `uppersec` und den gleich gewichteten Werten 15 und 1 ergab 8 Punkte.

### R07 · Behoben · Kursidentität beim Gerätewechsel

`b1ea57d` erkennt über CSV weitergegebene Kurskennungen auch bei der Rückübernahme einer Sicherung. Vorher entstand ein zweiter Kurs. In beiden Richtungen blieben nach der Korrektur ein Kurs, die 13 Punkte und eine eindeutige erneute CSV-Zuordnung erhalten. Widersprüchliche Ziele blockierten den Import. Eine erste Gegenprobe verwendete unbeabsichtigt zweimal das Schuljahr 2025/26. Mit explizit verschiedenen Jahren 2025/26 und 2026/27 blieben die Kurse getrennt. Das gleiche, einmal aus den Einstellungen geerbte Schuljahr ergab korrekt nur einen Kurs. Alle sechs unabhängigen Fälle bestanden.

### R09 · Behoben · CSV-Anmeldungen bei fehlenden Namen

Die Position der Zeile ohne Namen entschied bei gleicher Kennung über die zweite Anmeldung. `41b684f` löst die Kennung anhand der ausgewählten Zeilen oder der lokalen Person auf. Die Warnung bezieht sich auf die tatsächliche Dateizeile. Bei Übernahme entstehen eine Person und zwei Anmeldungen, beim Überspringen bleibt die vollständige Anmeldung.

Bei der Nachprüfung waren die Stammklassen noch von der Reihenfolge abhängig. `eb5b74e` bewahrt für unvollständige Personenzeilen die Angaben der jeweiligen Kurse. Bei widersprüchlichen Klassen verschiedener Kurse bleibt eine nicht eindeutig bestimmbare persönliche Stammklasse leer. Für vollständig benannte Zeilen bleibt die durch H10 getestete Regel der ersten ausgefüllten Stammklasse bestehen. `4374392` stoppt bei widersprüchlichen ausdrücklichen Klassen derselben Anmeldung im Fall unvollständiger Namen. Eine leere Angabe bleibt ergänzbar. Die 117 Modul- und Dateitests sowie alle 24 ergänzenden Transferfälle zu R06, R13, R07 und R09 bestanden.

### R10 · Behoben · Jahresnote in H2 ohne neue Einzelbewertung

`1bfe8b8` ergänzt im laufenden zweiten Halbjahr den Ergebniszeitraum für geeignete Sek-I-Kurse. Zuvor war bei einer alleinigen H1-Note nur H1 auswählbar. Im Browser zeigten Schülerdetails, Einzel- und Sammeldruck die Jahresgesamtnote 3,00 für H2 und für alle Halbjahre. Die H1-Einzelzeile erschien ausschließlich in ihrem ursprünglichen Halbjahr. Der separate H1-Ausdruck blieb erhalten. Es wurde keine zusätzliche Bewertung gespeichert.

## Gesamtprüfung und Nachkorrekturen

Der erste gemeinsame Lauf nach den fünf dringenden Korrekturen bestand mit 1.794 Tests. Nach Umsetzung aller 15 Aufgaben erreichten 1.836 von 1.837 Tests das Soll. Die getrennte Prüfung des gesamten Zweigs fand zusätzliche Abläufe. Nach den folgenden Änderungen bestand der Lauf auf `a4ced4a` mit 1.852 von 1.852 Tests.

| Befund | Zusätzlicher Test und Ergebnis | Commit |
|---|---|---|
| R02 | Auch beim Wechsel in den Reiter „Klausuren & Gutachten“ konnte ein späterer Speichervorgang gerade eingetragene 2 BE verwerfen. Direkt und über „Kurse“ öffnet sich der Reiter nach Abschluss der Tabellenänderung. Die 2 BE blieben nach Neustart erhalten. | `889c649` |
| R08 | Der vorhandene Q3-Test M31 lieferte 9 statt 11 Punkten. Die gewichtete Berechnung berücksichtigt den ausdrücklich gewählten Zeitraum. Ohne Vorgabe gilt die Prüfung je Leistung. Der unveränderte Test liefert 11. | `d321c0a` |
| R01 | Beim Import wurde eine datierte Leistung ohne Halbjahr bei nicht darstellbarem Jahr einer Ersatzperiode zugewiesen. Der Import stoppt vor dieser Zuordnung. Undatierte Altleistungen bleiben zulässig. Die V1-Vorprüfung nimmt nur in ihrer temporären Prüfkopie das exakt erkannte fehlerhafte Paar aus Datum und Halbjahr aus. Die reparierte Ausgabe wird vollständig geprüft. | `55e1781`, `585b75b` |
| R09 | Fehlender Kursname, fehlendes Fach und unvollständiger Kurskontext konnten beim selben Datenbestand je nach Reihenfolge Anmeldungen verhindern. Eindeutige Angaben aus den berücksichtigten Zeilen derselben Kurskennung ergänzen die fehlenden Angaben. | `ede9c1d` |
| R04 | Zwei gleichnamige Personen im selben Kurs waren in der Vorschau nicht unterscheidbar. Mit lokalem und externem Schlüssel war die betroffene Person auch bei gleichem Geburtstag und gleicher Klasse erkennbar. Ein Hinweis erläutert den Einfluss der Kursgewichtung. | `36a313a` |
| R12 | Beim Wechsel zwischen zwei Leistungen in der Zeitraumkorrektur blieben die frühere Fehlermeldung und Feldmarkierung stehen. Beide verschwinden jetzt bei neuer Auswahl. | `a4ced4a` |

Bei der Nachprüfung von R09 ergab sich noch eine unterschiedliche Behandlung der Schreibweisen `Bio` und `BIO`. Der ergänzende Test mit einer leeren Fachangabe und beiden Schreibweisen prüft alle sechs Zeilenfolgen. `628f29b` behält die Schreibweise des Fachs und gleicht die Angaben ohne Beachtung der Groß- und Kleinschreibung ab. Ein echter Widerspruch wie `Bio` und `Physik` verhindert die Übernahme.

## Abnahme auf dem Stand `628f29b`

| Prüfung | Ergebnis |
|---|---|
| Windows, Node.js 22.23.5 | 1.854 von 1.854 Tests bestanden, 0 übersprungen. Die 21 separat erneut bestandenen Pakettests sind darin enthalten. |
| Build und Nachvollziehbarkeit | Syntaxprüfung bestanden. Die erzeugte HTML-Datei stimmt bytegenau mit dem Build aus den Quellen überein. Das Register prüft 78 historische Befunde gegen 57 Quellprüfsummen. |
| Dokumentation | 27 Standarddokumente mit 91 lokalen Links geprüft. Externe Links wurden nicht angefragt. Plan und Bericht mit drei lokalen Links wurden zusätzlich geprüft. |
| Transfer und Berechnung | 28 ergänzende Prüfungen zu Import, Archiv, Schema, Kursidentität, Reihenfolge, Fachangaben und Datumszuordnung bestanden. |
| Chrome 145, getrennte V1- und V2-Profile | Anlegen, Bearbeiten, Ablehnung und Neustart bestanden. Alle fünf V1-Reparaturfälle, die Zeitraumkorrektur mit Neustart und der Auswahlwechsel nach einer Fehleingabe bestanden. |
| Gutachtendialog | 68 von 68 Fällen unter V2 bei 320, 375, 820 und 1280 CSS-Pixeln, zusätzlich 17 von 17 unter V1 bei 375 Pixeln. Acht zusätzliche Fälle zum Wechsel in den Reiter bestanden. |
| Fachprüfung und Ausgabe | Sechs Chrome-Fälle zu Q4, CSV, Archiv und Jahresbericht bestanden. Zwei weitere Fälle mit gleichen Namen bestätigten die eindeutige Zuordnung. Notentabelle, Schülerbericht und heruntergeladene Excel-Datei wurden anhand synthetischer Werte verglichen. |
| Druck und Sperre | Aktueller Druck mit geändertem Kommentar, bestätigter Nachdruck mit dem gespeicherten Stand und Sammeldruck nur für ausgewählte Personen bestanden. Die Sperre schloss Dialoge und Druckfenster. |

SHA-256 von `Notenverwaltung.html` während des abschließenden Browserlaufs, vor und nach den Prüfungen identisch.

`31b4644ce887262ae459e56f8c3eb19c96d5d38ce150f50373a0cec297123c00`

## Grenzen und Entscheidung

Die 14 ursprünglichen Befunde sind für die beschriebenen Abläufe behoben. Die Einzelprüfungen und das unabhängige Gesamtreview mit Nachprüfung ergaben nach den Korrekturen keine offenen Punkte für diese Abläufe. Der Dialog ist für die weitere Erprobung im Entwicklungszweig geeignet.

- Die Browserprüfungen verwendeten synthetische Daten und simulierte Fensterbreiten. Ein echtes Tablet und ein Ausdruck auf Papier stehen noch aus. Geprüft wurde der Inhalt der Druckansichten.
- Die Reparatur setzt einen erhaltenen, authentifizierbaren und eindeutig zuordenbaren V1-Bestand voraus. Bereits verlorene Einträge oder frühere, formal gültige Fehlzuordnungen lassen sich dadurch nicht automatisch rekonstruieren.
- Alle Änderungen wurden lokal auf `codex/review-korrekturen-2026-12-13` festgehalten. Der Vergleich mit Version 1.8.0 war eine isolierte Prüfung des vorbeugenden Schutzes. Weder der veröffentlichte Stand noch `main` wurden verändert.
