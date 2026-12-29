# Notenverwaltungsprojekt - Dokumentation

## Für Lehrkräfte

`Notenverwaltung.html` per Doppelklick im Browser öffnen. Für die Nutzung sind
keine Installation, kein Server, keine Internetverbindung, kein Node.js und kein
npm erforderlich. Unter **Einstellungen → Schule und Logo** lassen sich der
Schulname und ein eigenes PNG-Bild auswählen. Ohne nutzbares Logo bleibt die
Anwendung bedienbar und druckbereit.

Der verschlüsselte Datenbestand liegt im lokalen Browserprofil und ist an
dessen Speicherbereich und Öffnungsart gebunden. Die HTML-Datei enthält keine
eingegebenen Noten. Vor einem Update im alten Fenster sichern, den Download
prüfen und alle Fenster der alten Fassung schließen. Danach im Zielbrowser den
erwarteten Bestand prüfen. Version 1.7.0 vom 16.10.2026 ergänzt den separaten
Offline-Wiederherstellungscode. [Prüfstand und Grenzen](docs/ABNAHME.md)
unterscheiden technische Nachweise, Nutzerrückmeldung und Browserabnahme.

## Für die Entwicklung

Für Entwicklung und Veröffentlichung wird Node.js ab Version 20 benötigt. Nach
dem Klonen oder Wechseln des Arbeitsstands zuerst `npm ci` ausführen, danach
`npm test`, `npm run build` und `npm run verify:artifact`. Der Build erzeugt die
verfolgte, eigenständige `Notenverwaltung.html`; die Artefaktprüfung vergleicht
sie bytegenau mit den Quellen. Diese Werkzeuge werden nicht für die Nutzung der
ausgelieferten HTML-Datei benötigt.

`de-DE` ist das Standard-Gebietsschema der Anwendung. Gespeicherte Datums- und
Zahlenwerte bleiben gebietsschemaunabhängig; spätere Formatierer dürfen ein
anderes Gebietsschema und eine andere Zeitzone annehmen, ohne fachliche oder
gespeicherte Werte zu verändern.

## 1. Projektueberblick

Das Projekt ist eine lokale Browser-Anwendung zur Verwaltung von Kursen, Schuelerinnen und Schuelern, Leistungsnachweisen, Noten und Statistiken. Die Anwendung richtet sich an Lehrkraefte; Schulname und Logo sind an die eigene Schule anpassbar.

Die Anwendung besteht im Kern aus einer einzigen Datei:

- `Notenverwaltung.html`: HTML, CSS und JavaScript der kompletten Anwendung.
- `placeholder-logo.svg`: neutrales NV-Platzhalterlogo als optionale Begleitdatei; ein eigenes `Logo.png` oder eine PNG-Auswahl in den Einstellungen hat Vorrang.

Für die Entwicklung gibt es einen reproduzierbaren Build mit gepinnten
Entwicklungswerkzeugen; die ausgelieferte Datei benötigt weiterhin keine
Paketverwaltung und keine Serverkomponente. `Notenverwaltung.html` kann direkt
im Browser geöffnet werden. Alle Nutzdaten werden lokal im Browser gespeichert.

Die aktuelle Programmfassung ist **1.8.3 vom 29.12.2026**. Öffentliche Downloads liegen im
Repository MIBMCG/Notenverwaltung-public. Die frühere private Ablage ist davon
getrennt. Maßgeblich sind die [Release-Hinweise für 1.8.3](docs/releases/1.8.3.md).
Die sichtbare Versionsnummer ist unabhängig von `state.version`, das nur das
gespeicherte Datenformat bezeichnet. Ältere Prüfnachweise und Versionsangaben
in den folgenden Abschnitten sind historische Zwischenstände.

Kurssymbole: `src/domain/course-symbols.js` enthält den festen SVG-Katalog,
stabile IDs und die Fachautomatik; `src/ui/course-symbol-picker.js` erzeugt
Vorschau und Auswahl. Ein Kurs speichert optional `symbolId`. Fehlende oder
unbekannte Werte verwenden die Fachautomatik, ohne Änderung der Datenversion.
Kursnachfolger erben die Auswahl. JSON-Sicherungen erhalten sie; beim Merge
bleibt für bestehende Kurse die lokale Auswahl maßgeblich. CSV dient weiterhin
dem fachlichen Kurs-/Personenaustausch und überträgt keine Symbolwahl.

## 2. Start und Nutzung

### Anwendung starten

1. Den Projektordner oeffnen.
2. `Notenverwaltung.html` im vorgesehenen Browser oeffnen.
3. Beim ersten Start Passwort und Wiederherstellungscode einrichten; den Code
   getrennt sichern und vollständig zur Bestätigung erneut eingeben. Bestehende
   Bestände bleiben mit ihrem bisherigen Passwort nutzbar und können den
   Code unter **Einstellungen → Sicherheit** freiwillig nachrüsten.

### Schule und Logo anpassen (ab 1.4.0)

Unter **Einstellungen → Schule und Logo** einen Schulnamen eingeben und optional
ein PNG-Bild auswählen (maximal 256 KiB, 4096 × 4096 Pixel). Nach **Schule und Logo
speichern** erscheint der Name in Seitenleiste, Browsertitel, „Über die Anwendung“
und Druckausgaben. Ein leerer Name blendet die Schulbezeichnung aus. Der
Sperrbildschirm bleibt neutral, weil die Einstellungen verschlüsselt sind.

Das ausgewählte PNG darf beliebig heißen und wird direkt im verschlüsselten
Datenbestand gespeichert. Beim vollständigen Wiederherstellen eines Backups
werden Schulname und Logo übernommen; beim Zusammenführen von Beständen bleibt
das lokale Schulprofil erhalten. CSV und Excel übertragen das Schulprofil nicht.
Die kleinere Grenze gilt nur für eine neue Dateiauswahl: Bereits gespeicherte
gültige Logos innerhalb der bisherigen 2-MiB-Grenze bleiben in Beständen und
Backups erhalten. Entscheidend sind PNG-Inhalt, erfolgreiche Bilddecodierung
und Bildmaße; eine fehlende oder abweichende MIME-Bezeichnung allein führt nicht
zur Ablehnung. Die Dateigrenze garantiert keinen freien Browserspeicher.

**Logo entfernen** blendet das Bild aus und schaltet die Dateisuche ab. **Logo aus
Programmordner verwenden** sucht zuerst `Logo.png`, danach `placeholder-logo.svg` neben
der HTML-Datei. Die Begleitdateien gehören nicht zum Backup. Der Druck wartet
kurz auf das Logo und druckt bei fehlendem oder fehlerhaftem Bild ohne Logo weiter.

Neue Bestände beginnen ohne Schulnamen. Alte Bestände ohne Schulprofil erhalten
bei der Migration zunächst „Meine Schule“, das frei geändert werden kann.
Bereits ausdrücklich gespeicherte Schulnamen und eigene Logos bleiben erhalten.
Die Entwickler- und Lizenzangaben werden durch die Schulwahl nicht geändert.

### Technische Voraussetzungen

Die Anwendung benoetigt einen Browser mit Unterstuetzung fuer:

- `localStorage`
- Web Locks für die exklusive Bearbeitung eines Browserbestands
- Web Crypto API (`crypto.subtle`)
- `FileReader`
- Blob-Downloads ueber temporaere Objekt-URLs
- moderne DOM-APIs

Das frühe M06-Architekturgate für `file:` wurde mit Edge, Chrome und Firefox
abgeschlossen. Daraus folgt keine vollständige Browserabnahme für Version 1.8.3.
Die erfolgreiche Nutzerrückmeldung zu Nachrüstung und Wiederherstellung nennt
keinen Browser und kein Betriebssystem. Safari/macOS sind damit nicht bestätigt.
Fehlt die verlässliche Sperre, bleibt die Bearbeitung deaktiviert. Andere
Profile und Öffnungspfade können getrennte Bestände haben.

## 3. Architektur

Die Anwendung ist als Single-File-App aufgebaut. Im HTML-Dokument gibt es einen Root-Container:

```html
<div id="app" class="app-root"></div>
```

Beim Laden der Seite startet die Anwendung ueber:

```js
document.addEventListener("DOMContentLoaded", async function () {
  await UiShell.init("app");
});
```

### Hauptmodule

#### UI-Hilfsdialoge

Am Anfang des Skriptbereichs werden eigene Dialogfunktionen definiert:

- `window.promptText(...)`: asynchroner Textdialog.
- `window.promptPassword(...)`: asynchroner Passwortdialog mit optionaler Bestaetigung.

Diese Dialoge ersetzen einfache Browser-Prompts und werden unter anderem fuer Verschluesselung, Import und Einstellungen verwendet.

#### `DomainModel`

`DomainModel` definiert das Datenmodell und zentrale Factory- und Hilfsfunktionen. Es erzeugt und normalisiert die fachlichen Objekte der Anwendung.

Wichtige Aufgaben:

- Konstanten fuer Bewertungsschemata und Score-Status.
- Erzeugung neuer IDs.
- Erzeugung leerer States.
- Erzeugung von Schueler-, Kurs-, Kategorie-, Gewichtungs- und Leistungsobjekten.
- Suchen und Listen von Kursen, Schueler:innen und Leistungsnachweisen.
- Einschreiben von Schueler:innen in Kurse.
- Entfernen von Kursen und Schueler:innen inklusive referenzieller Bereinigung.
- Migration und Reparatur alter oder unvollstaendiger gespeicherter Daten ueber `ensureStateShape`.

Wichtige Funktionen:

- `createEmptyState()`
- `createStudent(...)`
- `createCourse(...)`
- `createCategory(...)`
- `createWeightTemplate(...)`
- `createScoreEntry(...)`
- `createAssessment(...)`
- `findStudentById(...)`
- `findCourseById(...)`
- `findAssessmentById(...)`
- `listAssessmentsForCourse(...)`
- `listEnrollmentsForCourse(...)`
- `enrollStudentInCourse(...)`
- `ensureStateShape(...)`

#### `Storage`

`Storage` kapselt das Laden, Speichern, Verschluesseln, Entschluesseln und Zuruecksetzen des Anwendungszustands.

Wichtige Aufgaben:

- Speichern des kompletten States im Browser-`localStorage`.
- Verpflichtende Verschluesselung des gespeicherten Zustands.
- V1-Session-Passwort beziehungsweise private V2-Schlüsselsitzung nur im
  Arbeitsspeicher halten; kein dauerhaftes Klartextpasswort und kein gespeicherter Code.
- Automatisches Sperren der Sitzung nach Inaktivitaet.
- Export und Import verschluesselter Backups.
- Rueckwaertskompatibilitaet zu alten Klartext- oder aelteren verschluesselten Speicherformaten.
- Bestätigte V2-Übergänge für Einrichtung, Code-Nachrüstung, Passwortwechsel,
  Codeersatz und Wiederherstellung über lokalen Bestand oder Backup-Datei.

Wichtige `localStorage`-Keys:

- `notenverwaltung_v1_state`: Legacy-Klartextzustand.
- `notenverwaltung_v1_encrypted`: Flag fuer aktive Verschluesselung.
- `notenverwaltung_v1_state_enc`: verschluesselter Payload.
- `notenverwaltung_v1_salt`: Salt fuer V1; bei V2 die Formatmarkierung `v2-envelope`.
- `notenverwaltung_v2_migration_backup`: verschlüsselte Alt-Kopie beim Umstieg.

Der historisch benannte Payload-Key enthält bei V2 das selbstenthaltende
Envelope; der Schlüsselname ist keine Aussage über das aktive Format.
- `notenverwaltung_theme`: gespeichertes Theme.

Wichtige Funktionen:

- `loadState()`
- `saveState(state)`
- `resetState()`
- `enableEncryption(password, state)`
- `changePassword(oldPassword, newPassword)`
- `isEncrypted()`
- `hasSessionPassword()`
- `lockSession()`
- `setSessionTimeoutMinutes(minutes)`
- `getSessionTimeoutMinutes()`
- `exportStateEncrypted(password, state)`
- `importStateEncryptedFromText(text, password)`
- `encryptForBackup(json)`

#### `GradingLogic`

`GradingLogic` enthaelt die fachliche Notenlogik.

Wichtige Aufgaben:

- Striktes Parsen exakter Notenlabels fuer Sek I.
- Parsen ausschliesslich ganzzahliger Oberstufenpunkte von 0 bis 15.
- Validierung roher Eingaben.
- Umwandlung von Score-Eintraegen in numerische Werte.
- Durchschnittsberechnung je Kategorie und Unterkategorie.
- Gesamtberechnung je Schueler:in und Kurs.
- Halbjahrsfilterung inklusive optionalem Einbezug des vorherigen Halbjahrs.
- Kursstatistik mit Mittelwert, Median und Verteilung.

Wichtige Funktionen:

- `parseGradeLabel(label, mapping)`
- `parseUpperSecPoints(label)`
- `isValidRawForCourse(raw, course, settings)`
- `getNumericScoreForEntry(scoreEntry, course, settings)`
- `getUpperSecGradeLabel(points)`
- `validatePercentageThresholds(scale, thresholds, fallbackLabel)`
- `computeCategoryAverage(assessments, course, studentId, categoryId, settings)`
- `computeWeightedOverallForAssessments(assessments, course, studentId, settings)`
- `computeOverallGrade(course, studentId, state)`
- `computeCourseStatistics(course, state)`

#### `UiShell`

`UiShell` rendert die komplette Benutzeroberflaeche, verwaltet Navigation und ruft Speicher- und Fachlogik auf.

Wichtige Aufgaben:

- Initialisierung der App ueber `UiShell.init("app")`.
- Laden und Speichern des States.
- Theme-Umschaltung hell/dunkel.
- Kopfbereich mit Logo, Kursauswahl, Backup und Reset.
- Navigation zwischen den Bereichen.
- Rendering der Kursverwaltung, Stammdaten, Notentabelle, Statistik, Einstellungen, Import/Export sowie Klausuren und Gutachten.
- Reaktion auf Session-Sperre.
- Neuberechnung von Leistungs-Halbjahren nach geaenderten Halbjahreseinstellungen.

Hauptbereiche der Navigation:

- `gradesheet`: Noten
- `courses`: Kurse
- `students`: Stammdaten
- `stats`: Statistik
- `settings`: Einstellungen
- `import`: Import / Export
- `exam`: Klausuren & Gutachten mit Schnellrechner

## 4. Zentrale Funktionalitaeten

### 4.1 Kursverwaltung

In der Kursverwaltung werden Kurse angelegt und gepflegt. Ein Kurs enthaelt unter anderem:

- Kursname
- Fach
- Klasse oder Kursbezeichnung
- Bewertungsschema
- Gewichtungsvorlage
- Option zum Einbezug des vorherigen Halbjahrs
- optionale eigene Halbjahrs-Stichtage
- Einschreibungen von Schueler:innen
- Archivstatus, Archivgrund und Archivzeitpunkt
- optionales Aufbewahrungsdatum und eine Verwaltungsnotiz
- optionales Ursprungsjahr und Verweis auf einen Vorgaengerkurs
- einen Snapshot der beim Archivieren gueltigen Bewertungsgrundlagen

Archivierte Kurse bleiben mit Einschreibungen, Leistungen und Scores im verschluesselten Gesamtstate. Sie werden in aktuellen Kurslisten, Noteneingabe, Statistik und Standardexporten ausgeblendet. Beim manuellen Archivieren koennen ein Aufbewahrungsdatum und eine Notiz erfasst werden; beim Schuljahreswechsel gelten die Angaben gemeinsam fuer alle alten Kurse. Beide Verwaltungsangaben lassen sich spaeter ueber `Aufbewahrung bearbeiten` korrigieren, waehrend Leistungen und Bewertungsgrundlagen unveraendert bleiben. In der Kursverwaltung oeffnet `Ansehen` eine schliessbare, tastaturbedienbare In-App-Nur-Lese-Ansicht mit Kursmetadaten, Schuelerliste und Leistungsuebersicht. Daneben koennen Archive verschluesselt exportiert oder wiederhergestellt werden. Der Archivexport nimmt neben eingeschriebenen Schueler:innen auch alle nur noch ueber Score-Schluessel referenzierten Schueler:innen auf. Schueler:innen mit Bezug zu einem archivierten Kurs koennen nicht global geloescht werden. Es erfolgt keine automatische Loeschung; das Datum dient ausschliesslich als Pruefhinweis.

