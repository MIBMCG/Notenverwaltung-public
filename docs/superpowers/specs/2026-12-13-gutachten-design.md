# Gutachten aus der Notentabelle

Freigegebener Entwurf vom 13.12.2026 auf Grundlage der Notenverwaltung 1.8.0.

## Ziel und gewählter Ansatz

Lehrkräfte sollen eine schriftliche Leistung aus der Notentabelle korrigieren, Noten übernehmen und Gutachten drucken können. In Version 1.8.0 führt „Korrigieren“ aus der Tabelle in den Rechnerbereich. Künftig öffnet „Gutachten“ in der Spaltenüberschrift einen großen, responsiven Dialog über der Tabelle. Er nutzt die bestehende Klausurkorrektur mit vollem Funktionsumfang für genau diese Leistung.

Ein eigenes Browserfenster wäre frei verschiebbar. Es erschwert die gemeinsame Sitzung und das zuverlässige Sperren der Anwendung. Der Einstieg wäre zudem von der Popup-Freigabe abhängig. Der gewählte eingebettete Dialog hält den Tabellenkontext sichtbar. Der Reiter „Klausuren & Gutachten“ bietet weiterhin freie Kurs- und Leistungswahl, Zugriff auf bestehende Bögen und Archive sowie den Schnellrechner.

Der Umfang beschränkt sich auf Einstieg und Bedienung. Bewertungsprofile, Sprachmatrix, Notenberechnung, Speicherung, Übernahmeregeln und Druckinhalte folgen der bestehenden Klausurkorrektur. Neue Bewertungsverfahren, zusätzliche Gutachtenfassungen und ein separates Arbeitsfenster liegen außerhalb dieses Entwurfs.

## Bedienung im Dialog und im Reiter

- Einrichten, Kursübersicht und Einzelkorrektur sind in beiden Einstiegen gleich aufgebaut und arbeiten am selben Bogen. Im Dialog sind Kurs und Leistung fest vorgegeben und im Kopf erkennbar. Die Kursübersicht behält ihre Personenauswahl beim Wechsel in die Einzelkorrektur und zurück. Sammeldruck und Sammelübernahme verwenden diese Auswahl.
- Die Einzelkorrektur hält die verfügbaren Hauptaktionen in einer festen Leiste am unteren Rand erreichbar. „Übernehmen und weiter“ übernimmt die aktuelle Note über den bestehenden Ablauf und geht anschließend zur nächsten Person in der bisherigen Reihenfolge. „Note übernehmen“ belässt die Auswahl. „Gutachten drucken“ verwendet den bestehenden Einzeldruck. Bestätigter Nachdruck und Entwurfsdruck sind weiterhin erreichbar und klar bezeichnet.
- Der Fortschritt zeigt „X von Y korrigiert · Z Noten übernommen“. Y umfasst die für die Leistung vorgesehenen und bewertbaren Personen. Fehlende, entschuldigte, abgemeldete und für diese Leistung nicht vorgesehene Personen zählen dabei nicht mit. X zählt vollständige gültige Korrekturen und Z die aktuell dazu passenden übernommenen Noten. Eine bewertete 0 BE und eine übernommene 0 NP zählen mit. Rückmeldung und Änderungen an bereits übernommener Rückmeldung verändern den Notenstand nicht.
- „Nächste unvollständige Arbeit“ springt ab der gewählten Person in Kursreihenfolge zum nächsten vorgesehenen Fall mit offenen Pflichtangaben. Nach dem Listenende beginnt die Suche am Anfang. Fehlt ein weiteres Ziel, bleibt die aktuelle Person ausgewählt. Vollständige Korrekturen ohne Übernahme und abweichende Tabellennoten werden eigens angezeigt.
- Beim Schließen kehren Fokus, Ansicht, Filter und Scrollposition zum Tabellenkontext zurück. Gültige Eingaben werden wie bisher gespeichert. Bei einem blockierenden Eingabe- oder Speicherfehler bleibt der Dialog geöffnet und benennt die Ursache. Die Übernahme in die Notentabelle wird nur über die ausdrücklich gewählte Aktion ausgelöst. Die Ansicht zeigt den Korrekturentwurf, ein berechnetes Ergebnis und die bereits wirksame Tabellennote als getrennte Angaben.

