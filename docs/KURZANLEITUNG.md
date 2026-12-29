# Notenverwaltung 1.8.4 – Kurzanleitung

Diese Anleitung beschreibt den vorgesehenen Alltag mit der lokalen
`Notenverwaltung.html`. Die Anwendung benötigt keine Installation und keinen
Internetanschluss.

Version 1.8.4 vom 29.12.2026 richtet sich vor allem an Desktop-PCs und Laptops.
Die Nachrüstung eines Codes und eine Wiederherstellung wurden vom Nutzer
erfolgreich ausprobiert; Browser, Betriebssystem und Wiederherstellungsvariante
sind dabei nicht benannt. Eine vollständige Browser- oder Geräteabnahme liegt
damit nicht vor; insbesondere sind Safari/macOS nicht bestätigt. Den Prüfstand
und seine Grenzen beschreibt [ABNAHME.md](ABNAHME.md).

## Anwendung starten

### Kursfarben

Die Kurskacheln in **Übersicht** und **Kurse** erhalten automatisch eine Farbe
passend zum eingetragenen Fach, beispielsweise Grün für Biologie und Blau für
Mathematik. Gleiche Fächer verwenden dieselbe Grundfarbe.

Unter **Kurse → Kurs bearbeiten → Allgemeines → Kachelfarbe** kannst du den
Farbton mit dem Schieberegler ändern. Die Vorschau reagiert beim Ziehen;
beim Loslassen beziehungsweise Bestätigen der Änderung wird die Auswahl
gespeichert. Mit den Pfeiltasten lässt sich der Regler ebenfalls bedienen;
jeder Tastaturschritt wird gespeichert. **Fachfarbe verwenden** schaltet zurück zur
Automatik. Ein späterer Fachwechsel ändert nur die automatische Farbe.
Die Auswahl gibt es auch beim Anlegen eines Kurses und sie wird in
verschlüsselten Backups mitgesichert und in Nachfolgekurse übernommen.
Bei einem Speicherfehler erscheint wieder die zuletzt bestätigte Farbe;
wiederhole die Änderung nach Behebung des Fehlers bewusst.

### Programmdatei öffnen

1. Lege die endgültige Datei `Notenverwaltung.html` an einem festen Ort ab.
2. Öffne sie per Doppelklick im vorgesehenen Browser.
3. Optional das neutrale `placeholder-logo.svg` im selben Ordner lassen.
   Ein eigenes `Logo.png` hat Vorrang; alternativ ein PNG in den Einstellungen auswählen.

Das Logo steht in der Seitenleiste oberhalb des App-Namens. Im Dunkelmodus
wird es automatisch hell dargestellt. In Aurora/Hell gilt dies nur beim
Standardhintergrund; bei einer eigenen Hintergrundfarbe bleibt das Logo dunkel.
Im Druck bleibt das Original erhalten.
Ohne Bilddatei erscheint in der Seitenleiste stattdessen „NV“. Auf schmalen
Bildschirmen bleibt dieser Seitenleistenkopf wie bisher ausgeblendet.

### Eigene Schule einrichten (ab 1.4.0)

Unter **Einstellungen → Schule und Logo** den Schulnamen eintragen und bei Bedarf
ein PNG-Logo auswählen. Der Dateiname ist beliebig. Ab Version 1.5.0 darf eine
neu ausgewählte Datei höchstens 256 KiB und 4096 × 4096 Pixel groß sein. Bereits
gespeicherte gültige Logos bis zur bisherigen Grenze von 2 MiB bleiben im
Bestand und in vollständigen Backups erhalten. Mit **Schule und Logo speichern**
übernehmen.
Die Angaben erscheinen auch unter „Über die Anwendung“ und auf Ausdrucken und
werden in verschlüsselten Backups mitgesichert. Ein leerer Schulname wird
ausgeblendet. Der Sperrbildschirm bleibt neutral.

**Logo entfernen** blendet das Logo vollständig aus. **Logo aus Programmordner
verwenden** aktiviert die Suche nach `Logo.png`, danach `placeholder-logo.svg`.
**Änderungen verwerfen** stellt die zuletzt gespeicherten Angaben wieder her.

Eine Adresse wie `http://127.0.0.1:43180/Notenverwaltung.html` ist eine
vorübergehende Entwicklungsansicht. Sie funktioniert nur, solange der zugehörige
lokale Server läuft, und sollte nicht als dauerhafter Programmeinstieg dienen.