Bei `Wiederherstellen` prüft die Anwendung nur die datierten, automatisch zugeordneten Leistungen des gewählten Archivkurses. Maßgeblich sind die aktuellen Zeiträume und die eigenen Stichtage des Kurses. Die Vorschau zeigt für jede Verschiebung den bisherigen und den neuen Zeitraum und weist auf bestehende Festsetzungen hin. Manuelle Zuordnungen, undatierte Leistungen, Festsetzungen und bestätigte Gutachten bleiben erhalten. Nach Zustimmung berechnet die Anwendung die Änderungen erneut und speichert sie zusammen mit der Reaktivierung. Bei verändertem Bestand oder abweichender Vorschau muss die Wiederherstellung erneut gestartet werden. Der frühere Archivstand bleibt im Archivverlauf erhalten.

Bewertungsschemata:

- `grades`: Sek-I-Noten von 1 bis 6, inklusive Tendenzen wie `1+`, `2-`.
- `uppersec`: Sek-II-Oberstufenpunkte von 0 bis 15.

Die Auswahl des Schemas beeinflusst direkt Eingabevalidierung, Berechnung, Statistik und Anzeige.

### 4.2 Stammdatenverwaltung

Die Stammdatenverwaltung pflegt die globale Schuelerliste. Ein Schuelerobjekt enthaelt:

- ID
- Nachname
- Vorname
- Geburtsdatum
- Stammklasse

Schueler:innen koennen Kursen zugeordnet werden. Die Zuordnung selbst liegt im jeweiligen Kurs als `enrollments`-Liste.

Die Schuelerdetailansicht, der Einzel-Schuelerdruck und der Sammeldruck unterscheiden aktive und archivierte Kurse. Aktive Kurse werden weiterhin mit den aktuellen globalen Einstellungen ausgewertet. Archivierte Kurse verwenden dagegen durchgaengig `gradeMapping`, Kategorien und Unterkategorien, die gespeicherte Gewichtungsvorlage sowie Halbjahrsnamen und -grenzen aus `archiveSnapshot`; spaetere globale Aenderungen verschieben historische Werte oder Bezeichnungen daher nicht. Im Archiv gilt der letzte belegte Zeitraum. Ist in Sek I bei ausschließlich in H1 erfassten Leistungen eine Teilnote für das zugehörige Jahr festgelegt, gilt das Jahresergebnis. Das heutige Datum filtert alte Leistungen nicht aus. Im Sammeldruck erscheinen Archive als klar gekennzeichneter Archivbereich. Beruecksichtigt werden sowohl archivierte Einschreibungen als auch Personen, die nur noch ueber einen Score referenziert sind. Ein ausgewaehlter aktiver Kursfilter beschraenkt den Sammeldruck auf genau diesen aktiven Kurs und zieht keine Archive irrtuemlich hinzu.

#### Stammklasse und Notenübersichten

In den **Stammdaten** erscheint nach Auswahl einer Stammklasse mit aktuellen Einschreibungen **Ganze Klasse drucken** direkt bei den Filtern. Personenzahl und Zeitraum sind vor dem Druck sichtbar. Auch bei **Alle Halbjahre** werden nur die aktuellen Klassenmitglieder berücksichtigt. Personen ohne aktuelle Einschreibung werden gesondert gezählt. Zusätzliche Namens- und Kursfilter lassen sich direkt dort aufheben. Für Teilgruppen und frühere Klassenmitglieder bleibt der gefilterte Sammeldruck verfügbar.

Die Spalte **Gewichtung** in den Details und in beiden Druckwegen zeigt den Faktor jeder aufgeführten Leistung, beispielsweise ×0,5 oder ×2. Die Berechnung der Noten bleibt unverändert.

Beim **Schuljahreswechsel** schlägt der Assistent für Stammklassen mit den Jahrgangszahlen 5 bis 9 und einem Buchstaben die nächste Jahrgangsstufe vor. Die bestätigte Zuordnung gilt für die Stammdaten und die Einschreibungen der Nachfolgekurse. Personen, die nur noch im Archiv vorkommen, bleiben unverändert.

Wurde der Wechsel bereits durchgeführt oder ist nach einem Import noch die alte Stammklasse eingetragen, hilft **Stammklasse korrigieren** bei der Klassenauswahl. Die Vorschau zeigt die betroffenen Personen mit aktiver Einschreibung. Zielklasse und Auswahl sind vor der gemeinsamen Übernahme änderbar. Aktuelle Einschreibungen mit leerer oder bisheriger Stammklasse werden mitgeführt. Abweichende persönliche Einschreibungen bleiben erhalten. Eine Kursbezeichnung ist bei gemischten Kursen kein verlässlicher Nachweis der Stammklasse.

Für historische Schuljahre verwenden die Berichte die jeweilige persönliche Einschreibung. Bei mehreren Schuljahren kennzeichnen Jahresangaben die Klassen. Wenn eine frühere Klasse fehlt oder sich die Angaben widersprechen, steht an ihrer Stelle ein Strich.

### 4.3 Notentabelle

Die Notentabelle ist der zentrale Arbeitsbereich fuer Leistungsnachweise und Einzelleistungen.

In der bearbeitbaren Notenansicht oeffnet **Neue Leistung anlegen** direkt das
vorhandene Formular fuer den aktuellen Kurs und fokussiert dessen Kategorie.
**Leistungen verwalten** bleibt daneben erhalten. Noch offene Noteneingaben
werden vorher abgeschlossen; eine ungueltige Eingabe oder ein fehlgeschlagener
Speichervorgang verhindert den Wechsel und bleibt zur Korrektur sichtbar.

Die Schaltflächen **Bearbeiten** und **Löschen** stehen für Leistungen im aktuellen und im unmittelbar folgenden Halbjahr zur Verfügung. Beim Anlegen oder Verschieben in ein anderes Halbjahr zeigt die Anwendung das Ziel an und fragt vor dem Speichern nach. Bei Abbruch bleibt der Entwurf erhalten. Auch eine weiter vorausliegende Leistung lässt sich nach Bestätigung anlegen.

Unter **Leistungen verwalten → Zeitraum korrigieren** lässt sich eine Leistung eines aktiven Kurses aus einem anderen Halbjahr in das aktuelle oder nächste Halbjahr zurückholen. Beim Wechsel der Leistung im Dialog verschwinden Fehlermeldungen und Feldmarkierungen der vorigen Auswahl. Nur Datum, Halbjahr und Zuordnungsmodus können sich dabei ändern. Noten, Gutachten und Festsetzungen bleiben erhalten. Die Anwendung prüft Kurs und Ziel beim Speichern erneut.

Ein Leistungsnachweis enthaelt:

- Kursbezug
- Kategorie
- optionale Unterkategorie
- Titel
- Datum
- Halbjahr (`term`)
- Herkunft der Halbjahrszuordnung (`termAssignment`: `auto` oder `manual`)
- maximale Punktzahl
- Gewicht
- PDF-Sichtbarkeit
- Score-Eintraege pro Schueler:in

Der Schalter `In PDF-Berichten anzeigen` steuert die Einzelzeile in Einzel- und Sammelberichten. Ausgeblendete Einzelleistungen zählen nach denselben Status- und Gewichtungsregeln wie in der Notentabelle zum ausgewiesenen Leistungsstand. Bei gleich gewichteten 15 und 1 Punkten beträgt der Rechenwert also auch dann 8,00, wenn nur die Zeile mit 15 Punkten erscheint. Festgesetzte Semesterpunkte werden gesondert ausgewiesen.

Im Q4-Grundkurs bleibt die schriftliche Kategorie über ihre gespeicherte Kennung zugeordnet. Eine Änderung der Vorlagenprozente oder des Kategorienamens ändert diese Zuordnung nicht. Bei einem älteren Bestand mit mehrdeutiger Zuordnung nennen Detailansicht und Bericht die verwendete Kursgewichtung. Beim Zusammenführen und Reaktivieren eines Archivs verwendet der aktive Kurs die zugehörigen lokalen Kategoriekennungen. Der Archivstand behält die ursprünglichen Kennungen.

Ist für eine Person in Q4 keine Klausur vorgesehen, bleibt die schriftliche Zelle auch bei deaktivierter Kategorie gesperrt. Die Tabelle und die interne Excel-Übergabe weisen einen gespeicherten Altwert gesondert aus. Im Schülerbericht erscheint nur „nicht vorgesehen“. Der Altwert geht weder in die Leistungsstatistik noch in Unterkategorie, Kategoriedurchschnitt oder Rechenwert ein. Der schriftliche Q4-Durchschnitt bleibt damit leer. Bei einer Auswertung für ein bestimmtes Semester gilt dessen Klausurregel. Ohne vorgegebenes Semester prüft die Anwendung jede Leistung anhand ihres eigenen Zeitraums. Fehlt eine andere Kategorie in der Gewichtung, hat das keinen Einfluss auf die persönliche Klausurzulassung.

In Sek I umfasst die Halbjahresnote in H1 die Leistungen aus H1. Die `Jahresgesamtnote (H1 + H2)` im H2-Bericht berücksichtigt die Einzelleistungen beider Halbjahre desselben Schuljahrs. In Sek II gilt jeweils das einzelne Semester.

Sobald für einen aktiven Sek-I-Kurs H2 beginnt, bieten die Schülerdetails und der Sammeldruck H2 auch bei ausschließlich in H1 erfassten Leistungen desselben Schuljahrs an. Maßgeblich sind das heutige Datum und die für den Kurs geltenden Halbjahresgrenzen. Bei **Alle Halbjahre** zeigen beide Druckwege das Jahresergebnis im H2-Abschnitt. Die H1-Einzelnoten bleiben im H1-Abschnitt. Es wird keine neue Bewertung gespeichert. Für Archivkurse wird kein Zeitraum ergänzt.

Score-Eintraege enthalten:

- `valueRaw`: eingegebener Originalwert.
- `status`: Status des Eintrags.
- `valueNumeric`: optional gespeicherter numerischer Wert.

Unterstuetzte Statuswerte:

- `valid`: gueltiger Wert.
- `missing`: fehlend.
- `excused`: entschuldigt.

Alle Notentabellenpfade, einschliesslich der getrennten aktuellen und vorherigen Halbjahrestabellen, validieren Eingaben vor der Speicherung. Ein leeres gültiges Feld erscheint als „Noch nicht bewertet“ und bleibt ohne Rechenbeitrag. Eine ausdrücklich eingetragene gültige 0 in Sek II zählt mit. Beim Leeren und Speichern wird der bisherige Wert entfernt. Bereits in älteren Versionen als „fehlt“ gespeicherte Fälle bleiben so gekennzeichnet und können bei Bedarf von Hand auf „gültig“ gesetzt werden. Ungueltige Sek-I-Labels oder nicht ganzzahlige bzw. ausserhalb von 0 bis 15 liegende Sek-II-Punkte bleiben ungespeichert und werden direkt am Feld rot mit einer Fehlermeldung markiert. Beim Wechsel auf `missing` oder `excused` wird `valueNumeric` sofort geleert; beim Wechsel zurueck auf `valid` wird der vorhandene Rohwert erneut validiert und numerisch berechnet. Zellfarbe und betroffene Halbjahresdurchschnitte werden nach erfolgreicher verschluesselter Speicherung unmittelbar aktualisiert.

Fehlende oder entschuldigte Werte werden bei Berechnungen nicht als regulaere Leistungswerte behandelt.

#### Spalten und Statistik

Im Tabellenkopf steht neben Titel und Datum der Faktor der Leistung, etwa ×2. Der Anteil der gesamten Kategorie an der Kursnote bleibt davon unabhängig. Ein Klick auf den Titel öffnet die Statistik mit Mittelwert, Median, Häufigkeiten und getrennten Anzahlen für offene, fehlende, entschuldigte und nicht vorgesehene Bewertungen. In Q4 gilt die persönliche Klausurzulassung.

Öffne im Kurs **Noten öffnen → Noteneingabe**. Über der Tabelle steht neben der Schülersuche das Feld **Spaltenfolge**.

- **Datum ↑ / ↓** und **Titel A–Z / Z–A** sortieren die Leistungen innerhalb ihres Tabellenblocks.
- **Manuell** erlaubt das Verschieben, sobald im selben Block mindestens zwei Leistungen stehen. Ziehe die Kopfzelle seitlich auf eine andere Leistung. Die gestrichelte Markierung zeigt die Ausgangsspalte. Die farbige Linie und die Vorschau zeigen, wo die Leistung beim Loslassen eingefügt wird. Am Tabellenrand scrollt die Ansicht mit. Mit **Esc** kannst du abbrechen. Alternativ verschieben die Pfeile **← →** die Leistung um eine Position. Ein kurzer Klick auf den Namen öffnet weiterhin die Statistik.

Die Reihenfolge gilt innerhalb einer Kategorie und bei getrennten Halbjahrestabellen innerhalb des jeweiligen Halbjahrs. Die Übersicht **Gesamtes Schuljahr** bietet keine eigene Sortierung. Der Kurs merkt sich die Auswahl und die manuelle Folge. Vollständige Sicherungen enthalten beides. Die Berechnung bleibt gleich.

### 4.4 Notenberechnung

Die Gesamtberechnung erfolgt in `GradingLogic.computeOverallGrade(course, studentId, state)`.

1. Die Anwendung bestimmt den Zeitraum. In Sek I gehören zur Jahresnote in H2 alle Einzelbewertungen aus H1 und H2. Sek II wertet jedes Kurshalbjahr separat aus.
2. Aktive Kategorien bilden aus den gültigen Einzelbewertungen gewichtete Mittelwerte. Sind Unterkategorien vollständig eingerichtet, gelten deren Gewichte. Einträge ohne Note oder mit Gewicht null fallen aus.
3. Jede Kategorie gehört zum allgemeinen Teil (AT) oder zum schriftlichen Teil (ST). Innerhalb eines Teils werden die vorhandenen Kategoriemittel nach Vorlage gewichtet, ohne Vorlage zu gleichen Teilen. Leere Kategorien verändern den Anteil des anderen Teils nicht.
4. Erst der ungekürzte Durchschnitt des jeweiligen Teils wird auf eine ganze Note bzw. Punktzahl gerundet. Ab 0,5 gilt die nächsthöhere Zahl. Die Anzeige mit zwei Nachkommastellen kann etwa 2,50 zeigen, auch wenn der genaue Wert 2,499 beträgt und sich daraus 2 ergibt. Der automatisch berechnete Vorschlag bleibt im gültigen Bereich 1–6 bzw. 0–15.
5. Manuelle Änderungen ersetzen den Vorschlag bis zur Auswahl von **Auto**. Die Speicherung erfolgt je Kurs in `partGradeOverrides` nach Person, Zeitraum und Teil. Eine Änderung der Einzelnoten aktualisiert den Durchschnitt. Eine manuelle Teilnote bleibt bestehen, zählt bei fehlender Bewertungsgrundlage jedoch nicht. Eine 0 in der Oberstufe ist eine gültige Punktzahl.
6. Nur die beiden ganzen Teilnoten zählen für den Gesamtwert. Ist erst ein Teil bewertet, wird vorläufig allein dieser Teil angezeigt. Ohne Teilnoten bleibt der Wert leer. Die Festsetzung durch die Lehrkraft bleibt eigenständig.

Der gemeinsame Rechenweg in `computePartGrades` gilt auch für Details, Druck, Export und Statistik. Beim Wechsel von 1.8.2 können deshalb auch frühere Rechenwerte anders ausfallen. Archivierte Kurse behalten ihre eingefrorenen Einstellungen. Bereits festgesetzte Punkte bleiben erhalten.

Bei Sek I gilt: niedrigere numerische Werte sind besser. Zulaessige Standardlabels sind ausschliesslich `1+`, `1`, `1-`, fortgesetzt bis `5-`, sowie `6`; `6+` und `6-` gehoeren nicht zur Standardskala. Die Eingabe akzeptiert nur ein exaktes Standardlabel oder einen exakten vorhandenen Mapping-Schluessel. Teilstrings wie `3abc` und freie Dezimalnoten wie `2,5` oder `2.5` werden abgelehnt. `ensureStateShape` ergaenzt fehlende Standardlabels aus dem Standardmapping, ohne vorhandene oder benutzerdefinierte Werte zu ueberschreiben.