### Vorgeschlagene Details für die Umsetzung

Bei einem neuen Bogen startet der Dialog mit „Einrichten“. Bei einem bestehenden Bogen öffnet er die Kursübersicht. Dort führt ein Klick auf den Namen zur Einzelkorrektur. In der Vorschau ist diese Ansicht zur Veranschaulichung schon geöffnet. Die Schaltfläche „Gutachten“ wird in der Notentabelle und der zugehörigen Leistungsliste einheitlich beschriftet. Auf schmalen Bildschirmen nutzt der Dialog die verfügbare Fläche.

Für Z zählt der Vergleich mit der letzten bestätigten Übernahme. Geänderte Bewertungseingaben ergeben auch bei gleicher gerundeter Note den Status „Korrektur geändert“. Eine manuell eingetragene Note ohne bestätigte Übernahme zählt nicht zu Z. Bei unterschiedlichen Werten sind beide sichtbar. Der Hinweis „Tabellennote abweichend“ bleibt dem bestehenden Vergleich mit dem bestätigten Stand vorbehalten. Der Fortschritt gilt für den ganzen Kurs, auch bei einer Auswahl für Druck oder Übernahme.

Bei einem Speicherfehler bleiben die Eingaben sichtbar. „Erneut versuchen“ speichert erneut. Falls der Fehler bleibt, kann die Lehrkraft nach ausdrücklicher Verlustwarnung ausschließlich die noch ungespeicherten Änderungen am Bogen verwerfen und auf den letzten gespeicherten Stand zurückkehren. Abbrechen erhält den Entwurf. Eine laufende Speicherung muss zuerst abgeschlossen sein. Ein Konflikt mit neueren Daten darf diese nie überschreiben. Die Sitzungssperre hat Vorrang. Bei noch offener Einrichtung stehen wie bisher Übernehmen oder Verwerfen zur Wahl.

## Orientierung und optionale Hinweise

Beschriftete, gut erkennbare Schaltflächen tragen Farben nach ihrer Funktion. Grün steht für die Notenübernahme, Blau für Navigation und Einrichtung, Violett für Sprache und Druck. Orange markiert fehlende Angaben, Rot kennzeichnet Löschen, Verwerfen und Fehler. Beschriftung, Status und Fokusmarkierung machen die Funktion auch ohne Farbwahrnehmung erkennbar. In Classic erhalten die Bedienelemente ruhige Farbakzente bei gleicher Position und Größe.

Kurze Hinweise nennen die nächste sinnvolle Aktion, etwa „Sprachnote fehlt“, sobald die Aufgabenpunkte vollständig sind und das Profil Sprache verlangt. Bei einer übernahmebereiten Note weist die Hilfe auf „Übernehmen und weiter“ hin, sofern es eine nächste Person gibt. Bleibt die Lehrkraft nach der Übernahme bei derselben Person, kann der Hinweis zu „Gutachten drucken“ wechseln. Im passenden Moment pulsiert höchstens ein Ziel sanft und zweimal. Bei unverändertem Zustand startet die Bewegung nicht erneut. Bestätigungen zum Überschreiben, Löschen oder Verwerfen werden ruhig dargestellt.

Die Bedienhilfe ist je Browser einstellbar. „Hilfe aus“ blendet optionale Hinweise und Hervorhebungen aus. „Nur Hinweise“ zeigt die Texte ohne animierte Hervorhebung. „Hinweise mit Puls“ darf die zwei Pulse auslösen. Reduzierte Bewegung des Systems und eine ausdrücklich deaktivierte Bewegung unterbinden das Pulsieren. Pflichtfeldmarkierungen, Speicherstatus und Fehlermeldungen bleiben in allen Einstellungen sichtbar.