Die Daten liegen verschlüsselt im lokalen Speicher des Browsers. Sie gehören zum
verwendeten Browserprofil und zur jeweiligen Adresse beziehungsweise Öffnungsart.
Ein anderer Browser, ein anderes Profil, ein privates Fenster oder der Wechsel
zwischen der HTML-Datei und einer `127.0.0.1`-Adresse kann deshalb wie ein leerer
Datenbestand aussehen. Die Programmdatei selbst enthält die eingegebenen Daten
nicht.

## Erster Start und Passwort

Beim ersten Start richtest du ein Passwort mit mindestens sechs Zeichen und einen
Wiederherstellungscode ein. Gib das Passwort zweimal ein. Sichere anschließend
den vollständig angezeigten Code getrennt von deinen Backup-Dateien, zum Beispiel
auf einem sicher verwahrten Ausdruck. **Code drucken** enthält nur Code, Datum und
nicht geheime Kennungen, keine Noten oder Schülerdaten. Nach **Code gesichert –
weiter** verschwindet die Anzeige; gib den Code aus deiner gesicherten Kopie
vollständig erneut ein. Erst **Code bestätigen und speichern** übernimmt den
neuen Schutz. Abbruch vor diesem Schritt lässt die Einrichtung unverbindlich.

Der Code ist ein zweiter gleichwertiger geheimer Zugang. Wer Code und passende
Sicherung besitzt, kann deren Daten lesen. Trage weder Passwort noch Code in
Dateinamen, Supportnachrichten oder ungeschützte Begleitdateien ein. Nach Abschluss
zeigt die Anwendung den Code nicht erneut an. Lade das angebotene neue Backup
herunter und prüfe den Downloadordner.

Bei einem bisherigen Bestand ohne Code funktioniert das bisherige Passwort
weiter. Unter **Einstellungen → Sicherheit** bietet **Wiederherstellungscode jetzt
einrichten** eine freiwillige Nachrüstung. Dafür bestätigst du dein aktuelles
Passwort. Die Nachrüstung verwendet das neue V2-Datenformat: Bestände und
Sicherungen mit Codezugang benötigen Version 1.7.0 oder neuer. Ältere
HTML-Versionen können sie nicht lesen. Eine verschlüsselte Alt-Kopie
kannst du dort herunterladen; sie benötigt weiterhin ihr bisheriges Passwort.

### Zugang mit Code wiederherstellen

1. Wähle im Start-Passwortdialog oder auf dem Sperrbildschirm **Zugang
   wiederherstellen**. Die Anwendung muss zuerst den Bestand für dieses Fenster
   freigeben; sperre gegebenenfalls das andere Fenster.
2. Wähle den **lokalen Bestand** oder eine **Sicherungsdatei** mit Codezugang und
   gib den zu genau dieser Generation gehörenden Code vollständig ein.
3. Nach erfolgreicher Prüfung erscheinen Mengen und authentifizierte
   **Sicherungszeit**. Bei einer Dateiwiederherstellung musst du das vollständige
   Ersetzen eines vorhandenen lokalen Bestands ausdrücklich bestätigen.
4. Lege ein neues Passwort zweimal fest. Sichere und bestätige den neu erzeugten
   Code wie bei der Ersteinrichtung. Erst danach wird gespeichert.
5. Erstelle ein neues Backup und kontrolliere den wiederhergestellten Bestand.

Eine Wiederherstellung erzeugt neue Zugangsdaten. Der alte Code öffnet den neuen
Bestand nicht. Bereits vorhandene Dateien bleiben unverändert und benötigen ihre
damaligen Zugangsdaten. Nach einer nicht bestätigten Speicherung öffne die
Anwendung erneut und prüfe den Bestand mit den bisherigen oder den neu bestätigten
Zugangsdaten; bewahre vorhandene Sicherungen auf.