Die Dezimalwerte des Sek-I-Mappings sind eine schulinterne Rechenkonvention und keine amtliche Berliner Umrechnung. Das Schema bildet das sechsstufige Notensystem ab. Das gesonderte 0-15-Punkte-System fuer ISS/Gemeinschaftsschulen nach Anlage 5 wird nicht unterstuetzt; ein vollstaendiger ER-/GR-Modus ist nicht Bestandteil der Anwendung.

Bei Sek II werden ausschliesslich ganze Punkte von 0 bis 15 gespeichert und eingegeben. Die feste Zuordnung lautet: `15/14/13 = 1+/1/1-`, `12/11/10 = 2+/2/2-`, `9/8/7 = 3+/3/3-`, `6/5/4 = 4+/4/4-`, `3/2/1 = 5+/5/5-`, `0 = 6`. Sie dient als nicht editierbare Orientierung. Der gewichtete Rechenwert setzt keine Zeugnis- oder Kursnote automatisch fest. Die Rundung der Teilnoten ist eine Rechenhilfe der Anwendung.

### 4.5 Kategorien, Unterkategorien und Gewichtungen

Unter **Einstellungen → Bewertung** lässt sich jeder Kategorie AT oder ST zuweisen. Beim Umstieg gehören Mündlich und Sonstiges zum AT, Schriftlich und die gespeicherte Klausurkategorie zum ST. Bei alten Beständen ohne Zuordnung werden auch bekannte schriftliche Bezeichnungen erkannt. Andere eigene Kategorien beginnen im AT. Prüfe deshalb eigene und umbenannte Kategorien. Eine kursbezogen gespeicherte Klausurrolle hat in diesem Sek-II-Kurs Vorrang.

Eine Kategorie lässt sich nach Bestätigung mit ihren Unterkategorien löschen, wenn sie nicht für Leistungen, Archivverweise oder als Klausurkategorie benötigt wird und in keiner Vorlage ein positives Gewicht hat. Bei einer belegten Kategorie können die Leistungen zuerst neu zugeordnet werden. Deaktivieren schließt die Kategorie aus der Berechnung aus.

In der veröffentlichten Version 1.8.2 zählte „Sonstiges“ bei vollständiger Belegung in den drei Standardvorlagen mit 10 % direkt zum Gesamtwert. Ohne Vorlage zählten die aktiven Kategorien mit auswertbaren Noten zu gleichen Teilen. So entfiel bei drei Kategorien ein Drittel des Gesamtwerts auf „Sonstiges“. Leere Kategorien blieben außen vor. Mit der neuen Berechnung entfällt bei gleichen Kategoriegewichten und zwei belegten AT-Kategorien die Hälfte des AT auf „Sonstiges“. Bei einer Vorlage mit 40 zu 10 sind es 20 % des AT. Der gemeinsame AT-Durchschnitt wird erst danach gerundet.

| Standard | AT | ST | Gewichte innerhalb des AT bei unveränderter Vorlage |
| --- | ---: | ---: | --- |
| Sek I mit Klassenarbeiten | ½ | ½ | Mündlich zu Sonstiges wie 40 zu 10 |
| Oberstufe mit einer Klausur | ⅔ | ⅓ | 56,67 zu 10 |
| Oberstufe mit zwei Klausuren | ½ | ½ | 40 zu 10 |

Ohne Vorlage gelten diese Anteile für reguläre Grund- und Leistungskurse der Qualifikationsphase. Ohne eindeutigen Kurskontext oder in Sek I dient 50/50 als Ausgangswert. Bei eigenen Vorlagen ergeben die Summen der aktiven Gewichte je Teil das Verhältnis AT zu ST. Nullgewicht nimmt die Kategorie aus der Rechnung. In Q4 hat die feste Aufteilung Vorrang. Gibt es dort in einem vorgeschriebenen Teil keine verwertbare Bewertung mit positivem Kategoriegewicht, werden ausnahmsweise die übrigen aktiven Kategorien dieses Teils gleich gewichtet. Das betrifft auch eine Klausurkategorie mit 0 % in einer älteren Vorlage. Einzelne Leistungen mit Faktor 0 bleiben ausgeschlossen.

