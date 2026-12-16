# E-Redes (Portugal)

Viertelstündlicher Stromverbrauch portugiesischer E-Redes-Smart-Meter.

## Voraussetzungen

Sie benötigen einen Smart Meter (contador inteligente) in Portugal, ein Konto im [E-Redes Balcão Digital](https://balcaodigital.e-redes.pt) und die CPE Ihres Zählers (PT0002…, auf der Rechnung).

## Konfiguration

Öffnen Sie den Tab **Konfiguration** und geben Sie E-Mail, Passwort, CPE und das Aktualisierungsintervall ein (mindestens 15 Minuten, standardmäßig eine Stunde). Mit **E-Redes-Verbindung testen** prüfen Sie das Konto. Fügen Sie den Zähler danach im Tab **Erkennung** hinzu.

## Verwendung

Der Zähler liefert drei Werte: Verbrauch der letzten Viertelstunde (kWh), Durchschnittsleistung (kW) und Tagesverbrauch (kWh, Tageswechsel um Mitternacht portugiesischer Zeit). Jede Viertelstunde wird mit eigenem Zeitstempel im Verlauf gespeichert, auch wenn E-Redes sie verspätet veröffentlicht.

## Szenen und Dashboards

- **Auslöser „Neue Verbrauchsdaten“**: wird nach jeder Aktualisierung mit neuen Viertelstunden ausgelöst; Variablen: kWh, Leistung, Verbrauch heute, Anzahl der Viertelstunden.
- **Aktion „Verbrauch aktualisieren“**: ruft die Daten sofort ab; Ausgaben: neue Viertelstunden, letzte kWh, Leistung.
- **Widget „Stromverbrauch“**: Leistung, Verbrauch heute, Aktualität der Daten und eine Aktualisieren-Schaltfläche.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-e-redes-portugal/issues). Ihr Passwort wird nur an E-Redes gesendet und von Gladys gespeichert.