Unter **Einstellungen → Sicherheit → Code prüfen** kannst du den lokalen Bestand
oder eine Datei mit Code vollständig prüfen, ohne Daten zu übernehmen. Angezeigt
werden nur Status, Datum und Kennungen, kein gespeicherter Code.
**Code ersetzen** hilft bei verlorenem oder offengelegtem Code, solange das
Passwort bekannt ist. Dabei darf das Passwort gleich bleiben; der neue Code muss
erneut gesichert und vollständig bestätigt werden. **Passwort ändern** benötigt
das bisherige Passwort und erzeugt ebenfalls einen neuen Code. Bei bisherigen
Beständen ohne Code wird dabei der Codezugang eingerichtet. Erstelle danach ein
neues Backup. Alte Archive und Sicherungen ändern sich durch diese Vorgänge nicht.

Sind sowohl Passwort als auch der passende Code verloren, gibt es keinen Reset,
kein Masterpasswort und keinen Support-Zugang. Alte Sicherungen ohne Codezugang
benötigen ihr damaliges Passwort. Die neue Funktion kann einen bereits gesperrten
Bestand ohne zuvor eingerichteten Code nicht nachträglich öffnen.

Fehlt nach erfolgreicher Anmeldung Speicherplatz für die Startaktualisierung,
kannst du den **verschlüsselten Originalbestand** herunterladen. Mit **Backup
für den Import sichern** erhältst du zusätzlich eine verschlüsselte Kopie für
den aktuellen Import, wenn die Anwendung den aufbereiteten Bestand prüfen konnte.
Sichere die Dateien vor dem Freigeben von Speicherplatz. Bewahre das zugehörige
Passwort und bei Beständen mit Codezugang auch den zugehörigen Code auf.

## Sperren und entsperren

Mit **Sperren** verdeckt die Anwendung private Inhalte sofort und schließt
begonnene gültige Eingaben geordnet ab. Währenddessen erscheint ein neutraler
Zwischenhinweis. Nach bestätigter Speicherung wird die Sitzung freigegeben.
Bei ungültiger Eingabe, Speicherfehler oder Ablauf der Wartezeit sperrt sie
ebenfalls und meldet den möglichen Verlust der letzten Eingabe ohne private
Details. Prüfe den Stand nach dem Entsperren. **Sofort sperren und
ungespeicherte Eingaben verwerfen** bricht den Abschluss bewusst ab.

Eine begonnene Schüleranlage erfordert weiterhin **Anlegen**. Beim Sperren
wird ein unbestätigter Entwurf verworfen und die Anwendung weist darauf hin.
Die manuelle und die automatische Sperre schließen die zugehörigen offenen
Berichtsfenster. Bereits gespeicherte PDFs und erteilte Druckaufträge bleiben bestehen.

Die automatische Sperre nach Inaktivität (voreingestellt 15 Minuten) und das
tatsächliche Verlassen der Seite sperren sofort. Wenn du eine Browserwarnung beim
Schließen oder Neuladen abbrichst, kannst du an der offenen Eingabe weiterarbeiten.
Verlässt du die Seite, können ungespeicherte Eingaben verloren gehen.

Zum Weiterarbeiten wählst du **Entsperren** und gibst das Passwort des lokalen Datenbestands ein.
Wenn du die Passwortabfrage abbrichst oder das Passwort nicht stimmt, bleibt die Anwendung gesperrt. Wähle erneut **Entsperren**.

## Ein Fenster bearbeitet den Bestand

Für denselben Browserbestand darf jeweils ein Fenster bearbeiten. Ein
weiteres Fenster zeigt zunächst einen neutralen Hinweis. Sperre oder schließe
das erste Fenster; wähle danach im zweiten **Erneut versuchen** und melde dich
neu an. Ein anderer Browser, ein anderes Profil, ein privates Fenster oder
ein anderer Öffnungspfad kann einen getrennten Bestand verwenden. Vergleiche
vor der Arbeit den erwarteten Kursbestand. Unterschiedliche Bestände werden
nicht automatisch abgeglichen; dafür ein verschlüsseltes Backup verwenden.
Fehlt eine verlässliche Fenstersperre, bleibt die Bearbeitung deaktiviert.

## Vollständiges Backup erstellen

1. Entsperre den richtigen Datenbestand und prüfe stichprobenartig Kurs und Personen.
2. Wähle oben **Backup**. Offene gültige Eingaben werden zuerst abgeschlossen
   und gespeichert. Bei einer ungültigen Eingabe oder einem Speicherfehler
   startet kein Download.
