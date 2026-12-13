# Freigabecheckliste für Notenverwaltung 1.8.1

Diese Liste beschreibt die erforderlichen Nachweise für die Freigabe am 13.12.2026.
Prüfprotokolle, CI-Läufe und GitHub-Release ordnen Ergebnisse dem Commit zu.

- Produktversion 1.8.1, Datum 13.12.2026 und [Releasehinweise](../releases/1.8.1.md) abgleichen.
- Vollständige Testsuite, Syntax, Build-Identität, Befundregister und Dokumentlinks
  prüfen. Das Register umfasst 78 historische Befunde und 57 Quellprüfsummen.
  Keine Dateisystem-Schutzprüfung zur Umgehung lokaler Umgebungsfehler ändern.
- Auf dem endgültigen Quellstand alle vier GitHub-Prüfläufe unter Windows
  mit Node 22 und 24 sowie unter Ubuntu mit Node 20 und 22 abwarten.
- Releasepaket doppelt bauen und Bytegleichheit, genau zehn Root-Dateien,
  neun innere SHA-256-Hashes und die äußere ZIP-Prüfsumme prüfen.
- Lizenz, Drittanbieterhinweise, neutrale Assets und ausdrückliche öffentliche
  Dateiauswahl kontrollieren. Keine echten Daten, Geheimnisse oder Supportdateien.
- Die [Nachprüfung der 14 Befunde](../superpowers/reports/2026-12-13-review-korrekturen.md)
  mit den Änderungen abgleichen. Dazu gehören Gutachtendialog, V1-Reparatur
  in einer Kopie, Zeitraumkorrektur, Q4-Wertung, Import, Archive und Jahresberichte.
  Die 1.854 Tests und die Chrome-Proben gelten für `628f29b`. Die
  [Prüfgrenzen](../ABNAHME.md) für Tablet und Papierausdruck kenntlich machen.
- `codex/release-1.8.1` über einen Pull Request in `main` integrieren und
  den geprüften Branch mit dem Merge-Stand vergleichen. Den Korrekturzweig
  `codex/review-korrekturen-2026-12-13` erhalten. Tag `v1.8.1` erst auf den
  endgültigen geprüften Commit setzen. Bestehende Tags unverändert lassen.
- Aktives privates Vulnerability Reporting prüfen. ZIP, Prüfsumme und Hinweise als
  reguläres GitHub-Release veröffentlichen. Ältere Downloads unverändert lassen.
- Anonymen Download zurückprüfen, Tag-/Branch-SHAs und öffentlichen Quellstand
  kontrollieren. Lokalen öffentlichen Hauptbranch ohne Überschreiben fremder
  Änderungen auf den veröffentlichten Stand bringen.

Die [Anleitung zur Veröffentlichung](PUBLICATION.md) enthält Werkzeuge und Befehle.
