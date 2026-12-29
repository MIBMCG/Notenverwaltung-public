# Freigabecheckliste für Notenverwaltung 1.8.3

Diese Liste beschreibt die erforderlichen Nachweise für die Freigabe am 29.12.2026.
Prüfprotokolle, CI-Läufe und GitHub-Release ordnen Ergebnisse dem Commit zu.

- Produktversion 1.8.3, Datum 29.12.2026 und [Releasehinweise](../releases/1.8.3.md) abgleichen.
- Vollständige Testsuite, Syntax, Build-Identität, Befundregister und Dokumentlinks
  prüfen. Das Register umfasst 78 historische Befunde und 58 Quellprüfsummen.
  Keine Dateisystem-Schutzprüfung zur Umgehung lokaler Umgebungsfehler ändern.
- Auf dem endgültigen Quellstand alle vier GitHub-Prüfläufe unter Windows
  mit Node 22 und 24 sowie unter Ubuntu mit Node 20 und 22 abwarten.
- Releasepaket doppelt bauen und Bytegleichheit, genau zehn Root-Dateien,
  neun innere SHA-256-Hashes und die äußere ZIP-Prüfsumme prüfen.
- Lizenz, Drittanbieterhinweise, neutrale Assets und ausdrückliche öffentliche
  Dateiauswahl kontrollieren. Keine echten Daten, Geheimnisse oder Supportdateien.
- [Teilnotenprüfung](../superpowers/plans/2026-12-29-teilnoten.md#prüfung-am-29-dezember-2026)
  für Rundung, Zurücksetzen, Jahresnote, Q4, Löschschutz und Druck abgleichen.
  Die [Prüfgrenzen](../ABNAHME.md) für Tablet und Papierausdruck kenntlich machen.
- `codex/release-1.8.3` über einen Pull Request in `main` integrieren und
  den geprüften Branch mit dem Merge-Stand vergleichen. Den Entwicklungszweig
  lokal erhalten. Tag `v1.8.3` erst auf den
  endgültigen geprüften Commit setzen. Bestehende Tags unverändert lassen.
- Aktives privates Vulnerability Reporting prüfen. ZIP, Prüfsumme und Hinweise als
  reguläres GitHub-Release veröffentlichen. Ältere Downloads unverändert lassen.
- Anonymen Download zurückprüfen, Tag-/Branch-SHAs und öffentlichen Quellstand
  kontrollieren. Lokalen öffentlichen Hauptbranch ohne Überschreiben fremder
  Änderungen auf den veröffentlichten Stand bringen.

Die [Anleitung zur Veröffentlichung](PUBLICATION.md) enthält Werkzeuge und Befehle.