3. Die Sicherung wird mit dem aktuellen lokalen Schutz verschlüsselt. Bei eingerichtetem Codezugang öffnen das aktuelle Passwort oder der zugehörige Code die Datei.
4. Prüfe anschließend im Downloadordner, ob eine Datei wie
   `notenverwaltung_backup_<Zeitstempel>.enc.json` tatsächlich vorhanden ist.
5. Bewahre die Datei sicher auf und halte das zugehörige Passwort und den
   gegebenenfalls eingerichteten Code getrennt von der Datei fest.

Die Meldung **„Backup-Download gestartet“** bestätigt nur, dass der Browser den
Download angestoßen hat. Eine sichtbare Datei bestätigt nur ihre Anwesenheit. Ob sie
lesbar und vollständig ist, zeigt erst eine kontrollierte Wiederherstellungsprobe in einem getrennten Testbestand.

## Backup wiederherstellen

Erstelle vor jeder Wiederherstellung zuerst ein Backup des aktuellen
Zielbestands. Öffne dann **Import / Export** und dort **Backup wiederherstellen**.

1. Entscheide vor der Dateiauswahl zwischen den beiden Verfahren:
   - Ohne Häkchen wird der Zielbestand nach Bestätigung vollständig ersetzt.
   - Mit **Merge-Modus** werden Quelle und Ziel zusammengeführt. Bei gemeldeten
     Konflikten bleiben die vorhandenen lokalen Werte erhalten.
2. Wähle die Backup-Datei aus.
3. Gib das damalige Passwort der Datei ein. Bei einer neuen Sicherung mit Codezugang kannst du im Passwortdialog auch **Zugang wiederherstellen** und den zugehörigen Code wählen.
4. Prüfe die angezeigten Mengen und das genannte Zielverfahren.
5. Bestätige die Übernahme. Beim vollständigen Ersetzen folgt eine zweite Warnung.
6. Sperre oder lade die Anwendung danach neu und kontrolliere wichtige Inhalte.

Das Quellpasswort entschlüsselt nur die ausgewählte Sicherungsdatei. Der übernommene
Bestand wird anschließend mit dem bereits eingerichteten Passwort des Zielbrowsers
gespeichert. Ein eingerichteter lokaler Code und seine Generation bleiben beim normalen Import ebenfalls erhalten. Beide Passwörter dürfen verschieden sein. Bei einem neuen Zielbrowser richtest du daher zuerst ein Zielpasswort ein und gibst beim Import zusätzlich das Passwort des Quellbackups ein.

**Vollständig ersetzen** übernimmt auch die gesicherten globalen Halbjahres-/Semestergrenzen
und Bezeichnungen für Sek I und Sek II. Fehlen die Zeiträume oder Bezeichnungen
einer Stufe in einer älteren Sicherung vollständig, werden die entsprechenden
lokalen Einstellungen dieser Stufe soweit vorhanden ergänzt.
**Zusammenführen** behält die lokal eingestellten globalen Zeiträume und Bezeichnungen bei. Prüfe die
Zeiträume und Bezeichnungen nach der Wiederherstellung.

## Ein falsches Jahr verhindert den Start

Bei älteren Beständen ohne Wiederherstellungscode kann ein Tippfehler wie **11.03.0207** ein ungültiges Halbjahr erzeugt haben. Wenn der Start nach der Passworteingabe **Verschlüsselten Originalbestand sichern** anbietet, geh so vor.

1. Sichere `notenverwaltung_original.enc.json` und bewahre die Datei unverändert auf. Der Browserbestand bleibt gesperrt.
2. Wähle genau die eben gesicherte Datei, gib dein bisheriges Passwort erneut ein und klicke auf **Originalkopie prüfen**.
3. Wähle für jede betroffene Leistung das richtige Datum anhand deiner Unterlagen. Prüfe jeweils altes und neues Datum sowie Halbjahr. Bei Unsicherheit wähle **Reparatur abbrechen**.
4. Wähle **Reparierte Kopie herunterladen**. Bewahre `notenverwaltung_repariert.enc.json` getrennt vom Original auf. Beide Dateien verwenden das bisherige Passwort.
5. Richte die Anwendung in einem **separaten, leeren Browserprofil** ein. Öffne dort **Import / Export → Backup wiederherstellen** und wähle die reparierte Datei ohne Merge-Modus. Prüfe nach einem Neustart mit dem Passwort des Zielprofils insbesondere die betroffenen Leistungen, Noten, Festsetzungen, Gutachten und Archive.