„Hinweise mit Puls“ ist die Voreinstellung. „Nur Hinweise“ und „Hilfe aus“ sind die beiden Alternativen. In der klassischen Ansicht dienen zwei ruhige Farbwechsel als Hinweis, ohne die Schaltfläche zu verschieben. Auch dort gelten die Vorgaben zur reduzierten Bewegung. Die Hervorhebung folgt einer Eingabe, die einen neuen Schritt ermöglicht. Sie springt weder beim Tippen in einen Kommentar noch beim erneuten Zeichnen der gleichen Ansicht wieder an. Sie verschiebt keinen Tastaturfokus.

Bei der Einrichtung ist die nächste Aktion „Einrichtung übernehmen“ oder „Schema bestätigen und starten“, sobald alle notwendigen Angaben vorliegen. Beim Korrigieren haben Fehler und fehlende Pflichtangaben Vorrang, einschließlich der gegebenenfalls nötigen Endnotenentscheidung in Sek I. In der Kursübersicht berücksichtigt die Hilfe für Übernahme und Druck die gewählte Personengruppe. Nach „Übernehmen und weiter“ liegt der Fokus wie bisher im ersten BE-Feld der nächsten Person.

## Abnahmekriterien

1. In beiden Tabellenansichten öffnet „Gutachten“ per Maus, Tastatur und Touch ausschließlich bei einer schriftlichen Leistung. Der Dialog zeigt den passenden Kurs und die passende Leistung, auch bei gleichlautenden Titeln. Schließen stellt den Ausgangspunkt einschließlich Filter und Scrollposition wieder her. Der Reiter bietet freie Auswahl, Schnellrechner und Altzugriff.
2. Dieselbe Korrektur ist nach Schließen, erneutem Öffnen und Wechsel des Einstiegs verfügbar. Bei einer ungültigen Eingabe oder einem Speicherfehler bleiben die Eingaben zur Korrektur zugänglich. Abbruch einer Übernahme ändert keine Note. Sammelübernahme und Überschreiben verwenden die bestehenden Bestätigungen und Sperren. Die Personenauswahl bleibt beim Wechsel zwischen Kursübersicht und Einzelkorrektur erhalten. Einzel- und Sammeldruck sowie Nachdruck verwenden die passenden Personen und Datenstände.
3. Ein Kurs mit offenen, übernahmebereiten und übernommenen Korrekturen, einer gültigen Null und je einem ausgeschlossenen Fall liefert die erwarteten Zähler. Eine geänderte Rückmeldung allein lässt sie gleich. Der Sprung zur nächsten unvollständigen Arbeit überspringt ausgeschlossene und vollständige Fälle und funktioniert über das Listenende hinweg. „Übernehmen und weiter“ folgt weiterhin der normalen Personenreihenfolge.
4. Bei 320 und 375 Pixel Breite sowie auf Tablet und Desktop bleiben Inhalte und Hauptaktionen erreichbar, ohne dass die Leiste Eingabefelder überdeckt. Tab und Umschalt+Tab bleiben im aktiven Dialog. Escape bedient zuerst einen offenen Unterdialog. Beim Sperren werden offene Dialoge und Druckfenster geschlossen sowie die personenbezogenen Inhalte ausgeblendet.
5. In Classic sowie heller und dunkler Darstellung sind Aktionen, Fokus und Status verständlich. Fehlt nach der Eingabe der Aufgabenpunkte eine erforderliche Sprachnote, hebt die Hilfe nur diesen nächsten Schritt hervor. Zwei kurze Pulse pro neuem Hinweis, reduzierte Bewegung und alle drei Einstellungen der Bedienhilfe sind prüfbar.

## Technischer Spielraum

Die Umsetzung entscheidet über Dialogtechnik, interne Komponenten, Layoutgrenzen und die Ablage der unpersönlichen Einstellung. Die vorhandenen Kurs- und Leistungs-IDs binden beide Einstiege an denselben Bogen. Editor, Übernahme, Druck und Sperre werden wiederverwendet. Navigation und Dialoge werden in den vorhandenen Speicher- und Validierungsablauf eingebunden. Die Fortschrittsanzeige nutzt den vorhandenen Bewertungs- und Übernahmestand.