In Berlin können mündliche und sonstige Leistungen in Sek I zusammengefasst werden. Bei Klassenarbeiten zählen schriftliche Leistungen ungefähr zur Hälfte. In der Qualifikationsphase gehören Kurzkontrollen auch dann zum AT, wenn sie schriftlich erfolgen. Für Q4 gilt in den schriftlichen Prüfungsfächern genau ein Drittel ST, sonst nur AT. Prüfe Fachkonferenzbeschlüsse und Sonderfälle. Siehe [Sek I-VO § 20](https://schulgesetz-berlin.de/sekundarstufe-i-verordnung/paragraph-20_leistungsbeurteilung.php), [VO-GO § 14](https://schulgesetz-berlin.de/verordnung-ueber-die-gymnasiale-oberstufe-berlin/paragraph-14_lernerfolgskontrollen.php) und [VO-GO § 15](https://schulgesetz-berlin.de/verordnung-ueber-die-gymnasiale-oberstufe-berlin/paragraph-15_leistungsbewertung.php).

Alte Zustaende behalten alle Vorlagen-IDs und Kurszuordnungen. Eine vorhandene Vorlage `Standard Sek I (67/33)` wird lediglich in `Altbestand Sek I (67/33) - Fachkonferenz pruefen` umbenannt; ihre Gewichte und Kursverweise werden nicht veraendert. Die neuen Profile werden ergaenzt, aber keinem bestehenden Kurs automatisch zugewiesen.

Kategorien koennen Unterkategorien besitzen. Hierarchisch wird erst gerechnet,
wenn jede Leistung der Kategorie einer vorhandenen Unterkategorie zugeordnet ist
und jede tatsaechlich verwendete Unterkategorie ein endliches positives Gewicht
hat. Dann wird zuerst innerhalb der Unterkategorien gemittelt; anschliessend
werden die Unterkategorie-Mittelwerte anhand ihrer Prozentgewichte kombiniert.
Solange die Einrichtung unvollstaendig ist, bleibt fuer die gesamte Kategorie
die flache Berechnung aktiv. Dadurch werden unzugeordnete Leistungen, Verweise
auf geloeschte Unterkategorien oder Leistungen in einer noch mit 0 Prozent
gewichteten Unterkategorie nicht still ignoriert. Die erste neu angelegte
Unterkategorie startet mit 100 Prozent, jede weitere mit 0 Prozent.

### 4.6 Halbjahre

Neue Bestände beginnen am 1. August. In der Sek II laufen Q1 und Q3 bis einschließlich 31. Dezember. Q2 und Q4 beginnen am 1. Januar und enden am 31. Juli. In der Sek I bleibt der reguläre Wechsel am 1. Februar.

**Bestehende Daten umstellen.** Unter Einstellungen → Schuljahr und Zeiträume → Sek II die Schaltfläche **Sek-II-Standard einsetzen** wählen und die Zeiträume speichern. Vor einer Verschiebung zeigt die Anwendung die betroffenen Leistungen mit alter und neuer Zuordnung. Festgesetzte Ergebnisse bleiben erhalten und sollten fachlich geprüft werden. Auch beim Zusammenführen von Sicherungen werden abweichende Zuordnungen neu übernommener Leistungen vorab angezeigt. Eigene Kursstichtage bleiben erhalten. Ein geänderter gemeinsamer Schuljahresbeginn kann auch solche Kurse betreffen.

Die Anwendung verwaltet Halbjahre zentral getrennt fuer Sek I und Sek II. In den Einstellungen koennen Schuljahresbeginn, Ende von H1 und Start von H2 gesetzt werden. Der H2-Beginn ist die massgebliche Zuordnungsgrenze. Das H1-Ende ist informativ: Tage in einer Luecke zwischen H1-Ende und H2-Beginn bleiben H1; bei einer Ueberlappung hat H2 ab seinem Beginn Vorrang.

Der gespeicherte Halbjahrswert eines Leistungsnachweises hat das Format:

```text
YYYY-H1
YYYY-H2
```

Beispiele:

- `2025-H1`
- `2025-H2`

Fuer Sek II koennen die Halbjahre in der UI als Q-Phasen dargestellt werden, die interne Speicherung bleibt jedoch im H-Format.

Beim Anlegen und Bearbeiten einer Leistung muss das Datum zu einem Schuljahr mit vierstelligem Anfangsjahr gehören. Bei einem Schuljahresbeginn im August fällt der 11.03.1000 beispielsweise ins Jahr 999/1000. Die Anwendung weist ein solches Datum auch bei manueller Halbjahreswahl zurück. Der Entwurf bleibt zur Korrektur geöffnet. Die Prüfung verwendet die beim Speichern wirksamen Stichtage.

Vor der Einrichtung und vor jedem Speichern prüft V1 eine separate Kopie des JSON-Texts wie beim Neustart. Erst nach erfolgreicher Prüfung verschlüsselt die Anwendung den ursprünglichen Text. V2 behält seine weitergehende Inhaltsprüfung. Bei einem Fehler bleibt der bisherige Bestand unverändert.

Bei einem vollständigen V1-Bestand ohne offenes Speicherjournal kann nach erfolgreicher Passwortprüfung der Start an einer ungültigen Halbjahreszuordnung scheitern. **Verschlüsselten Originalbestand sichern** lädt dann die unveränderten Werte für Salt und Payload als `notenverwaltung_enc_v1` herunter. Die Anwendung bleibt gesperrt. Wähle genau diesen Download und gib das Passwort erneut ein.

Nur bei datierten automatischen Leistungen aktiver Kurse, deren gespeichertes Halbjahr exakt der früheren Berechnung mit den wirksamen Stichtagen entspricht, ist eine Reparatur möglich. Wähle jedes Datum ausdrücklich und prüfe das angezeigte Halbjahr. Die Anwendung ändert nur Datum und Halbjahr der betroffenen Leistungen an einer tiefen Kopie. Sie prüft die Rohdaten, die Migration einer weiteren Kopie und die erneut entschlüsselte Ausgabedatei. Bei einer mehrdeutigen Zuordnung, einem weiteren erkannten Defekt oder einem geänderten Browserbestand endet der Versuch ohne reparierte Datei.

Bewahre beide Dateien getrennt auf. Teste die reparierte Kopie in einem leeren, getrennten Browserprofil über **Import / Export → Backup wiederherstellen** ohne Merge-Modus und prüfe die Inhalte nach einem Neustart. Die Reparatur ersetzt den lokalen Bestand zu keinem Zeitpunkt.

Jede Leistung speichert die Herkunft ihrer Halbjahreszuordnung. Bei `termAssignment: "auto"` bestimmen das Leistungsdatum und die wirksamen Stichtage das Halbjahr. Bleibt das Datum beim Anlegen leer, speichert die Anwendung das dann aktuelle Halbjahr. Dieses bleibt beim Öffnen, bei einer Titeländerung und bei geänderten Stichtagen erhalten. Wird später ein Datum eingetragen, berechnet die Anwendung das Halbjahr anhand dieses Datums. Wird das Datum wieder entfernt, gilt das zuletzt gespeicherte Halbjahr. `termAssignment: "manual"` bezeichnet eine ausdrückliche Auswahl im Editor. Sie bleibt bei Neustart und Stichtagsänderungen erhalten. Archivierte Kurse behalten ihre gespeicherten Zuordnungen unabhängig von der Herkunft.

Vorhandene kanonische Halbjahre ohne Herkunftsmerkmal werden bei der Migration vorsichtig als `manual` uebernommen, weil ihre fruehere Entstehung nicht sicher feststellbar ist. Fehlt das Halbjahr, darf es nach den bestehenden Regeln abgeleitet und als `auto` markiert werden. Beim Import muss ein vorhandenes Leistungsdatum dafür unter den wirksamen Stichtagen ein darstellbares Schuljahr ergeben. Nur undatierte Leistungen erhalten ersatzweise das jüngste vorhandene oder das aktuelle Kurshalbjahr. Eindeutig korrigierbare Altwerte werden getrimmt und grossgeschrieben, zum Beispiel ` 2025-h2 ` zu `2025-H2`. Unbekannte Werte wie `2025-H3` gelten als Integritaetsfehler; die Anwendung loescht sie nicht und ordnet sie keinem vermuteten Halbjahr zu.

Die Jahresanteile der Stichtage werden als relative Offsets zum Schuljahresbeginn verwendet. Damit gelten dieselben konfigurierten Monats- und Tagesgrenzen auch in folgenden Schuljahren. Kursbezogene Monats-/Tagesgrenzen werden in das jeweils betroffene Schuljahresintervall eingeordnet. `resolveSchoolYearBoundaries` liefert dafuer die gemeinsame Grenze, die sowohl die Leistungszuordnung als auch den aktuellen Auswertungszeitraum versorgt.

### 4.7 Statistik

Die Statistikansicht nutzt `GradingLogic.computeCourseStatistics(course, state)`.

Berechnet werden:

- Anzahl auswertbarer Schueler:innen.
- Mittelwert.
- Median.
- Werteverteilung.

Fuer Sek I werden Verteilungsbereiche wie `1,0-1,9`, `2,0-2,9` usw. verwendet. Fuer Sek II werden Punktbereiche wie `0-4`, `5-9`, `10-12`, `13-15` verwendet.

### 4.8 Einstellungen

Die Einstellungen umfassen:

- Bewertungskategorien.
- Unterkategorien.
- Gewichtungsvorlagen.
- numerisches Notenmapping fuer Sek I.
- zentrale Halbjahreseinstellungen fuer Sek I und Sek II.
- Halbjahrsnamen.
- Verschluesselung.
- Session-Timeout.

Beim ersten Start werden Passwort und Code eingerichtet; erst die vollständige
Rückeingabe des gesicherten Codes bestätigt den neuen Schutz. Bestehende Bestände
ohne Code erhalten ein freiwilliges Nachrüstangebot. Unter **Einstellungen →
Sicherheit** sind außerdem **Code prüfen**, **Code ersetzen** und **Passwort ändern**
erreichbar. Passwortwechsel und Codeersatz erzeugen einen neuen Code. Die
[Kurzanleitung](docs/KURZANLEITUNG.md#erster-start-und-passwort) beschreibt die Schritte.

### 4.9 Import und Export

Die Import-/Export-Ansicht unterstuetzt:

- Wiederherstellen verschluesselter Backups.
- Import von Klartext-JSON.
- optionales Zusammenfuehren importierter Daten mit aktuellem Zustand.
- Export von Kursen und Klassen als CSV fuer den Import auf einem anderen Rechner.
- Export von Kursen und Klassen als echte `.xlsx`-Arbeitsmappe fuer Kolleg:innen ohne dieses Programm.
- Download einer CSV-Vorlage.
- CSV-Massenimport von Kurs- und Schuelerdaten.

Beim Import wird der Zustand ueber `DomainModel.ensureStateShape(...)` normalisiert.

JSON- und Backupimporte werden vor der Uebernahme strukturell und referenziell validiert. Dabei werden auch doppelte Einschreibungen derselben Schueler-ID innerhalb eines Kurses sowie doppelte Unterkategorie-IDs innerhalb eines Archiv-Snapshots abgelehnt. Die Anwendung baut zuerst einen getrennten Kandidaten-State auf und speichert ihn verschluesselt, bevor er zum aktiven Zustand wird. Der Ersetzen-Modus verlangt zwei Bestaetigungen und uebernimmt auch die gesicherten globalen Halbjahres-/Semestergrenzen und Bezeichnungen fuer Sek I und Sek II. Fehlt in einer aelteren Sicherung eine ganze Einstellungsgruppe oder darin der Eintrag einer Stufe, werden die entsprechenden lokalen Stufeneintraege soweit vorhanden ergaenzt. Beim Zusammenfuehren bleiben die lokal eingestellten globalen Zeitraeume und Bezeichnungen erhalten. Das Passwort oder der Code einer Backup-Datei dient nur zu deren Entschluesselung.
Ein normaler Import behält Passwort, Code und Generation des lokalen Bestands.
Die getrennte Funktion **Zugang wiederherstellen** richtet dagegen ein neues
Passwort und einen neuen bestätigten Code ein; eine Dateiwiederherstellung
übernimmt den vollständigen Dateiinhalt einschließlich seiner Einstellungen
und verlangt das ausdrückliche Ersetzen eines vorhandenen lokalen Bestands.

**Vor dem Zusammenführen.** Bewahre beide Sicherungen auf. Die Vorschau vergleicht bei übernommenen Daten die Zeiträume, Kategoriegewichte und verwendeten Sek-I-Rechenwerte. Die Anzeige liest sich von der Sicherung zum Ziel. Ein anderes Gewicht oder ein anderer Rechenwert kann den Durchschnitt ändern, obwohl die Einzelnoten gleich aussehen. Prüfe deshalb die lokalen Regeln und brich bei Unklarheiten ab. Lange Listen kannst du im Dialog durchscrollen.

Die Übernahme stoppt bei unvereinbaren Gewichten oder Zuordnungen verwendeter Unterkategorien. Auch eine leere Leistung ohne passende Unterkategorie kann die Berechnung eines ganzen Bereichs ändern. Prüfe in diesem Fall die Zuordnungen im genannten Zeitraum. Gleiche die Regeln fachlich ab oder trenne die betreffenden Unterkategorien und erstelle eine neue Sicherung. Wenn mehrere verwendete Kategorien auf dieselbe lokale Kategorie verweisen würden, prüfe Namen und Kennungen in beiden Beständen. Ein bloßes Umbenennen ändert eine vorhandene Kennung nicht. Hat sich der Bestand während der Vorschau geändert, prüfe den Import erneut.

Beim Zusammenführen bleiben die lokalen Personen- und Leistungs-IDs erhalten. Gleiche Namen oder Leistungstitel allein begründen keine gemeinsame Identität. Der wiederholte Import desselben Bestands fügt keine Kopien dieser Personen, Kurse oder Leistungen hinzu. Bei Konflikten bleiben lokale Noten und Leistungsmetadaten erhalten. Vorschau und Abschlussmeldung weisen Konflikte bei den Metadaten getrennt von Notenkonflikten aus.

**Kurse auf zwei Geräten.** Hat ein Kurs keine externe Kennung, überträgt der CSV-Export seine interne ID als `KursID`. Das zweite Gerät speichert sie als Importschlüssel. Beim Zusammenführen einer Sicherung erkennt die Anwendung diese Zuordnung in beiden Richtungen, wenn Schuljahr, Notenschema und Archivstatus übereinstimmen. Bei identischen internen IDs müssen Schuljahr und Notenschema übereinstimmen. Lokale Archive bleiben geschützt. Verweisen die Kennungen eines Kurses auf mehrere Zielkurse oder beanspruchen zwei eingehende Kurse denselben Zielkurs, stoppt die Übernahme vor dem Speichern. Das gilt auch, wenn eine vorhandene Leistungs-ID auf einen anderen Zielkurs verweist.

Kategorien, Unterkategorien und Gewichtungsvorlagen werden auf die passenden lokalen Eintraege abgebildet; dafuer koennen deren Verweise angepasst werden. Fuegt ein Merge einer gleichnamigen lokalen Kategorie erstmals Unterkategorien hinzu, bleiben bereits vorhandene unzugeordnete Leistungen durch den flachen Sicherheitsrueckfall vollstaendig in der Berechnung. Erst eine vollstaendige Zuordnung mit gueltigen positiven Gewichten aktiviert die hierarchische Berechnung. Bereits lokal archivierte Kurse sind historisch unveraenderlich: abweichende eingehende Einschreibungen, Leistungen und Scores fuer diese Kurse werden uebersprungen und als Archivkonflikte gemeldet; eine identische Wiederholung ist kein Konflikt. Auch Festsetzungen bleiben lokal erhalten: abweichende Werte einer vorhandenen Festsetzung zaehlen als Festsetzungskonflikt, verworfene neue Festsetzungen als Archivkonflikt. Ein noch nicht vorhandener eingehender Archivkurs wird als vollstaendige historische Einheit uebernommen. Seine Leistungskategorien bleiben auf den mitgefuehrten Archivsnapshot bezogen; zugeordnete Personen- und Kursverweise werden konsistent angepasst.

Bei CSV-Dateien mit separater Stammklasse (13 oder 14 Spalten) wird eine leere Kursklasse ohne Kurs-ID nur mit ebenfalls leerer Kursklasse abgeglichen. Prüfe ältere Zuordnungen bei Bedarf von Hand.

Der Kurs-/Klassenexport ist fuer Situationen gedacht, in denen Kurse oder Klassen im laufenden Schuljahr abgegeben, getauscht oder an Kolleg:innen uebergeben werden. Im Exportbereich kann entweder ein einzelner Kurs oder der gesamte Kursbestand ausgewaehlt werden.

Die CSV-Variante nutzt das bestehende Importformat mit den Kurs-, Personen- und Sek-II-Spalten. Neue Exporte enthalten rechts nach `Stammklasse` die 14. Spalte `CSV-Schutz`. Sie markiert ausschliesslich Apostrophe, die der Export zum Schutz vor Tabellenkalkulationsformeln hinzugefuegt hat. Beim Re-Import entfernt die Anwendung nur solche eindeutig markierten Schutzzeichen; ein echtes fuehrendes Apostroph bleibt Bestandteil des Namens. Die CSV uebertraegt Kurs- und Schuelerzuordnungen und ist deshalb fuer die Weiterarbeit mit dieser Notenverwaltung auf einem anderen Rechner geeignet. Einzelne Leistungsnoten werden bewusst nicht gespeichert. Aeltere Dateien mit 8 bis 13 Spalten bleiben importierbar; aeltere Programmversionen koennen das neue 14-spaltige Format nicht lesen.

Die Excel-Variante erzeugt eine echte XLSX-Arbeitsmappe mit einem Arbeitsblatt je ausgewähltem Kurs. Sie ist fuer Kolleg:innen gedacht, die nicht mit dem Programm arbeiten. Sie bildet die Notenuebersicht pro Kurs nach: Schueler:innen stehen in Zeilen, Leistungen in Spalten, Kategorien gruppieren die Leistungs-Spalten und Durchschnittswerte stehen rechts. Zahlen werden als Zahlen, Namen und andere Texte ausdrücklich als Text gespeichert; Notentendenzen wie `2+` bleiben als solche lesbar. Halbjahre werden anhand des Kursschemas und der wirksamen `halfYearNames` bezeichnet: Sek I verwendet standardmaessig H1/H2, die Oberstufe die zum Kurskontext passenden Q-Abschnitte. Bei archivierten Kursen gelten die Namen aus `archiveSnapshot`, sodass historische Bezeichnungen erhalten bleiben. Reine Import- oder Personaldaten wie Schueler-ID, Geburtstag und Stammklasse werden dort bewusst nicht ausgegeben.

### 4.10 Backup

Im Header gibt es den Button `Backup speichern`. Er erstellt ein verschluesseltes Backup des gesamten States.

Vor Verschlüsselung und Download werden offene Editoren abgeschlossen und
bestätigte Änderungen gespeichert. Eine ungültige Eingabe, ein Speicherfehler
oder ein Sitzungswechsel verhindert den Download. Die Erfolgsmeldung bestätigt
nur dessen Start; eine kontrollierte Wiederherstellung prüft die Datei.

Das Backup setzt eine entsperrte aktive Sitzung voraus. Es verschlüsselt den
aktuell vollständig erfassten Snapshot mit dem aktiven lokalen Schutz. Bei V2
öffnen das zugehörige Passwort oder der zugehörige Code die Datei; ohne aktive
Sitzung wird kein Backup erstellt. Der Downloadname folgt dem Muster:

```text
notenverwaltung_backup_YYYY-MM-DDTHH-MM-SS.enc.json
```

Der bereits verschluesselte Inhalt wird als `Blob` ueber eine temporaere
Objekt-URL heruntergeladen. Die Anwendung entfernt das Download-Element und
gibt die Objekt-URL nach dem gestarteten Download auch im Fehlerfall wieder
frei. Eine speicherintensive Einbettung des gesamten Backups in eine
`data:`-URL findet nicht statt.

### 4.11 Klausuren & Gutachten

#### Eine schriftliche Leistung korrigieren

1. In der Notentabelle am Spaltenkopf oder in der Leistungsliste **Gutachten** wählen. Der Dialog öffnet den Bogen der gewählten Leistung. Beim Anlegen, Bearbeiten oder Löschen einer Leistung und beim Ändern der Spaltenfolge bleiben beide Schaltflächen und der Reiter **Klausuren & Gutachten** deaktiviert, bis die Tabelle aktualisiert ist oder die Speicherung fehlschlägt. Im Reiter **Klausuren & Gutachten** lassen sich Kurs und Leistung frei wählen. Dort steht auch der Schnellrechner bereit. Die Schaltfläche in der Tabelle erscheint nur bei aktiven schriftlichen Kategorien. In Sek II gilt die zugeordnete schriftliche Kategorie. In Sek I erkennt die App zusätzlich die Namen „Schriftlich“, „Schriftliche Leistungen“, „Klassenarbeit“, „Klassenarbeiten“, „Klausur“ und „Klausuren“.
2. Bei einer neuen Leistung steht die erste Aufgabe sofort bereit. Titel und maximale Bewertungseinheiten (BE) eingeben. Enter im letzten BE-Feld ergänzt eine weitere Aufgabe. Bei Teilaufgaben nur die Einzelzeilen eintragen, damit jede BE genau einmal zählt. Für alle Personen gilt derselbe Bogen, auch beim Nachschreiben. Mit **Einrichtung übernehmen** starten. Beim eigenen Schema fasst **Schema bestätigen und starten** die Prüfung von Schlüssel und Gewichtung mit dem Start zusammen.
3. In der **Kursübersicht** alle Aufgaben oder eine einzelne Spalte bearbeiten. Wenn du im Gutachtendialog die im Reiter gefilterte Aufgabe entfernst, zeigt der Reiter bei der Rückkehr **Alle Aufgaben**. Bleibt die Aufgabe im Bogen, bleibt auch ihr Filter aktiv. Die Personenauswahl für Übernahme und Sammeldruck bleibt in beiden Fällen erhalten. Enter geht zur nächsten Person, Umschalt+Enter zurück. Die Farbe jeder Eingabe folgt dem erreichten Anteil gemäß gewähltem Schlüssel. Der Prozentwert steht am Feld. Leer bleibt offen, eingegebene 0 BE sind bewertet.
4. Über den Namen zur **Einzelkorrektur** wechseln. Dort lassen sich die Sprachnote, ein Kommentar und in Sek II optional Rückmeldungen zu Normen, Ausdruck und Aufbau sowie äußerer Form eintragen. Die Matrix dient der Orientierung. Die Lehrkraft vergibt die Sprachnote selbst und entscheidet je Person, ob die ausgewählten Texte mitgedruckt werden.
5. Die Eingaben werden im Bogen automatisch gespeichert. **Note übernehmen** trägt eine neue Einzelnote direkt in die Tabelle ein. **Übernehmen und weiter** öffnet danach die nächste Person. Beim Ersetzen einer vorhandenen Note und bei der Sammelübernahme erscheint eine gemeinsame Vorschau. Die Anwendung überspringt unveränderte Stände, unvollständige Arbeiten, Abmeldungen, Abwesenheiten und persönlich nicht vorgesehene Klausuren. Spätere Änderungen am Bogen wirken erst nach erneuter Übernahme auf die Kursnote.
6. Im Einzelgutachten lassen sich auch Entwürfe drucken. Die Auswahl in der Kursübersicht gilt für Übernahme und Sammeldruck. Ohne Markierung wird der gesamte Kurs geprüft. Bei gleichen Drucknamen zeigt die Anwendung vorab die Zuordnung zu Bogennummern. Notiere sie vertraulich für diesen Ausdruck. Der Sammeldruck enthält bestätigte, weiterhin passende Noten und beginnt für jede Person eine neue Seite. Beide Druckwege verwenden den aktuellen Kommentar und die aktuell zum Druck freigegebenen Sprachtexte. **Letzten bestätigten Stand drucken** verwendet die bei der letzten Übernahme gespeicherte Rückmeldung. Eine erneute Übernahme aktualisiert diesen Stand auch dann, wenn sich nur der Kommentar geändert hat. Vollständige verschlüsselte Sicherungen enthalten die Korrekturen und Rückmeldungen. Gedruckte oder als PDF gespeicherte Gutachten separat schützen.

Übernimm eine geänderte Auswahl im Sprachdialog ausdrücklich oder verwirf sie. Die automatische Sperre bleibt auch bei offenem Dialog aktiv. Bei ungültigen BE erscheint das Ergebnis erst wieder nach der Korrektur.

**Fortschritt im Kurs** zeigt die vollständigen Korrekturen und die weiterhin passenden übernommenen Noten. Auch bei einer Teilauswahl zählen alle bewertbaren Arbeiten einschließlich 0 BE und 0 NP. Fehlende, entschuldigte, abgemeldete und für diese Leistung nicht vorgesehene Personen zählen nicht mit. Änderungen an der Rückmeldung lassen den Notenstand unverändert. **Nächste offene Arbeit** springt zur nächsten Arbeit mit fehlenden Pflichtangaben und sucht am Kursende von vorn weiter.

**Bedienhilfe** lässt sich im Kopf des Bogens je Browser einstellen. Bei **Hinweise mit Puls** wird die nächste mögliche Aktion nach einer Eingabe zweimal kurz farbig hervorgehoben. Bei reduzierter oder ausgeschalteter Bewegung entfällt der Puls. **Nur Hinweise** zeigt die Texte ohne Bewegung. **Hilfe aus** blendet diese Texte aus. Pflichtfelder, Speicherstatus und Fehlermeldungen bleiben sichtbar.

Blau kennzeichnet Navigation und Einrichtung, Grün die Notenübernahme und Violett die Sprachmatrix und den Druck. Orange markiert offene Angaben. Rot steht für Fehler, Entfernen und Verwerfen. Die Farben der erreichten BE zeigen weiterhin die Leistung an. In Sek I mit Sprachanteil setzt bereits die Auswahl die Endnote im Bogen fest. Ändert sich die Bewertungsgrundlage, prüfe die Endnote erneut.

Mit **Schließen** oder **Escape** kehrst du zur gefilterten Notentabelle zurück. Aufgeklappte Halbjahre bleiben offen, eingeklappte bleiben geschlossen. Die Tabelle stellt die Scrollposition wieder her und setzt den Fokus zurück auf die Schaltfläche **Gutachten** am Spaltenkopf oder in der Leistungsliste.

Ein offener Unterdialog schließt zuerst. Auch wenn du **Escape** mehrfach drückst, bleibt der Bogen während des Speicherns und bei offenen Eingaben sichtbar. Eine Sitzungssperre schließt den Dialog sofort.

Übernimm eine geänderte Einrichtung oder verwirf sie. Korrigiere ungültige Eingaben vor dem Schließen. Bei einem Speicherfehler bleibt der Entwurf sichtbar. Wähle **Erneut versuchen**. **Ungespeicherte Änderungen verwerfen** verwirft nach Bestätigung nur die noch ungespeicherten Bearbeitungen des Bogens.

**Bereits angelegte Bögen** bleiben im Reiter **Klausuren & Gutachten** auch nach einer Änderung der Kategorie erreichbar. Dort kannst du sie weiter bearbeiten. Für die Übernahme der Note muss die Leistung wieder einer aktiven schriftlichen Kategorie zugeordnet sein.

**Gutachten drucken.** Einzelgutachten, Sammeldruck und Nachdruck verwenden den aktuell gespeicherten Schulnamen und das Logo aus **Einstellungen → Schule und Logo**. Bei der Auswahl „Logo aus Programmordner verwenden“ wird nur die Datei `Logo.png` verwendet. Fehlt sie oder ist das Logo ausgeschaltet, erscheint das Gutachten ohne Bild. Auch beim Nachdruck stammen Name und Logo der Schule aus dem heutigen Schulprofil. Die Bewertung stammt aus dem bestätigten Stand.

Die Balken zeigen den erreichten Anteil je Aufgabe. Ein ≈ kennzeichnet gerundete Prozentangaben. Für die Note gelten die ungerundeten Anteile. Offene Aufgaben bleiben erkennbar. Jedes Gutachten beginnt auf einer neuen A4-Seite. Bei längeren Rückmeldungen wiederholt die Druckansicht den Kopf zur Zuordnung der Folgeseiten.

#### Bewertungsprofile

Für Biologie, Chemie und Physik der Sek II schlägt die Anwendung bei entsprechendem Fachnamen und bekannter Q-Phase ab Q1 das Berliner Profil vor. Die Mindestgrenzen gelten für den ungerundeten Anteil der insgesamt erreichten ganzen BE. Fachnotenpunkte zählen zu 90 %, die eigene Sprachnote zu 10 %. Die gewichtete Summe wird ab 0,5 aufgerundet. Bei 0 Fachnotenpunkten ist höchstens 1 Gesamtpunkt möglich. Diese Gewichtung gilt innerhalb der Klausur.

Über **Eigenes Schema anpassen** lassen sich Grenzen, Sprachanteil, BE-Schritte und in Sek II Rundung und Begrenzung ändern. Bei 0 % Sprache bleiben frühere Eingaben erhalten und entfallen in Rechnung und aktuellem Ausdruck. Bei kompatiblen Eingaben lässt sich das Berliner Profil wiederherstellen. Vor Abweichungen die geltenden Fachvorgaben prüfen. Spätestens ab Q3 sind die Abiturmaßstäbe zu beachten. Grundlagen sind die [Berliner AV Prüfungen](https://www.berlin.de/sen/bildung/schule/rechtsvorschriften/av-pruefungen.pdf) und der [Fachbrief Naturwissenschaften Nr. 6, S. 11–15](https://bildungsserver.berlin-brandenburg.de/fileadmin/bbb/unterricht/fachbriefe_berlin/naturwissenschaften/Fachbrief_Naturwissenschaften_06.pdf#page=11).

In Sek I den schulinternen Schlüssel prüfen. Ohne Sprachanteil ergibt das Fachzeichen die Note. Mit Sprachanteil berechnet die Anwendung den gewichteten Wert aus der Kurszuordnung. Anschließend das passende Endzeichen ausdrücklich festsetzen.

#### Unabhängiger Schnellrechner

Der Schnellrechner unter der verknüpften Korrektur erzeugt zwei Arten von Tabellen.

- Sek I: fein abgestufte Noten `1+` bis `6`.
- Sek II: Oberstufenpunkte `15` bis `0`.

In beiden Stufen muss die Maximalpunktzahl eine ganze Zahl von 1 bis 10.000 sein. Die Tabelle enthält eine Zeile je erreichbarer ganzer Punktzahl. Der CSV-Export verwendet dieselbe Maximalpunktzahl.

Die Sek-I-Prozentprofile sind ausdruecklich schulinterne Beispiele und kein amtlicher Berliner Standardschluessel. `1+` bleibt als eigene Stufe enthalten.

Fuer Sek II ist der Schluessel `95/90/85/80/75/70/65/60/55/50/45/40/33/27/20/0` als separates Preset `Abiturpruefung Berlin 2024-2029 (AV Pruefungen)` benannt. Er gilt fuer die Abiturpruefung und nicht allgemein fuer normale Oberstufenklausuren. Ein benutzerdefiniertes Fachkonferenzprofil bleibt moeglich.

Vor Berechnung und Export werden alle editierbaren Prozentgrenzen streng geprueft: jeder Wert muss zwischen 0 und 100 liegen, und die Grenzen muessen in Noten- bzw. Punktereihenfolge streng monoton fallen. Doppelte oder nicht monotone Grenzen werden mit einer verstaendlichen Fehlermeldung abgelehnt. Die generierten Tabellen koennen als CSV heruntergeladen werden; eine allgemeine Rundungsregel wird nicht angewendet.

## 5. Datenmodell

Der gesamte Zustand der Anwendung liegt in einem State-Objekt:

```js
{
  version: 1,
  students: [],
  courses: [],
  assessments: [],
  settings: {}
}
```

### `state.version`

Versionsnummer des gespeicherten Datenformats. Aktuell wird `1` verwendet.

Die sichtbare Programmversion wird getrennt davon über `APP_RELEASE` in `Notenverwaltung.html` verwaltet. Eine neue Programmversion erfordert daher nicht automatisch eine Migration der gespeicherten Daten.

### `state.students`

Liste globaler Schuelerobjekte.

```js
{
  id: "stu_...",
  lastName: "",
  firstName: "",
  birthDate: null,
  homeClass: ""
}
```

### `state.courses`

Liste der Kurse.

```js
{
  id: "course_...",
  name: "",
  subject: "",
  classLabel: "",
  schemaMode: "grades",
  weightTemplateId: null,
  includePrevTermGrades: false,
  termCutoffs: null,
  showAttendance: true,
  archivedAt: null,
  archiveReason: null,
  archiveRetentionUntil: null,
  archiveNote: null,
  schoolYearStartYear: null,
  carriedForwardFromCourseId: null,
  archiveSnapshot: null,
  importKey: null,
  enrollments: []
}
```

### `enrollment`

Kursinterne Zuordnung eines Schuelers oder einer Schuelerin.

```js
{
  studentId: "stu_...",
  subgroup: null,
  homeClassAtEnrollment: null
}
```

### `state.assessments`

Flache Liste aller Leistungsnachweise.

```js
{
  id: "asm_...",
  courseId: "course_...",
  categoryId: "cat_...",
  subcategoryId: null,
  title: "",
  date: null,
  term: null,
  maxPoints: null,
  weight: 1,
  visible: true,
  scores: {}
}
```

### `scoreEntry`

Ein einzelner Leistungswert pro Schueler:in.

```js
{
  valueRaw: null,
  status: "valid",
  valueNumeric: null
}
```

### `state.settings`

Zentrale Einstellungen.

```js
{
  gradeMapping: {},
  categories: [],
  weightTemplates: [],
  halfYearSettings: {},
  halfYearNames: {},
  termCutoffs: {}
}
```

### Kategorien

```js
{
  id: "cat_...",
  name: "",
  part: "AT",
  active: true,
  subcategories: []
}
```

Unterkategorien werden als Objekte mit ID, Name und Prozentgewicht gespeichert.

### Gewichtungsvorlagen

```js
{
  id: "wt_...",
  name: "",
  items: [
    {
      categoryId: "cat_...",
      weightPercent: 50
    }
  ]
}
```

### Halbjahrsfelder

Die zentralen Halbjahreseinstellungen enthalten unter anderem:

- `schoolYearStartYear`
- `schoolYearStartMonth`
- `schoolYearStartDay`
- `h1EndYear`
- `h1EndMonth`
- `h1EndDay`
- `h2StartYear`
- `h2StartMonth`
- `h2StartDay`

Diese Werte existieren getrennt fuer:

- `settings.halfYearSettings.seckI`
- `settings.halfYearSettings.seckII`

Die gespeicherten Jahreswerte beschreiben den Offset zum konfigurierten Schuljahresbeginn und werden fuer das jeweils betrachtete Schuljahr verschoben. Ein Kurs kann mit `termCutoffs` eigene Monats-/Tageswerte fuer H1-Ende und H2-Beginn hinterlegen; auch dort entscheidet allein der H2-Beginn ueber den Wechsel zu H2.

## 6. Speicherlogik und Datenschutz

### Lokale Speicherung

Die Anwendung speichert Daten lokal im Browserprofil. Das bedeutet:

- Daten verlassen die Anwendung nicht automatisch.
- Es gibt keine Server-Synchronisierung durch die App.
- Browserprofil-Synchronisierung oder Cloud-Backup des Betriebssystems kann lokale Daten dennoch extern sichern.
- Ein anderer Browser oder ein anderes Browserprofil hat einen eigenen Datenbestand.

Innerhalb desselben Browser-Speicherbereichs hält ein bearbeitendes Fenster die
exklusive Sitzungsberechtigung. Ein zweites Fenster lädt erst nach Freigabe und
bewusstem Wiederholversuch den aktuellen Stand. Vor Passwortabfrage und
produktiven Schreibvorgängen wird die Berechtigung geprüft; erkannte fremde
Änderungen stoppen den aktuellen Vorgang. Alte Programmfassungen beachten die
neue Sperre nicht. Deshalb vor dem Update alle alten Fenster schließen.
Ein anderer Öffnungspfad kann einen getrennten Speicherbereich verwenden;
der Pfad allein beweist eine solche Trennung nicht.

Produktive UI-Aenderungen werden als Auftraege in derselben UI-Warteschlange
ausgefuehrt. Erst am Kopf dieser Warteschlange entsteht ein Kandidat aus dem
zuletzt bestaetigten Zustand. Der Auftrag uebernimmt IDs und kopierte Eingaben;
er loest Kurse, Personen und Leistungen im aktuellen Kandidaten erneut auf.
Erst nach erfolgreichem verschluesseltem Speichern wird dieser Kandidat zum
bestaetigten Zustand. Ein fehlgeschlagener Save laesst den bestaetigten Bestand
unveraendert; Formulare behalten ihre Bearbeitung fuer einen erneuten Versuch.
Eine Groessenbegrenzung fuer Logodateien ersetzt keine Pruefung auf Speicherfehler.

Sperren und Bestandswechsel machen alte UI-Auftraege, laufende Dateiimporte und
noch offene Passwortabfragen ungueltig. Reset, vollstaendiger Import-Ersatz und
Passwortwechsel laufen exklusiv in derselben UI-Warteschlange. Falls ein frueherer
Save schon geschrieben, seine UI-Bestaetigung aber noch nicht geliefert hat,
gleichen die exklusiven Ablaeufe den RAM-Zustand vor der Queuefreigabe mit dem
tatsaechlich gespeicherten Bestand ab. Das gilt auch bei einem fehlgeschlagenen
Bestands- oder Passwortwechsel. Dazu liest
`Storage.loadCurrentSessionState()` innerhalb der vorhandenen Storage-FIFO;
der Lesevorgang fragt kein Passwort ab, stellt keine Sitzung wieder her und
bricht bei einer zwischenzeitlichen Sperre ab.

### Verschlüsselung und Wiederherstellung ab 1.7.0

Neue Einrichtungen und freiwillig nachgerüstete Bestände verwenden ein
selbstenthaltendes V2-Envelope aus src/infrastructure/recovery-envelope.js:

- Datenverschlüsselung mit zufälligem AES-256-GCM-Datenschlüssel, 128-Bit-Tag
  und jeweils frischem 12-Byte-IV.
- Getrennte Schlüsselhüllen über Passwort und Wiederherstellungscode.
  Passwortableitung: PBKDF2-SHA256 mit 600000 Iterationen und 16-Byte-Salt.
- Der Code entsteht aus 256 Zufallsbits, wird mit Prüfsumme als Base32 in
  Vierergruppen mit Präfix NV2- angezeigt und nur während Einrichtung oder
  Erneuerung ausgegeben. Er ist ein gleichwertiger geheimer Zugang.
- Format, Kennungen, Generation, beide Hüllen und Sicherungszeitpunkt sind
  authentifiziert. In der aktiven V2-Sitzung hält Storage eine private
  Schlüsselsitzung; Passwort und Code werden nicht dauerhaft im Klartext gespeichert.

Passwörter benötigen mindestens sechs Zeichen. Ein neuer Schutz wird zunächst
nur vorbereitet. Erst die vollständige Rückeingabe des gesicherten Codes erlaubt
die Speicherung. Passwortwechsel, Codeersatz und Wiederherstellung erneuern
Datenschlüssel, Code und Generation. Lokale Wiederherstellung und
Dateiwiederherstellung sind ohne das bisherige Passwort erreichbar, sofern der
passende Code bereits eingerichtet wurde. Sind Passwort und Code verloren,
gibt es keinen Reset, kein Masterpasswort und keinen Support-Zugang.
Ein gesperrter V1-Altbestand ohne Code kann nicht nachträglich geöffnet werden.

Sitzungs-, Besitzer-, Snapshot- und Generationsprüfungen schützen die Übergänge
auch über asynchrone Arbeitsschritte hinweg. Journal, Rücklesen über beide
Zugänge und eine verschlüsselte Migrationskopie sichern bestätigte Änderungen.
Sperren, Abbruch oder Besitzerverlust verwerfen Vorbereitungen und Codeansichten.
Eine nicht bestätigte Speicherung ist kein Erfolg; vorhandene Sicherungen
aufbewahren und den lesbaren Bestand nach erneutem Öffnen kontrollieren.
Technische Fehlerprüfungen belegen keine physische Crash-Durabilität auf jedem Gerät.

Bestehende V1-Bestände ohne Code bleiben nutzbar. Ihre historische Kryptografie
(AES-256-GCM, PBKDF2-SHA256 mit 200000 Iterationen, 16-Byte-Salt und 12-Byte-IV)
und Passwortverarbeitung werden nicht still verändert. Ein bewusstes Nachrüsten
stellt auf V2 um und erhält eine verschlüsselte Alt-Kopie zum Download.
**V2-Bestände und V2-Backups benötigen Version 1.7.0 oder neuer.** Alte Dateien
ändern sich dadurch nicht und behalten ihre damaligen Zugangsdaten.

### Backup-Formate

Die Dateiendung .enc.json allein bestimmt nicht das Format. Die Anwendung
unterscheidet die folgenden Formate; unbekannte verschlüsselte Formate werden
abgelehnt und bei Fehlern nicht als Klartext interpretiert.

| Format | Verwendung | Zugang / Portabilität |
| --- | --- | --- |
| V2: notenverwaltung_envelope, version: 2 | Lokaler Bestand und UI-Backups mit Codezugang | Passwort oder passender Code; selbstenthaltend, benötigt 1.7.0 oder neuer |
| V1: notenverwaltung_enc_v1 mit salt und payload | Strukturierte Sicherungen einschließlich Original und reparierter Kopie | Passwort des V1-Bestands und Salt in der Datei |
| V1 Raw: salt:iv:ciphertext | UI-Backups aus Beständen ohne Code | Damaliges Passwort; eigenständig portabel |
| Altes Raw: iv:ciphertext | Historische Sicherungen | Damaliges Passwort und passender lokaler Salt erforderlich |

Header- und Archivbackup verwenden den aktuellen lokalen Schutz. Der Header
sichert den vollständigen Bestand; ein Archivexport enthält den betreffenden
Kurs, Leistungen, referenzierte Personen und Einstellungen. Ein Backup aus einem
V2-Bestand enthält die passenden Zugangshüllen und einen frisch verschlüsselten
Snapshot mit aktualisierter Sicherungszeit.

Ein einzeln exportierter Folgekurs lässt sich auch ohne seinen Vorgänger einlesen. Beim Zusammenführen mit einem Bestand, der den Vorgänger enthält, bleibt die Verbindung erhalten. Ältere Einzelarchive erkennt die Anwendung an ihrem ursprünglichen Dateinamen. Für umbenannte Dateien aktiviere vor der Dateiauswahl **Umbenanntes Einzelarchiv einer älteren Version importieren**.

Normaler Import validiert die Quelle, baut einen Kandidaten und speichert ihn
mit dem bestehenden lokalen Passwort und gegebenenfalls Code. Die Quellzugänge
ersetzen den lokalen Schutz nicht. **Vollständig ersetzen** übernimmt auch die
gesicherten globalen Halbjahres-/Semestergrenzen und Bezeichnungen für Sek I
und Sek II. Fehlt in einer älteren Sicherung eine ganze Einstellungsgruppe
oder darin der Eintrag einer Stufe, werden die entsprechenden lokalen
Stufeneinträge soweit vorhanden ergänzt. **Zusammenführen** behält die lokal
eingestellten globalen Zeiträume und Bezeichnungen bei. **Zugang wiederherstellen** ist ein eigener
Ablauf mit neuem Passwort und Code und übernimmt bei einer Dateiquelle den
vollständigen Dateiinhalt einschließlich seiner Einstellungen.

Die verschlüsselte Alt-Kopie einer Migration und frühere Backups bleiben
unverändert. Nach Nachrüstung, Passwortwechsel, Codeersatz oder Wiederherstellung
immer ein neues Backup erstellen und Code und Sicherung getrennt verwahren.
Vor einem Update alle Fenster der alten Fassung schließen. Ein anderer Browser,
ein anderes Profil oder ein anderer Öffnungspfad kann einen getrennten Bestand
zeigen; die HTML-Datei enthält keine Noten. Für einen Umzug ein portables Backup
verwenden und im Zielbrowser kontrolliert wiederherstellen.

## 7. Importformate

### CSV-Massenimport

Der CSV-Import erwartet eine Kopfzeile mit Semikolon-Trennung:

```text
KursID;Kurs;Fach;Klasse;SchuelerID;Nachname;Vorname;Geburtstag;Schema;Kursart;Qualifikationsabschnitt;3. Pruefungsfach schriftlich;Stammklasse;CSV-Schutz
```

Die Kopfzeile muss in Inhalt und Reihenfolge exakt einem unterstuetzten Praefix mit 8 bis 13 Spalten oder dem neuen 14-spaltigen Format entsprechen. Der Parser unterstuetzt gequotete Felder, verdoppelte Anfuehrungszeichen, Semikolons und Zeilenumbrueche innerhalb gequoteter Felder. Datumswerte werden kalendarisch geprueft; unmoegliche Daten brechen den Import ab. Der Import arbeitet auf einem getrennten Kandidaten-State und aktiviert ihn erst nach erfolgreicher verschluesselter Speicherung. Fehlerdialoge, Zwischenablage und Fehlerdownloads enthalten aus Datenschutzgruenden ausschliesslich Zeilennummern und datensparsame Fehlerbeschreibungen. Rohe CSV-Zeilen, Namen, IDs, Geburtsdaten und auch der eingegebene ungueltige Datumswert werden dort weder angezeigt noch ausgegeben; dies gilt fuer fatale und nichtfatale Fehler.

Dateien werden zuerst streng als UTF-8 gelesen. Ungueltige Bytefolgen werden nicht durch Ersatzzeichen in Namen uebernommen. Die Importansicht bietet stattdessen bewusst **Als Windows-1252 erneut lesen** an und zeigt das so decodierte Ergebnis zunaechst als Vorschau. Erst **CSV-Vorschau uebernehmen** startet den normalen Import; **Abbrechen** verwirft Bytes und Vorschau. Ein korrekt in UTF-8 gespeichertes `�` bleibt ein normales Zeichen und loest keinen Zeichensatzwechsel aus.

Spalten:

- `KursID`: optionale stabile externe Kurskennung.
- `Kurs`: Kursname.
- `Fach`: Fachbezeichnung.
- `Klasse`: gemeinsame Kurs- oder Gruppenbezeichnung; bleibt bei gemischten Kursen ohne solche Bezeichnung leer.
- `SchuelerID`: optionale stabile externe Schuelerkennung.
- `Nachname`: Nachname.
- `Vorname`: Vorname.
- `Geburtstag`: Geburtsdatum.
- `Schema`, `Kursart`, `Qualifikationsabschnitt`, `3. Pruefungsfach schriftlich`: optionale Sek-II-Angaben.
- `Stammklasse`: persoenliche Stammklasse der jeweiligen Person. Diese Spalte steht in neuen Exporten rechts hinter den Sek-II-Angaben.
- `CSV-Schutz`: bei neuen eigenen Exporten `nv1:<Hexmaske>`; die Bits markieren nur automatisch ergaenzte Schutzapostrophe in den ersten 13 Feldern.

Die alten Kopfzeilen mit 8 bis 13 Spalten bleiben gueltig. In diesen
Legacy-Dateien wird `Klasse` aus Kompatibilitaetsgruenden weiterhin zugleich
als Stammklasse der Person ausgewertet, wenn die eigene Stammklassenspalte fehlt.
Das 13-spaltige Format trennt Kursmerkmal und persoenliche Stammklasse; das
14-spaltige Format ergaenzt die beweissichere Kennzeichnung von Schutzapostrophen.

Zuordnungslogik:

- Kurse werden bevorzugt über `KursID` bzw. `importKey` erkannt. Fehlen Kursname, Fach, Kursklasse oder Angaben zum Kurskontext, ergänzt die Anwendung eindeutige Angaben aus den ausgewählten Zeilen derselben `KursID`. Die persönliche Stammklasse und das schriftliche Prüfungsfach bleiben an die jeweilige Person gebunden.
- Beim Ergänzen und Vergleichen des Fachs spielt die Groß- und Kleinschreibung keine Rolle. Für einen neuen Kurs übernimmt die Anwendung die erste angegebene Schreibweise aus den ausgewählten Zeilen. Verschiedene Fächer wie `Bio` und `Chemie` für dieselbe `KursID` führen zum Abbruch.
- Ohne KursID wird anhand von Kursname und Fach zugeordnet.
- Eine bekannte Schülerkennung ordnet die Zeile der vorhandenen Person zu. Eine neue Kennung kann über Namen und Geburtsdatum mit einer eindeutig passenden Person ohne externe Kennung verbunden werden. Verschiedene Kennungen unterscheiden auch gleichnamige Personen. Mehrdeutige Zuordnungen erscheinen in der Importvorschau. Der CSV-Export übernimmt die externe Kennung, sofern vorhanden.
- Fehlen bei einer `SchuelerID` beide Namen, erscheint eine Warnung an der betroffenen Zeile. **Trotz Fehler übernehmen (mit Warnung)** ermöglicht die Anmeldung, wenn die ID lokal bekannt ist oder die übrigen ausgewählten Zeilen derselben ID die Person eindeutig bestimmen. Die Reihenfolge spielt dabei keine Rolle. Bleibt die ID unbekannt und fehlen weiterhin beide Namen, weist der Import auf die ausfallende Anmeldung hin. Ein Geburtsdatum allein genügt nicht für die Zuordnung. Ohne Schülerkennung und Namen bleibt eine reine Kurszeile erhalten. Widersprüchliche Identitätsangaben zur selben ID brechen den Import ab.
- Fehlt bei derselben Schülerkennung in mindestens einer ausgewählten Zeile ein Vor- oder Nachname, übernimmt der Import für eine neue Person nur eine eindeutige Stammklasse. Nennen verschiedene Kurse unterschiedliche Klassen, bleibt die persönliche Stammklasse leer. Jede Anmeldung behält die Klasse ihrer Kurszeile. Bei wiederholten Angaben für dieselbe Anmeldung lässt sich ein leeres Feld ergänzen. Zwei unterschiedliche Stammklassen für dieselbe Anmeldung brechen den Import ab. Bestehende persönliche Stammklassen bleiben unverändert.
- Doppelte Zeilen und fehlerhafte Zeilen werden gesammelt und in Dialogen gemeldet.
- Bei fatalen Fehlern wird der Import abgebrochen und der vorherige Zustand wiederhergestellt.
- Ändert die Spalte `3. Pruefungsfach schriftlich` eine bestehende Einschreibung im Grundkurs Q3/Q4, zeigt eine eigene Vorschau die Person, den Kurs und den Wechsel. Bei Namensgleichheit im Kurs enthält die Vorschau zusätzlich die Kennung der betroffenen Person. Bei **Ja → Nein** sind schriftliche Leistungen in Q4 nicht mehr vorgesehen. Bei **Nein → Ja** sind sie wieder vorgesehen. Ob sie in die Note einfließen, hängt von der aktiven schriftlichen Kategorie und der Kursgewichtung ab. Die Noten bleiben in beiden Fällen gespeichert. Leere Felder lassen das Kennzeichen unverändert. Neue Einschreibungen und unveränderte Angaben brauchen keine zusätzliche Bestätigung. Gleiche Angaben zählen je Einschreibung einmal, widersprüchliche Angaben brechen den Import ab.
- Die Q4-Vorschau berücksichtigt nur die zur Übernahme ausgewählten Zeilen. **Änderungen übernehmen** bestätigt den gesamten Import für diesen Stand. **Abbrechen** verwirft ihn vollständig. Ändert sich der Datenbestand oder die Liste der Änderungen vor dem Speichern, ist eine neue Prüfung erforderlich. Die Abschlussmeldung zählt geänderte Q4-Kennzeichen getrennt von neuen Anmeldungen.
- Beim Ueberspringen nichtfatal fehlerhafter Zeilen berechnet die Anwendung den Import aus den verbleibenden CSV-Records neu. Ausgeschlossene Zeilen beeinflussen weder bestehende Einschreibungen und Q4-Kennzeichen noch die Namens-, Datums- und Klassenzuordnung anderer Zeilen. Die Zeilennummer bezeichnet bei gequoteten mehrzeiligen Feldern den physischen Anfang des Records. Mehrere Warnungen derselben Zeile zaehlen beim Ueberspringen einmal. Sind alle Datenzeilen ausgeschlossen, meldet die Anwendung „Keine gültigen Zeilen übernommen“ und speichert nichts.
- Wenn das Ueberspringen neue Warnungen oder fatale Fehler in den verbleibenden Records sichtbar macht oder sich der Datenbestand seit der Vorschau geaendert hat, wird eine neue Vorschau mit erneuter Entscheidung gezeigt. Auch eine inzwischen fehlerfreie Datei wird nach einer veralteten Warnentscheidung nicht automatisch uebernommen. „Trotz Fehler uebernehmen“ behaelt die bewusst bestaetigte Zusammenfuehrung unvollstaendiger Angaben: Eine spaetere Zeile derselben externen `SchuelerID` darf Namen-, Datums- und Klassendaten einer zuvor angelegten Person vervollstaendigen. Bereits lokale Personendaten werden durch eine ID-Kollision nicht ueberschrieben.

Excel-Dateien werden nicht direkt importiert. Es werden CSV- oder TXT-Dateien erwartet.

Bei aelteren oder fremden CSV-Dateien ohne `CSV-Schutz` kann ein fuehrendes
Apostroph sowohl zum echten Namen gehoeren als auch frueher von einer
Tabellenkalkulation oder einem Export ergaenzt worden sein. Diese Mehrdeutigkeit
laesst sich nicht sicher automatisch aufloesen. Die Anwendung behaelt das Zeichen
deshalb unveraendert bei und zeigt einen Hinweis; sie schneidet es nicht pauschal ab.

### Kurs-/Klassenexport

Der Kurs-/Klassenexport erzeugt Dateien fuer Kursuebergaben:

- CSV fuer den Re-Import in diese Anwendung.
- Echte `.xlsx`-Arbeitsmappe fuer Kolleg:innen ohne Anwendung.

Der CSV-Export verwendet das aktuelle 14-spaltige Importformat:

```text
KursID;Kurs;Fach;Klasse;SchuelerID;Nachname;Vorname;Geburtstag;Schema;Kursart;Qualifikationsabschnitt;3. Pruefungsfach schriftlich;Stammklasse;CSV-Schutz
```

Eine Zeile entspricht einer Kurs-Schueler-Zuordnung. `Klasse` enthaelt nur die
Kursbezeichnung; `Stammklasse` wird aus der Einschreibung beziehungsweise der
Person uebertragen. Dadurch erfindet ein gemischter Kurs ohne Kursbezeichnung
beim Rundlauf keine Klasse aus der ersten Person. Kurse ohne eingeschriebene
Schueler:innen werden mit leeren Schuelerfeldern exportiert, damit der Kurs
selbst trotzdem importierbar bleibt.

Der Excel-Export ist nicht fuer den Re-Import gedacht. Er dient als lesbare Uebergabeliste im Stil der Notenuebersicht:

- eine eigene Tabelle pro Kurs.
- Schueler:innen als Zeilen.
- Leistungsnachweise als Spalten, gruppiert nach Kategorien.
- Kategorie- und Gesamtdurchschnitte mit aehnlicher Farblogik wie im Programm.
- keine Schueler-IDs, Geburtstage oder Stammklassen, weil diese Daten fuer Kolleg:innen ohne Re-Import nicht noetig sind.

### JSON-Import

Der JSON-Import kann:

- Klartext-State-Dateien laden.
- V2-Backups mit Passwort oder zugehörigem Code laden.
- verschluesselte `notenverwaltung_enc_v1`-Dateien laden.
- Raw-verschluesselte Backups laden.
- importierte Daten optional mit dem aktuellen Datenbestand zusammenfuehren.

Jeder Kurs braucht ein bekanntes Notenschema (`schemaMode`). Gültig sind `grades` für Sek I und `uppersec` für Sek II. Fehlt das Schema am Kurs oder ist es unbekannt, endet der Import vor der Vorschau. Das gilt auch für unbekannte Schemawerte im Archiv. Ältere Archiv-Snapshots ohne eigenes Schema verwenden weiterhin das Schema des Verlaufseintrags oder, falls es dort ebenfalls fehlt, das des Kurses.

Für archivierte Kurse muss das Archivdatum als Kalenderdatum oder ISO-Zeitstempel in Textform vorliegen. Eine Zahl oder ein Archiv-Snapshot ohne Archivdatum führt zum Abbruch. Bei aktiven Kursen darf `archivedAt` fehlen oder `null` sein. Ein früherer Archivverlauf bleibt nach der Reaktivierung zulässig.

Vor der Vorschau prüft die Anwendung an einer Kopie, ob alle Leistungen ihre Kennung und Kurszuordnung behalten und die Korrekturen einschließlich bestätigter Gutachten unverändert bleiben. Erst danach ordnet sie beim Zusammenführen die Daten den lokalen Kursen zu. Bei einem Fehler bleibt der lokale Bestand erhalten.

Vollstaendiges Ersetzen uebernimmt die gesicherten globalen Halbjahres-/Semestergrenzen und Bezeichnungen fuer Sek I und Sek II. Fehlt eine ganze Einstellungsgruppe (`halfYearSettings` oder `halfYearNames`) oder darin ein Stufeneintrag (`seckI` oder `seckII`), werden die entsprechenden lokalen Stufeneintraege soweit vorhanden ergaenzt. Einzelne fehlende Felder innerhalb eines vorhandenen Stufeneintrags ergaenzt weiterhin die bestehende Migration nach ihren Standardregeln. Beim Zusammenfuehren bleiben die lokal eingestellten globalen Zeitraeume und Bezeichnungen erhalten.

## 8. Debug- und Test-Hooks

Die Anwendung enthaelt Debug- und Autorun-Hooks, die aus Sicherheitsgruenden nur aktiv werden, wenn im `localStorage` der Wert gesetzt ist:

```js
localStorage.setItem("__debugMode", "1")
```

Dann koennen einzelne globale Debug-Funktionen oder Testlaeufe sichtbar bzw. aufrufbar werden, zum Beispiel fuer Halbjahrs- und Oberstufenlogik.

Wichtig: Debug-APIs duerfen nicht als stabile Produktionsschnittstelle betrachtet werden. Sie dienen der lokalen Entwicklung und Fehlersuche.

Fuer die reproduzierbaren Belastungs- und Sicherheitstests kann die Anwendung ausschliesslich ueber einen lokalen HTTP-Server mit `?syntheticRegression=1` geoeffnet werden. Der dann sichtbare Testbereich arbeitet nur mit im Arbeitsspeicher erzeugten synthetischen Daten, veraendert den aktiven Bestand nicht und prueft unter anderem Archivmigration, grosse Datenmengen, wiederholte Schuljahreswechsel sowie verschluesselte und beschaedigte Backups. Bei direktem Dateistart oder auf nichtlokalen Hosts ist dieser Testbereich nicht verfuegbar.

## 9. Wartungshinweise

### Monolithische Struktur

Die Datei `Notenverwaltung.html` enthaelt HTML, CSS und JavaScript. Viele Funktionen sind lokal in Render-Funktionen verschachtelt. Dadurch sind Aenderungen oft schnell moeglich, aber Abhaengigkeiten sind nicht immer sofort sichtbar.

Bei groesseren Aenderungen sollte zuerst gesucht werden nach:

- `DomainModel`
- `Storage`
- `GradingLogic`
- `UiShell`
- `render...Section`
- `computeOverallGrade`
- `ensureStateShape`
- `mergeImportedStateIntoCurrent`
- `recalcAssessmentTermsForCurrentState`

### Besonders vorsichtige Bereiche

#### `DomainModel.ensureStateShape`

Diese Funktion ist die zentrale Migrations- und Reparaturstelle. Neue Datenfelder muessen hier fuer alte Speicherstaende nachgezogen werden.

#### `GradingLogic.computeOverallGrade`

Diese Funktion beeinflusst Notentabelle, Statistik, Schueleransichten und PDF-/Exportlogik. Aenderungen muessen mit Sek I, Sek II, Kategorien, Unterkategorien und Halbjahrsfilterung getestet werden.

#### Halbjahrslogik

Die Kalendergrenzen werden zentral durch `resolveSchoolYearBoundaries` und `resolveAssessmentTermFromDateValue` abgeleitet. UI-Hilfsfunktionen duerfen diese Entscheidung nicht mit eigener Jahres- oder H1-Endlogik duplizieren. Bei Aenderungen zusaetzlich `resolveGradingResultScope`, `formatTermLabel`, `computePrevTerm`, `computeNextTerm` und `recalcAssessmentTermsForCurrentState` pruefen. Neuberechnungen duerfen nur aktive Leistungen mit `termAssignment: "auto"` veraendern.

#### Import und Merge

Importe koennen bestehende Daten ersetzen oder zusammenfuehren. Aenderungen muessen Duplikaterkennung, ID-Mapping, Score-Mapping und Rollback-Verhalten beruecksichtigen.

#### Verschluesselung

Keine Aenderung an Crypto-Parametern, Payload-Format oder `localStorage`-Keys ohne Migrationsplan. Sonst koennen bestehende Daten oder Backups unlesbar werden.

## 10. Hinweise fuer KI-Agenten

Dieser Abschnitt ist dafuer gedacht, dass eine beliebige KI spaeter ohne zusaetzlichen Kontext sinnvoll weiterarbeiten kann.

### Schnellkontext

- Projektwurzel: Ordner mit `Notenverwaltung.html`.
- Ausgelieferte Datei: `Notenverwaltung.html`; Änderungen an den Quellen unter `src/` vornehmen.
- Dokumentation: `DOKUMENTATION.md`.
- Startpunkt: `DOMContentLoaded -> UiShell.init("app")`.
- Build und Tests sind in `package.json` definiert; Quellen liegen unter `src/`.
- Die App ist eine lokale Browser-App, kein Serverprojekt.
- Zustand liegt verschlüsselt in `localStorage`.

### Mentales Modell

Die Anwendung folgt grob diesem Datenfluss:

```text
Browser laedt HTML
  -> UiShell.init("app")
  -> Storage.loadState()
  -> DomainModel.ensureStateShape()
  -> UiShell rendert Navigation und aktuelle Section
  -> Nutzerinteraktion uebergibt IDs und Eingaben an commitStateChange()
  -> Gemeinsame UI-Queue erzeugt Kandidat aus bestaetigtem state
  -> Aenderung im Kandidaten, danach Storage.saveState(kandidat)
  -> Erst bei Erfolg: Kandidat veroeffentlichen und Anzeige aktualisieren
```

Notenberechnung:

```text
Assessment + ScoreEntry
  -> GradingLogic.getNumericScoreForEntry()
  -> GradingLogic.computeCategoryAverage()
  -> GradingLogic.computeOverallGrade()
  -> UI/Statistik/PDF
```

### Regeln fuer Aenderungen

- Keine echten Schueler- oder Leistungsdaten in Tests, Dokumentation oder Beispielstates schreiben.
- Keine bestehende `localStorage`-Struktur brechen.
- Neue State-Felder immer in Factory-Funktion und `ensureStateShape` ergaenzen.
- Bei Import-relevanten Feldern auch `mergeImportedStateIntoCurrent` pruefen.
- Bei UI-Aenderungen die passende `render...Section`-Funktion in `UiShell` suchen.
- Bei Notenlogik immer Sek I und Sek II testen.
- Bei Halbjahrslogik immer aktuelle und vorherige Halbjahre testen.
- Bei Verschluesselung keine Debug-Ausgabe von Passwoertern, Schluesseln, Klartextdaten oder entschluesselten Backups einfuegen.
- Debug-Funktionen nur hinter `localStorage.__debugMode === "1"` aktivieren.

### Typische Aufgabenpfade

#### Neue UI-Funktion

1. Passenden Navigationsbereich in `UiShell` finden.
2. Entsprechende `render...Section`-Funktion erweitern.
3. Zustandsaenderungen ueber `commitStateChange(candidate => ...)` ausfuehren. IDs und Eingaben vorab kopieren, Zielobjekte erst im Kandidaten aufloesen; den bestaetigten `state` nicht vor dem Save veraendern.
4. Erfolg und Savefehler pruefen. Dialoge erst nach erfolgreichem Commit schliessen. Notenzellen verwenden `render: false`, damit andere noch nicht gespeicherte Eingaben und der aktuelle Fokus erhalten bleiben.

#### Neues Datenfeld

1. Factory-Funktion in `DomainModel` erweitern.
2. `ensureStateShape` fuer alte Speicherstaende erweitern.
3. Import-/Merge-Logik pruefen.
4. UI fuer Anzeige und Bearbeitung ergaenzen.
5. Backup/Import mit altem und neuem Datenstand testen.

#### Neue Notenlogik

1. `GradingLogic` erweitern.
2. Validierung in `isValidRawForCourse` beruecksichtigen.
3. Numerische Umwandlung in `getNumericScoreForEntry` pruefen.
4. Auswirkungen auf `computeOverallGrade` und `computeCourseStatistics` testen.
5. Notentabelle und Statistik visuell pruefen.

#### Importaenderung

1. CSV-Vorlage anpassen.
2. Parser in `importCsvText` anpassen.
3. Kurs-/Klassen-CSV-Export synchron zum Importformat halten.
4. Fehlerbehandlung und fatale Fehler pruefen.
5. Rollback-Verhalten pruefen.
6. Zusammenfuehren mit bestehenden Daten testen.

#### Verschluesselung oder Backup

1. Bestehende Speicherformate erfassen.
2. Rueckwaertskompatibilitaet sicherstellen.
3. Export und Import mit neuem und altem Format testen.
4. Keine Klartextdaten in Logs schreiben.

### Pruefcheckliste fuer KI-Agenten

Nach Aenderungen an der App:

- `npm test` fuer alle Testdateien direkt in `tests/` ausfuehren. Der
  plattformunabhaengige Starter `tests/run-tests.js` verhindert, dass lokale
  verschachtelte Projektkopien versehentlich mitgetestet werden.
- `npm run check` als separate JavaScript-Syntaxpruefung ausfuehren.

- `Notenverwaltung.html` direkt im Browser oeffnen.
- Ersteinrichtung der Verschluesselung pruefen.
- Kurs anlegen.
- Schueler:in anlegen und Kurs zuordnen.
- Leistungsnachweis anlegen.
- Sek-I-Note eingeben und Durchschnitt pruefen.
- Sek-II-Kurs mit 0-15 Punkten pruefen.
- Vorheriges Halbjahr ein- und ausschalten.
- Statistikansicht pruefen.
- Backup exportieren und wieder importieren.
- CSV-Vorlage herunterladen.
- CSV-Import mit gueltiger Datei pruefen.
- CSV-Import mit fehlerhafter Datei pruefen.
- Dark Mode umschalten.
- Session-Sperre bzw. manuelles Sperren pruefen, wenn relevant.

### Bekannte Risiken

- Die Datei ist gross und stark gekoppelt.
- Mehrere lokale Hilfsfunktionen berechnen oder formatieren Halbjahre.
- Einige UI-Styles werden direkt per JavaScript gesetzt.
- Debug- und Testcode existiert im Produktivdokument, ist aber durch `__debugMode` geschuetzt.
- Browserdaten sind profilgebunden; ein Browserwechsel bedeutet ohne Backup einen anderen Datenbestand.
- V2-Backups benötigen ihr damaliges Passwort oder ihren passenden Code.
  Sind beide verloren, ist keine Wiederherstellung möglich. Alte Sicherungen
  ohne Codezugang benötigen weiterhin ihr damaliges Passwort.
- Aenderungen an Crypto-Parametern oder Speicherkeys koennen bestehende Daten unlesbar machen.

## 11. Manuelle Testfaelle

### Grundfunktion

1. App oeffnen.
2. Verschluesselung einrichten.
3. Neuen Kurs anlegen.
4. Schueler:in anlegen.
5. Schueler:in in Kurs einschreiben.
6. Leistungsnachweis anlegen.
7. Note eintragen.
8. Durchschnitt anzeigen lassen.

Erwartung: Der Wert wird gespeichert und nach Neuladen wieder angezeigt.

### Verschluesselung und Passwortwechsel

1. Verschlüsselung mit einem mindestens sechs Zeichen langen Passwort
   einrichten. Den Code sichern, vollständig erneut eingeben und neu laden.
2. Einen Passwortwechsel auf weniger als sechs Zeichen versuchen.
3. Ein anderes gültiges Passwort setzen; den neu erzeugten Code sichern und
   vollständig bestätigen. Danach neu laden und entsperren.
4. Mit synthetischen Daten die Wiederherstellung über lokalen Bestand und
   Backup-Datei getrennt prüfen; jeweils neues Passwort und neuen Code bestätigen.
5. Alte Backups mit ihren damaligen Zugangsdaten öffnen; bei normalem Import
   die unveränderten lokalen Zugangsdaten kontrollieren.

Erwartung: Abbruch vor Codebestätigung übernimmt keinen neuen Schutz. Zu kurze
Passwörter werden abgelehnt. Ein bestätigter Wechsel erzeugt eine neue Generation
mit neuem Code; alte Codes öffnen den neuen Bestand nicht. Alte Dateien bleiben
unverändert. Technische Fehlerprüfungen und ihre Grenzen sind im
[Implementierungsnachweis](docs/quality/password-recovery-verification.md) dokumentiert.

### Sek-I-Berechnung

1. Kurs mit Schema `grades` anlegen.
2. Leistungen in Kategorien `Muendlich` und `Schriftlich` erfassen.
3. Gewichtungsvorlage Sek I verwenden.
4. Exakte Werte `1+`, `3` und `5-` sowie nacheinander `3abc`, `2,5`, `2.5`, `6+` und `6-` eingeben.

Erwartung: Die exakten Standardlabels werden akzeptiert; Teilstrings, freie Dezimalnoten sowie `6+` und `6-` werden abgelehnt. Das Rechenmittel entspricht der gewichteten Kombination der Kategorie- und gegebenenfalls Unterkategorie-Durchschnitte.

### Sek-II-Berechnung

1. Kurs mit Schema `uppersec` anlegen.
2. Ganze Punktewerte von 0 bis 15 sowie testweise `7.5`, `-1` und `16` eintragen.
3. Statistik oeffnen.

Erwartung: Nur ganze Punkte von 0 bis 15 werden akzeptiert; Dezimalwerte und ausserhalb liegende Werte werden abgelehnt. Statistik und Mediane nutzen Oberstufen-Verteilungsbereiche und sind als rechnerische Zwischenwerte gekennzeichnet.

### Halbjahrestabelle: Eingabe und Status

1. Im aktuellen Halbjahresblock eines Oberstufenkurses `15.3`, danach `15` eingeben.
2. Den Status von `valid` auf `missing` und wieder auf `valid` wechseln.
3. Das Feld leeren, waehrend der Status `valid` ist.
4. Dieselben Schritte in einem Sek-I-Kurs mit `3abc` und `3` wiederholen.

Erwartung: `15.3`, `3abc` und der Leerwert werden rot markiert und nicht gespeichert. `15` und `3` werden gespeichert. `missing` entfernt den numerischen Beitrag sofort aus dem Durchschnitt; der Rueckwechsel auf `valid` berechnet ihn aus dem weiterhin vorhandenen gueltigen Rohwert neu. Bei einem Speicherfehler bleibt der vorherige State erhalten und das Feld zeigt einen Inline-Hinweis. Sehr schnelle Folgeaenderungen in derselben oder in verschiedenen Zellen werden in Aufrufreihenfolge gespeichert. Enter wartet auf die Speicherung, bevor es den Fokus verschiebt. Tab und Umschalt+Tab starten die Speicherung und folgen der normalen Fokusreihenfolge des Browsers.

### Gewichtungsprofile und Altbestand

1. Einen neuen leeren Zustand und ein altes Backup mit `Standard Sek I (67/33)` laden.
2. Einstellungen und bestehende Kurszuordnungen vergleichen.

Erwartung: Neue Profile ergeben jeweils exakt 100 Prozent. Die alte 67/33-Vorlage behaelt ID, Gewichte und Kursverweise und wird nur als pruefpflichtiger Altbestand gekennzeichnet. Kein bestehender Kurs wechselt automatisch die Vorlage.

### Schnellrechner für Notenschlüssel

1. Im Sek-I-Modus die Stufe `1+` an der eingestellten Grenze pruefen.
2. Eine Grenze auf `101`, `-1`, denselben Wert wie die vorherige Stufe und anschliessend hoeher als die vorherige Stufe setzen.
3. Im Sek-II-Modus das Preset `Abiturpruefung Berlin 2024-2029 (AV Pruefungen)` anwenden und die Grenzen `95` fuer 15 Punkte sowie `20` fuer einen Punkt pruefen.
4. Eine Grenze aendern und ohne Neuberechnung exportieren.

Erwartung: Exakte Grenzwerte werden der jeweiligen Stufe zugeordnet. Werte ausserhalb 0 bis 100 sowie doppelte oder nicht monotone Grenzen verhindern Berechnung und Export. Der Export verlangt nach Aenderungen eine neue Berechnung. Das Abitur-Preset ist deutlich von regulaeren Oberstufenklausuren abgegrenzt.

### Halbjahre

1. Leistungen mit Datum in H1 und H2 anlegen.
2. Option `Vorheriges Halbjahr in Notenberechnung einbeziehen` umschalten.

Erwartung: Die Gesamtberechnung aendert sich entsprechend.

### Backup und Import

1. Backup speichern.
2. Anwendung zuruecksetzen.
3. Backup importieren.

Erwartung: Nach Dateipruefung werden Modus und Umfang angezeigt. Ersetzen verlangt eine zweite Bestaetigung. Daten werden verschluesselt wiederhergestellt; das Anwendungspasswort bleibt unveraendert. Ersetzen uebernimmt die gesicherten globalen Halbjahres-/Semestergrenzen und Bezeichnungen fuer Sek I und Sek II. Fehlt in einer aelteren Sicherung eine ganze Einstellungsgruppe oder darin der Eintrag einer Stufe, werden die entsprechenden lokalen Stufeneintraege soweit vorhanden ergaenzt. Zusammenfuehren behaelt die lokal eingestellten globalen Zeitraeume und Bezeichnungen bei.

### CSV-Import

1. CSV-Vorlage herunterladen.
2. Gueltige Testdaten eintragen.
3. Datei importieren.

Erwartung: Kurse, Schueler:innen und Einschreibungen werden angelegt oder korrekt bestehenden Daten zugeordnet.

### Fehlerhafter CSV-Import

1. CSV mit synthetischen Namen, IDs und Geburtsdatum sowie fehlenden Spalten oder ungueltigem Datum importieren.
2. Fehler im Dialog ansehen, kopieren und als CSV sowie Text herunterladen.

Erwartung: Fehlerdialog erscheint. Alle vier Ausgaben nennen nur Zeilennummer und Fehlerart; die CSV-Rohzeile, synthetische Namen, IDs, Geburtsdaten und der konkret eingegebene Datumswert fehlen. Bei fatalen Fehlern werden keine Teildaten uebernommen.

### Excel-Termbezeichnungen

1. Einen Sek-I-Kurs mit H1-Leistung und einen Oberstufenkurs mit H1-/H2-Leistung als Excel exportieren.
2. Einen archivierten Oberstufenkurs mit abweichenden Halbjahrsnamen im Snapshot exportieren.

Erwartung: Sek I zeigt standardmaessig H1/H2, die Oberstufe Q1/Q2. Der archivierte Kurs verwendet ausschliesslich die im Snapshot gespeicherten Namen.

### Schuelerdetail und Druck mit Archivdaten

1. Einen aktiven und einen archivierten synthetischen Kurs mit abweichendem Mapping, Kategorien, Gewichtung und Halbjahrsnamen im Archiv-Snapshot anlegen.
2. Danach die globalen Einstellungen veraendern und Einzelansicht, Schuelerdetail sowie Sammeldruck vergleichen.
3. Eine Person nur per archivierter Einschreibung und eine weitere nur per Score-Schluessel referenzieren; anschliessend einen aktiven Kursfilter setzen.

Erwartung: Der aktive Kurs folgt den globalen Einstellungen. Archivwerte, Kategorien, Unterkategorien, Durchschnitte und Halbjahrsnamen bleiben snapshotgetreu. Beide historischen Referenzarten erscheinen ohne aktiven Kursfilter im klar bezeichneten Archivbereich; mit aktivem Kursfilter werden keine Archivkurse ausgegeben.

### Kursarchiv

1. Einen synthetischen Kurs mit Leistungen, Aufbewahrungsdatum und Notiz archivieren.
2. Seite neu laden und das Archiv oeffnen.
3. Aufbewahrungsdatum und Notiz bearbeiten und erneut laden.
4. Kurs ansehen, verschluesselt exportieren und wiederherstellen.

Erwartung: Der Kurs fehlt waehrend der Archivierung in aktiven Arbeitsansichten. `Ansehen` oeffnet ohne Browser-Alert eine fokussierbare Nur-Lese-Detailansicht mit Metadaten, Schueler:innen und Leistungen; Schliessen-Schaltflaeche, Escape-Taste und Klick auf den Hintergrund schliessen sie. Archivuebersicht und Detailansicht zaehlen dieselbe vollstaendige Personenmenge aus Einschreibungen, Festsetzungen, Archiv-Snapshots und Score-Schluesseln. Aufbewahrungsdatum und Notiz bleiben verschluesselt gespeichert und koennen separat bearbeitet werden. Einschreibungen, Leistungen, Scores und Bewertungs-Snapshot bleiben unveraendert. Beim Wiederherstellen werden die Archivmetadaten entfernt.

### Schuljahreswechsel

Der Assistent ist oben in `Kurse und Schueler` erreichbar. Er zeigt alte und neue Kursbezeichnungen sowie eine gruppierte Stammklassen-Vorschau. Beim Oeffnen liegt der Fokus auf dem Zieljahr. Tab und Umschalt+Tab bleiben innerhalb des als modal ausgezeichneten Dialogs; Escape, `Abbrechen` und ein Klick auf den abgedunkelten Hintergrund schliessen ihn und geben den Fokus an `Schuljahreswechsel` zurueck. Nur einfache Stammklassen der Stufen 5 bis 9 werden automatisch vorgeschlagen. Da die Halbjahresgrenzen global gelten, werden immer alle aktiven Kurse gemeinsam uebernommen; eine Teilselektion ist nicht zulaessig. Vor der Bestaetigung koennen ein gemeinsames Aufbewahrungsdatum und eine gemeinsame Notiz fuer die alten Kurse erfasst werden. Danach werden die alten Kurse unveraendert archiviert und neue Kurse mit neuen IDs, ohne `importKey` und ohne Leistungsnachweise angelegt. Die neuen Kurse verweisen ueber `carriedForwardFromCourseId` auf ihre Vorgaenger.

Erwartung: Alte Kurse und historische Leistungen bleiben unveraendert im Archiv. Nachfolgekurse enthalten die uebernommenen Einschreibungen, aber keine Assessments.

### Belastungs- und Sicherheitstests

Der synthetische Regressionstest prueft einen Bestand mit 240 Personen, 10 Kursen, 180 Leistungen und 43.200 Score-Eintraegen. Ausserdem werden fuenf aufeinanderfolgende Schuljahreswechsel mit vier Kursen sowie strukturierte und portable verschluesselte Backups getestet.

Erwartung: Der grosse State wird ohne Datenverlust normalisiert. Nach fuenf Wechseln bestehen vier aktive und 20 archivierte Kurse; nur die urspruenglichen historischen Leistungen bleiben erhalten. Korrekte Passwoerter ermoeglichen den Rundlauf, falsche Passwoerter, ungueltiges JSON, manipulierter Ciphertext und unbekannte Formatkennungen werden abgelehnt. Das alte Raw-Format `iv:ciphertext`, das einen bereits vorhandenen lokalen Salt benoetigt, bleibt als manuell zu pruefender Altfall gekennzeichnet.

## 12. Offene Verbesserungsmoeglichkeiten

### Abschluss der Wave-11-Final-Review-Remediation (2026-08-28)

Die vier technischen Remediation-Commits `cec3a78`, `f0de307`, `acd7c08` und
`22072db` sind dokumentiert. Die neun ursprünglichen Final-Review-Befunde sind
geschlossen: (1) Archiv-Snapshot-Einschreibungen werden beim Merge remappt,
(2) Snapshot-Kontext, Q4-Flags und Rollen werden vor Normalisierung strukturell
geprüft, (3) eingefrorene Kategorien-/Vorlagenreferenzen werden validiert,
(4) Gesamtberechnung und Berichte verwenden dieselbe schuljahrbewusste
Termableitung, (5) Q4-Präsentationen machen nur personenspezifische Aussagen,
(6) geänderte Vorlagen werden nicht als sichere Empfehlung angeboten,
(7) LK-Sonderfälle erhalten einen manuellen Warnhinweis ohne Rechenänderung,
(8) Nachfolger übernehmen keine Gewichtungsabweichung oder Q4-Flags still,
(9) inaktive Flags bleiben reversibel und Sek-I→Sek-II verlangt vollständigen
Kontext. Die neuen Randfälle sind direkt durch Node-Consumer-/Domain-Tests
abgedeckt; der unveränderte Browserharness blieb bei 49/49.

Diese Punkte sind keine Fehler, aber naheliegende technische Verbesserungen:

- JavaScript in separate Module auslagern.
- Zentrale Halbjahrslogik deduplizieren.
- Inline-Styles schrittweise in CSS-Klassen ueberfuehren.
- Die vorhandenen Regressionstests fuer `DomainModel` und `Storage` um weitere Import-, Druck- und `GradingLogic`-Faelle erweitern.
- Beispiel-Testdaten von echten Daten strikt trennen.
- Importformate formal versionieren.
- Accessibility der Dialoge verbessern.
- Optional eine kleine Startseite oder README fuer Nicht-Entwickler ergaenzen.

## 13. Sek-II-Festsetzungen (M32)

In Sek-II-Kursen steht neben jedem sichtbaren Halbjahres-`Rechenwert` ein
separates Feld `Festgesetzt`. Die Lehrkraft kann dort bewusst eine ganze
Punktzahl von 0 bis 15 eintragen oder den Wert durch Leeren entfernen. Der Wert
wird nie aus dem Rechenwert gerundet, abgeleitet oder vorbelegt und veraendert
weder Gewichtung noch Rechenwerte oder Statistik. Aktive Kurse speichern
transaktional; archivierte Kurse zeigen bestehende Werte nur lesend.

Jeder Kurs enthaelt eine eingebettete optionale Liste:

```js
termResults: [{ studentId: "stu_...", term: "2025-H1", points: 12 }]
```

`term` ist kanonisch `YYYY-H1` oder `YYYY-H2`; eine fehlende Festsetzung ist
ein fehlender Eintrag, nie `null`. Alte Kurse ohne Feld migrieren zu `[]`. Die
lokale Normalisierung verwirft ungueltige Eintraege und Duplikate nach dem
ersten gueltigen Eintrag. Archive behalten historische Ergebnisreferenzen.
Eine bereits gespeicherte Festsetzung bleibt auch erhalten, wenn die Person
spaeter aus einem aktiven Kurs ausgetragen wird. Neue oder geaenderte
Festsetzungen sind weiterhin nur fuer aktuell eingeschriebene Personen erlaubt.

Rohe Importwerte werden strenger geprueft: Duplikate, unbekannte Personen,
ungueltige Halbjahre, nicht ganzzahlige oder ausserhalb liegende Punkte und
fehlende aktive Einschreibungen werden vor der Normalisierung abgelehnt. Der
Merge erhaelt stabile Personen-IDs; bei gleichem Kurs, Person und Halbjahr bleibt die
lokale Festsetzung erhalten und wird als Konflikt gezaehlt. Bestehende lokale
Archive werden nur ueber stabile Identitaet (ID oder `importKey`) zugeordnet.
Gleich benannte Archive verschiedener Schuljahre bleiben getrennte historische
Einheiten. Eine Kurszuordnung ueber eine externe Kennung unterscheidet zusaetzlich
Sek-I-/Sek-II-Schema, Schuljahr und Archivkontext. Reine Namensgleichheit verbindet
keine verschiedenen IDs. Neue Archive erhalten nur eindeutig zugeordnete Ergebnisse.

Detailansicht, Einzel-/Sammel-PDF und Excel-Kursexport halten `Rechenwert` und
`Festgesetzte Punktzahl` getrennt. Die Festsetzungszeile oder -spalte erscheint
nur bei vorhandenem Eintrag. Im Sammeldruck bleibt eine bewusst ausgewaehlte
Option `Alle Halbjahre` auch beim Neuaufbau der Termliste erhalten. Schlaegt das
Speichern einer Festsetzung fehl, wird ihr Kandidat nicht veroeffentlicht;
der bestaetigte Wert und parallel bestaetigte andere Festsetzungen bleiben erhalten.

### Manueller M32-Check

In einem synthetischen aktiven Sek-II-Kurs ein leeres Festsetzungsfeld neben dem
Rechenwert pruefen, `12` setzen, neu laden sowie leeren und erneut laden. Einen
synthetischen Kurs archivieren und die lesende Anzeige pruefen. Detail und Druck
muessen Rechenwert und Festsetzung getrennt beschriften. Automatisierte
Node-DOM-Tests fuehren den echten Notentabellenrenderer ohne Leistungen und den
echten Archivdialog mit result-only Personen und Halbjahreswerten aus. Die
controllergefuehrte Abschlussabnahme wurde mit ausschliesslich synthetischen
Daten auf einem frischen lokalen Ursprung durchgefuehrt: Setzen und Leeren
ueber verschluesselte Reloads, Detailausgabe und Nur-Lese-Archivansicht waren
korrekt; die finale Konsole blieb ohne Warnungen oder Fehler. Datum-only-
Altleistungen besitzen eine eigene Archivregression. Das separate
`window.open`-Druckfenster konnte die In-App-Browsersteuerung nicht erfassen und
bleibt deshalb auf dem Zielbrowser manuell zu pruefen.

## Nachtrag Welle 11: M31 – Sek-II-Kurskontext (2026-08-28)

Rechtsstand ist die Berliner VO-GO, Fassung vom **31.07.2026**, gültig ab **16.08.2026**: In Q1 bis Q3 sind im GK eine, im LK zwei Klausuren je Halbjahr vorgesehen; in Q4 wird nur in schriftlichen Prüfungsfächern eine Klausur geschrieben. Bei einer beziehungsweise zwei Klausuren ist der Klausurteil in der Regel mit einem Drittel beziehungsweise der Hälfte zu berücksichtigen. Die Lehrkraft setzt die Kursnote oder Punktzahl; die Anwendung liefert keine automatische Festsetzung. Amtliche Grundlage: [VO-GO § 14/§ 15](https://gesetze.berlin.de/bsbe/document/jlr-NNLBE0000483ENN00000000262).

Ein Sek-II-Kurs speichert optional `upperSecContext` mit `courseType` (`basic`, `advanced`, `other`), `qualificationYear` (`q1-q2`, `q3-q4`) und einer optionalen, maximal 1000 Zeichen langen `weightingDeviationReason`. Eine Einschreibung enthält `writtenExamSubjectQ4`. Alte Sek-II-Kurse ohne Kontext bleiben gültig und werden als prüfbedürftig angezeigt; die Anwendung rät weder Kursart noch Q-Abschnitt. Die Felder gehen durch Migration, verschlüsselten Speicher, JSON-Import/Merge und Archiv-Snapshot.

In Q1 bis Q3 bleiben eigene Vorlagen für bewusste Abweichungen möglich. In Q4 gilt die feste Regel aus Abschnitt 4.5. Im Q3/Q4-GK wird das schriftliche 3. Prüfungsfach je Person gepflegt. In Q4 ist die Klausurzelle für nicht markierte Personen „nicht vorgesehen“: sie ist gesperrt, vorhandene Altwerte bleiben sichtbar, werden aber nicht gewertet.

Die Terminlogik ist schemaabhängig. Sek II trennt Q1, Q2, Q3 und Q4 strikt; die frühere Vorhalbjahres-Option ist dort fachlich wirkungslos. Sek I wertet in H1 nur H1, am Ende von H2 jedoch alle Einzelbewertungen aus H1 und H2 gemeinsam aus; eine H1-Zeugnisnote wird nicht als Einzelbewertung erneut eingerechnet.

Der CSV-Transfer bleibt mit dem alten Acht-Spalten-Format und den bisherigen 9- bis 13-spaltigen Erweiterungen kompatibel. Optional rechts angehängt werden `Schema`, `Kursart`, `Qualifikationsabschnitt`, `3. Prüfungsfach schriftlich` und `Stammklasse`; der aktuelle eigene Export ergaenzt als 14. Spalte `CSV-Schutz`. Unbekannte oder pro Kurs widersprüchliche Sek-II-Angaben sind Importfehler. Beim Schuljahreswechsel wird Q1/Q2 als Q3/Q4 vorgeschlagen (ohne übernommene Q4-Flags oder Abweichungsbegründung); Q3/Q4 endet und wird archiviert.

Grenzen: individuelle/sonstige Kurse erhalten keine automatische Empfehlung; bei unsicherer Kategorienrolle unterbleibt die automatische Umgewichtung; der LK-Sonderfall ausschließlich versäumter oder mit 0 Punkten bewerteter Klausuren bleibt eine fachliche Entscheidung. Schüler:innen-PDF und Kolleg:innen-CSV enthalten keine interne Abweichungsbegründung. Die controllergeführte sichtbare Wave-11-Browserabnahme auf frischem synthetischem Ursprung bestand mit 49/49 Fällen und ohne Konsolenfehler oder -warnungen. Praktische Restgrenzen sind nur das Legacy-Raw-Backup `iv:ciphertext` mit bereits vorhandenem lokalem Salt sowie Zielbrowser-/Druckertreiberlayout.

### Aktualisierung nach den letzten Randfallkorrekturen

Die Folgefixes `b488558` und `42b30b5` ergänzten die M31-Absicherung um fünf
Randfälle (Datumsmigration, gemischter LK-Sonderfall, fehlende Vorlagen-ID,
mehrdeutige Rollen und widersprüchliche CSV-Flags) sowie die Priorität
Archiv-Snapshot vor Kurs und globalen Halbjahresgrenzen. Die historische Prüfung
ergab `npm test` und `npm run test:tap` jeweils **256/256**, `npm run check`
**1/1** und im frischen Browserursprung `localhost:8769` **49/49** ohne
Konsolenfehler oder -warnungen (`largeStateNormalizeMs`: 13). Das unabhängige
Das finale Gesamtreview und die Integrationsentscheidung waren zu diesem
historischen Zeitpunkt noch offen.

Die historischen Task-7-Fixes `c9c6b8f` und `12badee` sind zusätzlich durch
einen Fokuslauf mit 137/137 Fällen sowie die vollständige 256/256-Suite belegt.
Der Browserlauf und das unabhängige finale Gesamtreview standen für diesen
historischen Code-Stand noch aus.


## Aktueller Prüfstand

Historische Wellenberichte und damalige Zwischenstände wurden bei der
Repository-Bereinigung entfernt. Der technische und noch offene
Desktop-Prüfstand steht in [ABNAHME.md](docs/ABNAHME.md). Die
nachvollziehbaren Befunddefinitionen und Prüfverknüpfungen stehen im
[Befundregister](docs/quality/current-findings.json).
Änderungen werden in [CHANGELOG.md](CHANGELOG.md) zusammengefasst.