Die Reparatur ist auf automatisch zugeordnete Leistungen aktiver Kurse begrenzt. Falls keine sichere Kopie erstellt werden kann, bewahre den Browserbestand und die Originaldatei auf. Die Anwendung ersetzt den Browserbestand bei der Reparatur nie.

## Welches Austauschformat ist richtig?

| Format | Zweck | Wieder in die Anwendung einlesen? | Schutz |
| --- | --- | --- | --- |
| **Verschlüsseltes Backup** (`.enc.json`) | Vollständiger Datenbestand mit Personen, Kursen, Leistungen und Archiven | Ja, über **Backup wiederherstellen** | Verschlüsselt; damaliges Passwort oder eingerichteter Code erforderlich |
| **CSV für Import** (`.csv`) | Kurs-, Personen- und Zuordnungsdaten austauschen oder gesammelt erfassen | Ja, über **CSV-Import** | Nicht verschlüsselt; keine vollständige Notensicherung |
| **Excel für Kolleg:innen** (`.xlsx`) | Lesbare Notenübersicht weitergeben; ein Arbeitsblatt je Kurs | Nein | Nicht verschlüsselte Excel-Arbeitsmappe |

Der Excel-Export ist eine echte XLSX-Arbeitsmappe. Zahlen bleiben Zahlen,
Namen und andere Texte werden als Text gespeichert. Die Datei ist als Leseansicht gedacht. Für einen Import in
die Notenverwaltung verwende CSV; für eine vollständige Sicherung ausschließlich
das verschlüsselte Backup. CSV- und Excel-Dateien können personenbezogene Daten
im Klartext enthalten und müssen entsprechend geschützt werden.

Fehlen in einer CSV-Zeile mit Schülerkennung die Namen, prüfe die angezeigte
Zeilennummer. Ist die Kennung bereits gespeichert oder durch andere Zeilen
eindeutig zugeordnet, kannst du die Kursanmeldung mit **Trotz Fehler übernehmen
(mit Warnung)** bestätigen. **Fehlerhafte Zeilen überspringen** lässt die betroffenen
Zeilen aus. Kann die Anwendung die Kennung nicht zuordnen, ergänze die Namen
in der Datei und starte den Import erneut. Fehlende Kursangaben ergänzt die Anwendung aus den ausgewählten Zeilen derselben Kurskennung, sofern sie dort eindeutig sind.

Ändert ein CSV-Import das schriftliche 3. Prüfungsfach einer bereits
eingeschriebenen Person, prüfe in der Vorschau den Namen, den Kurs und den
Wechsel. Bei gleichen Namen im Kurs prüfe auch die Kennung. Bei **Ja → Nein** sind schriftliche Leistungen in Q4 nicht mehr vorgesehen,
bei **Nein → Ja** sind sie wieder vorgesehen. Für die Wertung gelten die aktiven Kategorien und die Kursgewichtung. Die Noten bleiben gespeichert.
Bei **Nein** zeigt die Tabelle für die Klausur „nicht vorgesehen“ und für
den schriftlichen Q4-Durchschnitt einen Strich. Ein vorhandener Altwert
bleibt als interner Hinweis sichtbar. Im Schülerbericht erscheint er nicht.
**Änderungen übernehmen** speichert den gesamten ausgewählten Import.
**Abbrechen** verwirft ihn einschließlich neuer Anmeldungen.

## Auf ein anderes Gerät umziehen

1. Erstelle auf dem Quellgerät aus dem richtigen Browserprofil ein neues Backup
   und prüfe die heruntergeladene Datei.
   Vor dem Versionswechsel alle Fenster der alten Fassung schließen.
2. Übertrage eine frische endgültige `Notenverwaltung.html` und die verschlüsselte
   Backup-Datei auf sicherem Weg. Übermittle das Backup-Passwort getrennt.
3. Öffne auf dem Zielgerät Version 1.7.0 oder neuer im vorgesehenen Browser.
   Richte das Zielpasswort ein und sichere und bestätige den neuen lokalen Code.
4. Stelle das Backup wie oben beschrieben wieder her. Auf einem leeren Ziel ist
   **vollständig ersetzen** in der Regel die passende Wahl.
