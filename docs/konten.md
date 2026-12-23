# Konten und Anmeldung

[← Zurück zur Übersicht](../README.md)

## Konten und Einladungen

- **Neue Installation:** Die Einrichtung legt mit dem Code aus dem Log das erste Admin-Konto an.
- **Gemeinsames Passwort (optional):** Ist eins gesetzt (Einstellungen oder `APP_PASSWORD`), melden sich
  alle mit ihrem Namen und diesem Passwort an. Wer als Erstes unter *Mein Profil* ein eigenes Passwort
  festlegt, wird Admin, falls es noch keinen gibt.
- **Einladen:** Jedes Mitglied kann unter *Jemanden einladen* einen Einmal-Link erzeugen und per
  Messenger, Mail oder Teilen-Menü verschicken (7 Tage gültig). Beim Öffnen vergibt die Person
  ihren Namen und ein Passwort.
- **Alte Namen:** Wer bisher mit dem gemeinsamen Passwort unter einem Namen angemeldet war, behält
  seine Rezepte – entweder selbst im Profil ein Passwort setzen oder in der *Verwaltung* „Einladen“
  neben dem Namen wählen.
- **Passwort vergessen:** Admin erzeugt in der *Verwaltung* einen Reset-Link (2 Tage gültig).
- **Gemeinsames Passwort abschalten:** in der *Verwaltung*, sobald alle ein eigenes haben.
- Passwort ändern oder „Andere Geräte abmelden“ meldet alle anderen Sitzungen ab.

## Anmeldung über PocketID (OpenID Connect)

Optional zusätzlich zum Passwort: Beim Anbieter (PocketID oder ein anderer OpenID-Connect-Dienst)
einen Client mit der Rückleitungs-Adresse `<ORIGIN>/login/oidc/callback` anlegen und in `.env`
`OIDC_ISSUER`, `OIDC_CLIENT_ID` und `OIDC_CLIENT_SECRET` setzen (siehe [`.env.example`](../.env.example)).
Dann erscheint auf der Anmeldeseite „Mit PocketID anmelden“.

- Bestehende Konten verknüpft man unter *Mein Profil* → „Mit PocketID verknüpfen“; Rezepte und Rolle bleiben.
  Standardmäßig kommen nur so verknüpfte Konten hinein.
- Mit `OIDC_AUTO_CREATE=1` bekommt, wer sich zum ersten Mal so anmeldet, automatisch ein Konto mit dem Namen
  vom Anbieter (bei Gleichstand nummeriert). Wer hinein darf, regelt dann allein der Anbieter – für PocketID
  mit erlaubten Gruppen kann man es bedenkenlos einschalten, für große öffentliche Anbieter nicht.
- Ein verknüpftes Konto zählt als eigener Zugang: Es bleibt angemeldet, wenn das gemeinsame Passwort
  abgeschaltet wird, und ist über das gemeinsame Passwort nicht mehr erreichbar.
- Gibt es noch keinen Admin, wird das erste Konto mit eigenem Zugang Admin – mit `OIDC_AUTO_CREATE=1` auch über PocketID.
- Mit `OIDC_ONLY=1` geht Anmelden **nur noch** über den Anbieter: Wer nicht angemeldet ist, landet ohne
  Zwischenschritt dort. Passwort-Anmeldung, gemeinsames Passwort, Einladungen und Reset-Links sind abgeschaltet.
  Nach dem Abmelden zeigt die Anmeldeseite nur „Mit PocketID anmelden“ (sonst würde der Anbieter gleich wieder
  anmelden). Vorher alle bestehenden Konten verknüpfen – Sitzungen nicht verknüpfter Konten gelten nicht mehr.
  Fällt der Anbieter aus, kommt niemand hinein; zum Zurückschalten die Variable wieder entfernen.
