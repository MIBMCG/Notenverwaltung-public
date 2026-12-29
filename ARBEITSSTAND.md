# Aktueller Arbeitsstand

## 1.8.4 · 29. Dezember 2026

In Version 1.8.4 stehen die [Teilnoten](docs/KURZANLEITUNG.md#at-und-st-prüfen-und-ändern) bei den zugehörigen Kategoriedurchschnitten. Durchschnitt und ganze Note folgen unabhängig voneinander der bisherigen Farbskala. **Durchschnitte anordnen** verschiebt Gruppen pro Kurs und wirkt auch im Excel-Export. **Standard** setzt die Anordnung zurück. Die Berechnung bleibt unverändert.

Alle 1.912 Tests bestanden. Chrome mit Testdaten bestätigte die Reihenfolge nach erneutem Öffnen, manuelle Werte, die Jahresansicht und die Farbskala bei 390, 1.280 und 1.366 Pixeln Breite sowie den Dunkelmodus aller drei Designs. Die Bedienung auf einem echten Tablet bleibt offen. Die [Releasehinweise](docs/releases/1.8.4.md) beschreiben die Bedienung und die erweiterte Danksagung. Nach der Integration auf `main` weiterarbeiten.

## 1.8.3 · 29. Dezember 2026

Die [Releasehinweise](docs/releases/1.8.3.md) erläutern die neue Berechnung und die [Bedienung der Teilnoten](docs/KURZANLEITUNG.md#at-und-st-prüfen-und-ändern). Für die Weiterarbeit nach der Integration gilt `main`. Die [Freigabecheckliste](docs/quality/release-checklist.md) beschreibt die Prüfungen.

**Vor einer Übernahme** eine verschlüsselte Sicherung der bisherigen Version getrennt aufbewahren. Alte Rechenwerte können sich auch im Archiv durch die Rundung ändern. Festsetzungen bleiben getrennt. Eigene Kategorien nach dem Umstieg prüfen. Der [Prüfplan](docs/superpowers/plans/2026-12-29-teilnoten.md) enthält die Ergebnisse und die nächste Praxisprobe. Für den Rückweg die frühere Anwendung mit der Sicherung von vor dem Wechsel in einem getrennten Browserprofil verwenden. Eine ältere Anwendung kennt die neuen Teilnoten nicht.

## 1.8.2 · 17. Dezember 2026

Die [Releasehinweise](docs/releases/1.8.2.md) erklären die Gewichtung jeder Leistung, den Wechsel der Stammklasse und den direkten Klassendruck. Bei einer veralteten 7n genügt die [Korrektur in den Stammdaten](docs/KURZANLEITUNG.md#eine-veraltete-stammklasse-korrigieren). Ein weiterer Schuljahreswechsel würde die laufenden Kurse archivieren.

Die [Abnahme der Änderungen](docs/superpowers/plans/2026-12-17-notenuebersichten.md#prüfung-am-17-dezember-2026) umfasst 1.874 Tests und die PDF-Ausgabe von 30 fiktiven Klassenmitgliedern. Die [Freigabecheckliste](docs/quality/release-checklist.md) beschreibt die Prüfungen für den integrierten Stand. Nach der Integration auf `main` weiterarbeiten.

## 1.8.1 · 13. Dezember 2026

Die [Version 1.8.1](https://github.com/MIBMCG/Notenverwaltung-public/releases/tag/v1.8.1) ist veröffentlicht. Der Tag `v1.8.1` und der bei der Freigabe geprüfte Stand von `main` zeigen auf `651dbd0`. Alle vier [Prüfungen auf main](https://github.com/MIBMCG/Notenverwaltung-public/actions/runs/49117117215) und alle vier [Prüfungen des Tags](https://github.com/MIBMCG/Notenverwaltung-public/actions/runs/49117646475) bestanden. Das öffentlich heruntergeladene ZIP und seine Prüfsummendatei stimmten bytegenau mit dem lokalen Paket überein.

Die [Patchnotes](docs/releases/1.8.1.md) beschreiben den Gutachtendialog und die 14 Korrekturen. Die [Nachprüfung](docs/superpowers/reports/2026-12-13-review-korrekturen.md) und die [Prüfgrenzen im Releasepaket](docs/ABNAHME.md) dokumentieren den Stand vor der folgenden Praxisrückmeldung. Für die Weiterarbeit gilt `main`. Der Korrekturzweig `codex/review-korrekturen-2026-12-13` bleibt erhalten.

### Praxisrückmeldung vom 13. Dezember 2026

- [x] Verschlüsseltes Backup des aktuellen Datenbestands erstellt.
- [x] Update mit dem eigenen Datenbestand erprobt.
- [x] Gutachten für eine vollständige Klausur erstellt.
- [x] Einzel- und Sammeldruck als erledigt gemeldet. Ein Gutachten wurde auf Papier ausgedruckt und sah gut aus.
- [x] Datenaustausch zwischen Desktop und Laptop erprobt.
- [ ] Bedienung auf einem echten Tablet testen.

## 1.8.0 · 10. Dezember 2026

[Änderungen](docs/releases/1.8.0.md), [Review und Gegenproben](docs/quality/2026-12-10-review.md) und [Prüfgrenzen](docs/ABNAHME.md) beschreiben diese frühere Fassung.

## Übergabe vom 9. Dezember 2026

Auf `codex/review-1.7.3-dezember` weiterarbeiten. Die [Laptop-Anleitung](docs/LAPTOP-START.md) enthält die aktuellen Schritte und Muster. Frühere Übergaben weiter unten dokumentieren den jeweiligen damaligen Stand.

Die lokale HTML-Datei enthält die neuen Semestergrenzen, die erweiterte Notentabelle und die verknüpfte Klausurkorrektur. Die [Anleitung](DOKUMENTATION.md) beschreibt den Umstieg für bestehende Kurse und die Bedienung. Die Versionsanzeige steht weiterhin auf 1.7.3. Es wurde kein neues Release veröffentlicht.

Die [Korrekturen zum Review der Version 1.7.3](docs/quality/2026-12-09-reviewkorrekturen.md) sind auf dem Entwicklungsbranch umgesetzt. Das veröffentlichte Release bleibt unverändert.

## 1.7.3 – 20.11.2026

Die Korrekturen des November-Reviews schützen gespeicherte Bewertungen, vereinheitlichen Einzel- und Sammelberichte und beheben Zuordnungsfehler bei CSV-, Archiv- und Backup-Importen. [Änderungen und Umstieg](docs/releases/1.7.3.md).

## Desktop-Übergabe nach A1 und A2 – 19.11.2026

Arbeitsrepository ist `MIBMCG/Notenverwaltung-public`, aktueller Branch
`codex/a2-halbjahreszuordnung`. A1 wurde mit `6923301` und A2 mit `3399b48`
abgeschlossen. Beide Commits liegen im aktuellen Branch.
Die [Desktop-Übergabe](docs/DESKTOP-START.md) enthält den Startprompt,
die Checkout-Anleitung, den Prüfstand und den nächsten Auftrag A3.

Die vollständige Suite auf dem korrigierten Quellstand bestand unter
Windows/Node 26.12.1 seriell mit 1.525 Tests. Beide Fehlerfolgen wurden in
Chrome 157 einschließlich Browserneustart und Entsperren geprüft.
Der [Umsetzungsplan](docs/superpowers/plans/2026-11-18-review-korrekturen.md)
enthält die Abnahmevermerke. Die folgenden Einträge dokumentieren die
früheren Releasearbeiten.

## Version 1.7.2: Zeiträume aus Backups wiederherstellen – 04.11.2026

Arbeitsordner: `Notenverwaltung-public`, Branch `codex/backup-period-settings`,
Basis `c1049461e66aff9f6dff74f79b3caef3053cfe35` (öffentliches Release 1.7.1).
Der Nutzer hat die Veröffentlichung als **1.7.2** ausdrücklich beauftragt.
Produktversion und Datum sind auf 1.7.2 / 04.11.2026 gesetzt. Integration,
CI-Ergebnisse und öffentliche Downloads werden am endgültigen Commit geprüft;
die folgenden lokalen Nachweise ersetzen diese Veröffentlichungskontrolle nicht.

Der versionierte Releasequellstand 1.7.2 bestand anschließend erneut
**1.513/1.513 Tests** (Windows/Node 22.23.4, 75,5 Sekunden), 0 Fehler und
0 übersprungene Fälle. Alle 21 Paket-/Dokumenttests, Syntax, bytegenaue
HTML-Buildidentität, Befundregister und Dokumentlinks bestanden.
Release-Review und Nachreview ohne offene Befunde; 257 öffentliche Dateien
explizit im Manifest, keine privaten Supportdateien. Eine noch auf 1.7.1
festgelegte negative Pakettesterwartung wurde an die Releaseversion gebunden.
Finales lokales Protokoll: `.superpowers/release-1.7.2-full-final.log`.

Die gesicherten Einstellungen waren bereits vollständig im Backup enthalten.
Der normale Ersetzen-Import überschrieb jedoch `halfYearSettings` und
`halfYearNames` mit den lokalen Werten. Er übernimmt jetzt die gesicherten
Grenzen und Bezeichnungen für Sek I und Sek II. Zusammenführen behält die
lokalen globalen Vorgaben. Fehlen ganze Einstellungsgruppen oder Stufeneinträge
in alten Dateien, werden lokale Vorgaben vor der Migration ergänzt. Einzelne
fehlende Felder normalisiert weiterhin die bestehende Migration.

Auch V2-Entschlüsselung liefert nach vollständiger Inhaltsprüfung die rohen
Importdaten zurück, damit fehlende Angaben bis zum Import erkennbar bleiben.
Authentifizierung, Sitzungsprüfung und Verschlüsselung sind unverändert.

Regressionen prüfen tatsächliches Speichern der Einstellungen, den Backupknopf
mit V1/V2, Dateiimport und erneutes Öffnen sowie alte Sicherungen mit fehlenden
Gruppen/Stufen über V1-Passwort, V2-Passwort und V2-Code. Automatische
Leistungszuordnung wird anhand der tatsächlich übernommenen Grenzen geprüft.
Zusätzliche Prüfungen decken das gebaute HTML und unveränderte Merge-Vorgaben ab.
Vor der Korrektur wurden die Importverluste beobachtbar reproduziert.

Abschließend am 04.11.2026 unter Windows/Node 22.23.4 geprüft:
**1.513/1.513 Tests bestanden**, 0 Fehler, 0 übersprungen (74,5 Sekunden).
79 gezielte Import-/Recovery-/Workflowtests bestanden zuvor ebenfalls.
Syntax, bytegenaue HTML-Buildidentität, Befundregister (78/44), lokale
Dokumentlinks und `git diff --check` bestanden. Der erste Gesamtlauf enthielt
vier Sandbox-Rechtefehler beim Anlegen temporärer Hardlinks/Junctions sowie
einen fehlenden Hinweis auf den standardmäßigen Ersetzen-Modus. Der Hinweis
ist ergänzt; der abschließende Lauf lief außerhalb der Sandbox mit
unveränderten Schutztests und festem temporärem Testordner.

Ein unabhängiges Review fand die verfrühte Normalisierung im V2-Import.
Der Befund ist korrigiert und durch vorher fehlgeschlagene Regressionen
abgesichert; enger Nachreview ohne weitere Befunde. Prüfungen verwenden
ausschließlich synthetische Daten und DOM-Harnesses, keine neue native
Browser-/Geräteabnahme. Lokale, nicht versionierte Protokolle liegen unter
`.superpowers/backup-periods-*.log`; der finale Lauf ist
`.superpowers/backup-periods-full-final.log`.

## Version 1.7.1: einstellbare Kursfarben – 02.11.2026

Aktiver Arbeitsordner: `Notenverwaltung-public`. Implementierungszweig:
`codex/course-card-colors`, Basis `c636a4d17562d80340d0116e2910e37e57091c3e`.
Der öffentliche Hauptbranch wurde vor der Integration am 02.11.2026 lesend
auf diese Basis abgeglichen. Der Nutzer hat anschließend Push, Integration
und Veröffentlichung als **1.7.1** ausdrücklich beauftragt. Produktversion und
Datum sind auf 1.7.1 / 02.11.2026 gesetzt. Der endgültige GitHub-Stand ist über
[Release und Download](https://github.com/MIBMCG/Notenverwaltung-public/releases/tag/v1.7.1)
und die [commitbezogenen CI-Läufe](https://github.com/MIBMCG/Notenverwaltung-public/actions)
nachvollziehbar; frühere Prüfungen ersetzen diese Nachweise nicht.

### Umsetzung

- Automatische Fachfarben in Übersicht und Kursverwaltung, auch für bestehende
  Kurse ohne gespeicherte Farbe. Fachaliasse und unbekannte Fächer werden
  deterministisch zugeordnet; Kurssymbole beeinflussen die Farbe nicht.
- Farbtonregler mit Vorschau beim Anlegen und unter Kurs bearbeiten →
  Allgemeines. Speichern beim Loslassen bzw. Tastaturschritt; Zurücksetzen mit
  „Fachfarbe verwenden“. Sättigung und Helligkeit sichern lesbare Farbflächen.
- Optionales `cardHue` als ganze Zahl 0–359; fehlender Wert bedeutet Automatik.
  Ungültige Importwerte fallen auf Automatik zurück. Verschlüsselte
  Speicherung/Backups, Archivieren und Folgekurse erhalten die Auswahl.
  Zusammenführen bewahrt die lokale Auswahl bei bestehenden Kursen.
- Farbänderungen aktualisieren nur die Kachel, erhalten den Editor und seinen
  Fokus. Fehlgeschlagene Speicherungen stellen die bestätigte Auswahl wieder
  her. Ein abgelöster Regler aus einer früheren Ansicht/Sitzung darf nicht
  schreiben.

### Prüfung und Grenzen

Die fachbezogenen, Picker- und Integrationstests wurden vor der Umsetzung
beobachtbar rot ausgeführt und anschließend bestanden. Ein unabhängiges
Review fand einen alten Sitzungs-Callback, Fokusverlust und eine veraltete
Vorschau nach abgelehntem Fachwechsel. Alle drei Befunde sind korrigiert,
mit Regressionen abgedeckt und im Nachreview ohne Restbefund geschlossen.

Der Kontrasttest prüft alle 360 Farbtöne für Haupt- und Nebenbeschriftungen
gegen Kartenflächen einschließlich Aurora-Überlagerungen in hell, dunkel und
Systemdarstellung auf mindestens 4,5:1. Er ersetzt keine Browser-Sichtprüfung.
Die Browserwerkzeuge konnten die lokale Vorschau nicht öffnen (HTTP-Timeout;
lokale `file:`-Adressen sind durch die Werkzeugrichtlinie gesperrt). Daher
bleiben native Sicht-, Touch- und persönliche Designabnahme offen.

Der erste Gesamtprüflauf fand zwei anzupassende isolierte Testkontexte und
die neue erlaubte Modulabhängigkeit. Diese Testanpassungen sind erledigt.
Die bestehenden Snapshot-Schutztests lehnten außerdem den temporären
Sandbox-Pfad mit geschweiften Klammern ab. Die Schutzprüfungen bleiben
unverändert; der abschließende Lauf verwendet einen normalen temporären
Ordner außerhalb von OneDrive.

Die neu erzeugte `Notenverwaltung.html` stimmt bytegenau mit den Quellen
überein. Syntaxprüfung und Befundregister (78 Befunde, 44 Quellhashes)
bestanden. Historische Befundstatus und frühere Abnahmegrenzen sind unverändert.

Abschließende Gesamtsuite des versionierten Releasequellstands 1.7.1 am
02.11.2026 unter Windows/Node 22.23.4: **1.505/1.505 bestanden**, 0 Fehler,
0 übersprungen (84,3 Sekunden). Alle 21 Pakettests bestanden; tatsächliches
Zehn-Dateien-Paket zweimal bytegleich erzeugt und gegen Quellen sowie innere
und äußere Prüfsummen geprüft. Eine noch auf 1.7.0 festgelegte Testerwartung
wurde für die neue Versionsnummer angepasst. Lokales Prüfprotokoll
(nicht versioniert): `.superpowers/release-1.7.1-tests-final.log`.

### Fortsetzung

Produkt lokal über `Notenverwaltung.html` öffnen; Quellen ausschließlich unter
`src/` ändern und mit `npm.cmd run build` neu erzeugen. Die Veröffentlichung
1.7.1 ist ausdrücklich freigegeben; die persönliche Sichtprüfung bleibt als
separate Praxisgrenze offen. Nach Integration vom öffentlichen `main` bzw.
Release-Tag fortsetzen. Die ältere private Ablage ist kein Spiegel dieses
öffentlichen Projekts.