5. Lade neu, entsperre mit dem Zielpasswort und vergleiche Kurse, Personen,
   Leistungen, Noten und Archive stichprobenartig mit der Quelle. Prüfe außerdem
   die übernommenen Halbjahres-/Semestergrenzen und Bezeichnungen für Sek I und Sek II.

Das Kopieren der HTML-Datei, Git oder eine Ordnersynchronisierung übertragen die
Browserdaten nicht. Für den Datenumzug ist die verschlüsselte Backup-Datei nötig.

## Eine ganze Klasse drucken

1. Öffne **Stammdaten** und wähle unter **Stammklasse filtern** die Klasse aus.
2. Prüfe Personenzahl und Halbjahr. Mit **Zeitraum ändern** erreichst du die Halbjahreswahl. Falls noch eine Suche oder ein Kursfilter aktiv ist, wähle **Namens- und Kursfilter aufheben**.
3. Wähle **Ganze Klasse drucken**. Jede Person mit aktueller Einschreibung erhält eine eigene Notenübersicht. Ehemalige Mitglieder einer gleichnamigen Klasse bleiben außen vor.

Für eine Teilgruppe oder für Personen aus dem Archiv nutze **Berichte für angezeigte Personen**. Prüfe dabei die gefilterte Namensliste.

Die Spalte **Gewichtung** zeigt den Faktor der einzelnen Leistung. Eine Leistung mit ×2 zählt innerhalb derselben Bewertungsgruppe doppelt so viel wie eine mit ×1.

## Eine veraltete Stammklasse korrigieren

Steht bei der heutigen 8n noch 7n, wähle unter **Stammdaten → Stammklasse filtern** die **7n**. Hebe zusätzliche Filter auf und öffne **Stammklasse korrigieren**. Prüfe die vorgeschlagene **8n** und entferne bei Ausnahmen das Häkchen. Mit **Änderungen übernehmen** speicherst du die Auswahl. Danach ist die 8n zum Drucken ausgewählt.

Die Vorschau berücksichtigt Personen mit aktiver Einschreibung im laufenden Schuljahr. Kurse und Archiv bleiben erhalten. Den regulären **Schuljahreswechsel** verwendest du nur, wenn du auch die bisherigen Kurse archivieren und Nachfolgekurse anlegen möchtest.

Beim regulären Wechsel schlägt der Assistent für Klassen der Jahrgänge 5 bis 9 mit einem Buchstaben die nächste Stufe vor. Prüfe die **Stammklassen-Vorschau**, bevor du den Wechsel bestätigst. Bei mehreren Schuljahren zeigt die Notenübersicht das Jahr neben jeder Klasse an. Ein Strich bedeutet, dass die frühere Stammklasse fehlt oder die Angaben einander widersprechen.

## Jahresnote in Sek I drucken

Öffne unter **Stammdaten** die **Details** einer Person oder **Berichte für angezeigte Personen**. Wähle im zweiten Halbjahr **H2** für die Jahresgesamtnote. Bei einem aktiven Kurs reicht dafür schon eine Note aus H1 desselben Schuljahrs. Mit **Alle Halbjahre** siehst du im Ausdruck auch die freigegebenen Einzelnoten aus H1.

## AT und ST prüfen und ändern

Direkt nach **Ø Mündlich** stehen **Ø AT** und **AT**, nach **Ø Schriftlich** folgen **Ø ST** und **ST**. Durchschnitt und Teilnote haben jeweils die Farbe ihres eigenen Werts. Unbewertete Felder bleiben neutral.

Über **Durchschnitte anordnen** kannst du eine Spaltengruppe auswählen und mit **←** oder **→** verschieben. Durchschnitt und Teilnote bleiben zusammen. Die Reihenfolge gilt für den Kurs und wird auch beim Excel-Export verwendet. **Standard** setzt nur die Anordnung der Durchschnittsspalten zurück.

Neben **Ø AT** und **Ø ST** zeigt die Notentabelle die ganze Teilnote und ihren Anteil am Gesamtwert. **Auto** rundet den genauen Durchschnitt ab 0,5 auf. Wähle im Feld **AT** oder **ST** eine andere ganze Zahl, um die Teilnote für diese Person im Kurs festzulegen. Die Kennzeichnung **manuell** bleibt auch nach neuen Einzelnoten bestehen. Mit **Auto** verwendest du wieder den aktuellen Vorschlag.

