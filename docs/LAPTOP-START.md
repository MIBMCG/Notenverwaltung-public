# Weiterarbeit ab Version 1.8.0

Zuerst lokale Änderungen prüfen, dann den aktuellen Stand von main abrufen. [Arbeitsstand](../ARBEITSSTAND.md) und [Release-Hinweise](releases/1.8.0.md) haben Vorrang. Die folgende frühere Anleitung dokumentiert den Entwicklungsbranch vor der Freigabe.

# Auf dem Laptop weiterarbeiten · 10. Dezember 2026

Der Arbeitsbranch heißt **`codex/review-1.7.3-dezember`**. Der letzte Programmcommit ist `7d328b8`. Die Übergabe ergänzt Dokumentation und Beispiele. Die Oberfläche zeigt weiterhin 1.7.3 an. Maßgeblich sind Branch und Commit.

## Einstieg für Codex

> Arbeite in MIBMCG/Notenverwaltung-public auf codex/review-1.7.3-dezember weiter. Prüfe zuerst Git-Status, Branch und den Stand auf GitHub. Bewahre lokale Änderungen. Lies docs/LAPTOP-START.md und den verlinkten Prüfbericht. Die sechs Pakete und die Verbesserungen an Tabelle und Gutachten sind umgesetzt. Die November-Aufträge sind historisch. Prüfe die Arbeitskopie und fasse den Stand kurz zusammen. Für neue Aufgaben ist der aktuelle Nutzerauftrag maßgeblich.

## Arbeitskopie holen

Am einfachsten ist ein neuer Ordner außerhalb von OneDrive. So bleibt eine ältere Laptop-Kopie erhalten.

```powershell
git clone --branch codex/review-1.7.3-dezember https://github.com/MIBMCG/Notenverwaltung-public.git Notenverwaltung-Dezember
cd Notenverwaltung-Dezember
```

Bei einer vorhandenen Kopie zuerst `git status -sb` prüfen. Bei eigenen Änderungen oder abweichender Historie die neue Kopie verwenden und Unterschiede getrennt vergleichen. Bei sauberem Stand im richtigen Repository genügen folgende Schritte. Bei einem Fehler anhalten.

```powershell
git fetch origin
git switch codex/review-1.7.3-dezember
git merge --ff-only origin/codex/review-1.7.3-dezember
```

## Stand prüfen

```powershell
git status -sb
git log -2 --oneline
git rev-list --left-right --count HEAD...origin/codex/review-1.7.3-dezember
```

Bei identischem Stand erscheint `0 0`. Zum Ausprobieren genügt die mitgelieferte [Notenverwaltung.html](../Notenverwaltung.html). Browserdaten sind geräteabhängig. Echte Bestände nur bei Bedarf separat über ein verschlüsseltes Backup übertragen und vorher den Laptop-Bestand sichern. Eine eigene externe Logo.png bei Bedarf separat bereitstellen.

Für die Entwicklung mit Node.js 22 oder 24 und npm im frischen Projektordner ausführen.

```powershell
npm.cmd ci
npm.cmd run verify:artifact
npm.cmd run check:findings
npm.cmd run check:doc-links
npm.cmd test -- --test-concurrency=4
```

Quellen unter `src/` bearbeiten und die HTML-Datei mit `npm.cmd run build` neu erzeugen. Bei überwachten Quelldateien auch die Prüfsummen im Befundregister prüfen.

## Was bereits funktioniert

- Q1 und Q3 laufen standardmäßig vom 1. August bis 31. Dezember, Q2 und Q4 vom 1. Januar bis 31. Juli. Bestehende Einstellungen bleiben geschützt.
- Die Tabelle zeigt Gewichtungen und öffnet die Statistik am Titel. In manueller Reihenfolge lässt sich die [ganze Kopfzelle verschieben](beispiele/2026-12-09/Notentabelle-Verschieben.png). Leere Felder zählen ohne Note nicht als null.
- „Korrigieren“ erscheint bei schriftlichen Leistungen. Die [Korrekturansicht](beispiele/2026-12-09/Klausurkorrektur-Bedienung.png) hebt die nächste Aktion hervor. „Übernehmen und weiter“ wechselt direkt zur nächsten Person. Beim Überschreiben und bei der Sammelübernahme bleibt die Vorschau erhalten.
- Der Gutachtendruck verwendet das aktuelle Schulprofil. Die beiden A4-Muster zeigen dieselbe fiktive Bewertung [mit Logo](beispiele/2026-12-09/Klausurgutachten-Muster.pdf) und [ohne Logo](beispiele/2026-12-09/Klausurgutachten-Muster-ohne-Logo.pdf).

Die [Anleitung](../DOKUMENTATION.md), die [22 Reviewkorrekturen](quality/2026-12-09-reviewkorrekturen.md), die [Aufgabenliste](TODO.md) und der [Prüfbericht](superpowers/reports/2026-12-09-notenverwaltung-abnahme.md) enthalten die Einzelheiten. Auf dem Desktop bestanden alle 1.675 Tests.

## Sinnvolle nächste Probe

Mit erfundenen Daten auf dem Laptop zwei Arbeiten korrigieren, eine vorhandene Note ersetzen und die Druckvorschau mit den Mustern vergleichen. Falls verfügbar, Touch und Papierausgabe ausprobieren. Bisher wurden Touch emuliert und A4-PDFs geprüft. Bei einem extrem schnellen simulierten Ziehen wurde vereinzelt der nächste Tipp verschluckt. Ein neues Release ist noch offen.

Bei Berichten bleibt die fachliche Entscheidung bestehen, dass ausgeblendete Einzelzeilen den tatsächlichen gewichteten Leistungsstand unverändert lassen. Gleich gewichtete 15 und 1 ergeben auch dann 8,00, wenn nur die 15 sichtbar ist.