Beispiel für einen Grundkurs mit einer Klausur

| Ø AT | AT | Ø ST | ST | Rechenwert |
| ---: | ---: | ---: | ---: | ---: |
| 10,50 | 11 | 8,00 | 8 | 10,00 |
| 10,50 | 10 manuell | 8,00 | 8 | 9,33 |

Den Rechenwert bilden nur die ganzen Teilnoten. Bei ausgeblendeten Leistungen zeigt der Ausdruck den Gesamtwert ohne zusätzliche Teilnoten, damit keine verborgenen Einzelnoten erkennbar werden. **Festgesetzt** bleibt deine gesonderte Entscheidung. In Sek I bezieht sich die Änderung im zweiten Halbjahr auf die Jahresnote aus allen Einzelbewertungen von H1 und H2. Die eigene H1-Teilnote bleibt unabhängig davon.

Unter **Einstellungen → Bewertung** legst du für jede Kategorie **AT** oder **ST** fest. Prüfe eigene Kategorien nach dem Umstieg. **Sonstiges** ist zunächst dem AT zugeordnet. In der Oberstufe gehören auch schriftliche Kurzkontrollen in den AT. Wenn du sie in der Sek I dem ST zurechnest, verwende dafür eine eigene Kategorie. Die Zuordnung gilt kursübergreifend.

Mit **Löschen** entfernst du unbenutzte Kategorien. Ordne vorhandene Leistungen zuerst um und stelle den Anteil der Kategorie in allen Vorlagen auf 0 %. Benötigte Klausur- und Archivverweise bleiben geschützt. Beim Löschen entfallen auch die Unterkategorien.

## Notentabelle und Klausurkorrektur

Wenn beim Anlegen oder Bearbeiten einer Leistung ein Hinweis zum Schuljahr erscheint, prüfe die Jahreszahl im Feld **Datum**. Das gilt auch bei manueller Halbjahreswahl. Korrigiere das Datum oder leere das Feld vollständig. Dein Entwurf bleibt dafür geöffnet. Bei automatischer Zuordnung ohne Datum gilt für eine neue Leistung das aktuelle Halbjahr, für eine bestehende das zuletzt gespeicherte.

Liegt das Ziel außerhalb des aktuellen und nächsten Halbjahrs, prüfe die Rückfrage. Mit **Abbrechen** kannst du den Entwurf korrigieren. Hast du ein falsches Halbjahr bereits bestätigt, öffne im aktiven Kurs **Leistungen verwalten → Zeitraum korrigieren**. Wähle die Leistung, berichtige das Datum oder wähle das aktuelle oder nächste Halbjahr und klicke auf **Speichern**. Noten und Gutachten bleiben erhalten.

Klicke auf den Titel einer Leistung, um die Verteilung und offene Bewertungen zu sehen. Bei manueller Sortierung kannst du eine Spalte am Kopf verschieben. Ein leeres Notenfeld bleibt offen. Gültige 0 Punkte zählen mit.

1. Wähle bei einer schriftlichen Leistung **Gutachten** am Spaltenkopf oder in der Leistungsliste. Ist die Schaltfläche oder der Reiter **Klausuren & Gutachten** gerade deaktiviert, warte, bis die Tabelle die Änderung an den Leistungen oder der Spaltenfolge abgeschlossen hat. Unter **Einrichten** erfasst du Aufgaben und erreichbare Punkte. Prüfe Schlüssel und Sprachanteil und bestätige die Einrichtung.
2. Trage die Punkte in der **Kursübersicht** ein. Ein Klick auf den Namen öffnet die **Einzelkorrektur**. Prüfe die Sprachnote und entscheide, welche Sprachtexte mitgedruckt werden dürfen. **Nächste offene Arbeit** führt zur nächsten unvollständigen Korrektur.
3. Der Bogen speichert den Entwurf automatisch. Vergleiche das berechnete Ergebnis mit der Tabellennote. Mit **Note übernehmen** bleibst du bei der Person. **Übernehmen und weiter** überträgt die Note und öffnet die nächste Arbeit. Kontrolliere beim Überschreiben die Vorschau.
4. **Gutachten drucken** druckt den aktuellen Stand, auch als Entwurf. **Letzten bestätigten Stand drucken** verwendet die gespeicherte Rückmeldung der letzten Übernahme. Die Auswahl in der Kursübersicht gilt für Sammelübernahme und Sammeldruck. Ohne Markierung wird der ganze Kurs geprüft. Der Sammeldruck umfasst bestätigte, weiterhin passende Noten. Bei Namensgleichheit notiere die Zuordnung der Bogennummern vor dem Druck vertraulich. Sie gilt nur für diesen Ausdruck. Prüfe vor der Weitergabe Namen, aktuelle Kommentare und Seiten. PDF-Dateien liegen außerhalb des verschlüsselten Bestands.

Mit **Schließen** oder **Escape** kehrst du zur Notentabelle zurück. **Escape** schließt zuerst die Sprachmatrix oder eine offene Rückfrage. Bleibt der Bogen geöffnet, prüfe die Meldung im Dialog. Korrigiere ungültige Punkte, bestätige die Einrichtung oder wähle bei einem Speicherfehler **Erneut versuchen**.

Im Reiter **Klausuren & Gutachten** kannst du den gleichen Bogen öffnen, Kurs und Leistung wechseln und den Schnellrechner verwenden. Entfernst du im Dialog die Aufgabe, nach der du im Reiter gefiltert hast, siehst du dort automatisch wieder **Alle Aufgaben**. Die ausgewählten Personen bleiben markiert.

Oben wählst du **Hinweise mit Puls**, **Nur Hinweise** oder **Hilfe aus**. Die Auswahl bleibt in diesem Browser gespeichert. Pflichtfelder und Fehler bleiben immer sichtbar.

In neuen Beständen beginnt das zweite Halbjahr der Oberstufe am 1. Januar. Prüfe bei bestehenden Beständen unter **Einstellungen → Schuljahr und Zeiträume** die Stichtage. Beim Zusammenführen zweier Sicherungen können unterschiedliche Stichtage oder Gewichte die Auswertung verändern. Brich bei Unklarheiten ab und bewahre beide Originale auf.

## Kurssymbole und Kurse ohne Leistungen

Beim Anlegen eines Kurses und unter **Kurse → Kurs bearbeiten → Allgemeines**
steht die Auswahl **Kurssymbol** bereit. **Automatisch nach Fach** schlägt etwa
Blatt für Biologie, Globus für Geografie und Buch für Sprachen vor. Für andere
Fächer gibt es weitere Symbole; alternativ wählst du eines selbst aus. Die
Vorschau zeigt das Ergebnis. Im bestehenden Kurs wird die Auswahl sofort gespeichert.

Die eigene Auswahl bleibt nach Neuladen, in verschlüsselten Backups und im
Nachfolgekurs erhalten. Beim Zusammenführen gilt für vorhandene Kurse die
lokale Auswahl. Eine CSV-Datei überträgt keine Symbolwahl.

In der Sek-I-Notenansicht werden zugeordnete Schüler:innen bereits angezeigt,
wenn noch keine Leistung angelegt ist. Die Namenssuche funktioniert auch dort.

## Archivierten Kurs wiederherstellen

Wähle unter **Kurse → Archivierte Kurse** beim gewünschten Kurs **Wiederherstellen**.
Falls sich die Zuordnung einer Leistung ändert, zeigt die Vorschau den bisherigen
und den neuen Zeitraum. Beginnt Q4 jetzt im Januar, kann etwa die Klausur vom
15. Januar aus Q3 nach Q4 wechseln. Eigene Kursstichtage gelten weiterhin.
Manuell zugeordnete Leistungen und Leistungen ohne Datum bleiben im bisherigen Zeitraum.

Bei Abbruch bleibt der Kurs archiviert. Prüfe nach der Übernahme die Rechenwerte
beider Zeiträume. Festgesetzte Punktzahlen und bestätigte Gutachten bleiben erhalten.

## Hinweis zum aktuellen Prüfstand

Der aktuelle technische Stand, die noch ausstehenden Desktopfälle und die
Grenzen stehen in [ABNAHME.md](ABNAHME.md). Frühere persönliche Stichproben
belegen nur ihre jeweils genannte Fassung. Ein Geräteumzug benötigt eine
kontrollierte Wiederherstellungsprobe im Zielbrowser und eine aufbewahrte
Quellsicherung.
