# Rezeptkiste

Familien-Rezeptbuch zum Selbsthosten: Rezepte abfotografieren (Kochbücher, Karteikarten, Ausdrucke,
Handschrift), per KI in ein einheitliches Format bringen, prüfen, durchsuchen und zusammen nutzen.
Die Originalfotos bleiben immer erhalten.

> **English:** Self-hosted family recipe box. Snap a photo of a recipe page and an AI model (Gemini,
> Claude or any OpenAI-compatible API) extracts ingredients and steps. Serving scaler, cooking timers, leftover finder, PDF export.
> SvelteKit + SQLite, runs with Docker. The user interface is German only.

## Was sie kann

- **Erfassen:** Foto(s) einer Rezeptseite (auch mehrere Seiten oder mehrere Rezepte pro Seite), PDF (auch
  eingescannt, bis 12 MB und 50 Seiten, per Upload oder Link), Text einfügen
  oder Webseite importieren. Die KI liest Titel, Zutaten, Schritte, Zeiten und Kategorien aus – auch
  Fraktur und alte Handschrift.
- **Kochen:** Portionsrechner, Umrechnung alter und amerikanischer Einheiten, Schritte abhaken,
  Timer für Zeitangaben („50 Minuten backen“), Bildschirm bleibt an.
- **Backen:** Brot (oder Pizzateig) über Stunden begleiten – Phasen aus den Schritten, Countdown auf der
  Startseite, Fotos vom Vorteig-Glas, auf Wunsch ein Backprotokoll.
- **Finden:** Suche, Filter nach Gang, Kategorien und Zeit, „Was koche ich heute?“-Würfel und die
  **Restekiste** („Ich habe noch Zucchini und Feta …“).
- **Teilen:** PDF (passt meist auf eine Seite) zum Ansehen, Drucken oder Weiterschicken.
- **Familie:** eigene Konten per Einladungslink, „Rezept von Oma Hilde“, Foto vom fertigen Gericht.
- Läuft als PWA auf dem Handy, hell und dunkel.

Konzept und Hintergründe: [KONZEPT.md](KONZEPT.md)

## Ausprobieren (ohne API-Key)

Voraussetzung: Docker mit Compose.

```bash
git clone https://github.com/asautermeister/rezeptkiste.git
cd rezeptkiste
cp .env.example .env
```

In `.env` setzen: `SESSION_SECRET=` mit einem Wert aus `openssl rand -base64 48` und `EXTRACTOR=mock`. Dann:

```bash
docker compose up -d app
```

Die App läuft auf <http://localhost:3000> und startet mit der **Einrichtung**: Den Einrichtungs-Code zeigt
`docker compose logs app`. Damit legst du dein Admin-Konto an; danach geht es Schritt für Schritt durch die
Einstellungen (Funktionen, KI-Anbieter, Anmeldung, …) – jeder Schritt lässt sich
überspringen. `mock` erkennt keine echten Fotos, sondern liefert immer ein Beispielrezept.

### Einstellungen

Fast alles lässt sich in der App unter *Verwaltung → Einstellungen* ändern und wirkt sofort, ohne Neustart.
Werte von dort gehen den Umgebungsvariablen vor; bei jedem Feld steht, woher der Wert gerade kommt, und
„Zurücksetzen“ macht wieder die Umgebungsvariable gültig. API-Keys und Tokens werden verschlüsselt
gespeichert (Schlüssel aus `SESSION_SECRET`), das gemeinsame Passwort nur als Hash – ein Datenbank-Backup
allein verrät sie nicht. Nur in der Umgebung bleiben `ORIGIN`, `SESSION_SECRET`, `DATA_DIR`, die
Proxy-Einstellungen, `GEMINI_ENDPOINT` und `WEBIMPORT_ALLOW_PRIVATE`.
Unter *Funktionen* schaltest du ein, was ihr nutzen wollt (Backen, Restekiste, Würfeln, öffentliche Seite,
PocketID, Mealie, Wochenplan, Einkaufsliste). Wochenplan und Einkaufsliste sind anfangs aus; die Einkaufsliste
entsteht aus dem Wochenplan und braucht ihn. Ausgeschaltetes verschwindet aus Menüs und Knöpfen, die Einstellungen dazu werden
ausgeblendet; gespeicherte Daten bleiben. Per Umgebung z. B. `FEATURE_BACKEN=0` (siehe `.env.example`).
Der Wochenplan rechnet „heute“ in der Zeitzone des Servers – im Container meist UTC. Mit `TZ=Europe/Berlin`
in der `.env` beginnt der neue Tag um Mitternacht deutscher Zeit.
Wer sich ausgesperrt hat (z. B. mit falschen PocketID-Daten und „Nur über den Anbieter“), setzt
`SETTINGS_SAFE_MODE=1`: Dann gelten bis zum Entfernen nur die Umgebungsvariablen.

## Betrieb

Die Rezeptkiste ist ein einzelner Container, der nur HTTP spricht (Port 3000). Für den Einsatz mit Handys
gehört **HTTPS** davor – ohne funktionieren Teilen, „Bildschirm bleibt an“ und die Installation als App
nicht, und Passwörter gingen unverschlüsselt durchs Netz. Dafür gibt es zwei Wege:

| | A: alles in Docker | B: vorhandener Webserver |
|---|---|---|
| Für wen | eigener Server oder Rechner, auf dem noch kein Webserver läuft | es läuft schon Caddy, nginx, Traefik o. ä. (z. B. für andere Dienste) |
| Datei | [`examples/docker-compose.yml`](examples/docker-compose.yml) | [`compose.yaml`](compose.yaml) |
| HTTPS | Caddy-Container holt das Let's-Encrypt-Zertifikat selbst | macht der vorhandene Webserver |
| Klon nötig | nein, nur die eine Datei + `.env` | ja (oder `compose.yaml` + `.env.example` kopieren) |

In beiden Fällen braucht es eine (Sub-)Domain, deren DNS auf den Rechner zeigt. Zu Hause hinter einem
Router heißt das: Ports 80 und 443 an den Rechner weiterleiten (bei wechselnder IP mit DynDNS).
Wer die App nur im Heimnetz oder per VPN (z. B. Tailscale) nutzt, kann sich das Zertifikat auch anders
besorgen – wichtig ist nur, dass `ORIGIN` genau der Adresse im Browser entspricht.

### A: Alles in Docker (mit Caddy)

```bash
mkdir rezeptkiste && cd rezeptkiste
curl -fsSLo docker-compose.yml https://raw.githubusercontent.com/asautermeister/rezeptkiste/main/examples/docker-compose.yml
curl -fsSLo .env https://raw.githubusercontent.com/asautermeister/rezeptkiste/main/.env.example
chmod 600 .env
```

In `.env` eine Zeile `DOMAIN=rezepte.example.org` ergänzen und `APP_PASSWORD`, `SESSION_SECRET`
(`openssl rand -base64 48`) und den API-Key ausfüllen (`ORIGIN`, Port und Proxy-Einstellungen
setzt die Beispieldatei selbst). Dann:

```bash
docker compose up -d
```

Nach einigen Sekunden läuft die App unter `https://rezepte.example.org`. Die Beispieldatei startet drei
Container: die App (von außen nicht erreichbar), Caddy (Ports 80/443) und das nächtliche Backup nach `./backups`.

### B: Hinter einem vorhandenen Webserver

```bash
git clone https://github.com/asautermeister/rezeptkiste.git
cd rezeptkiste
cp .env.example .env
chmod 600 .env
```

In `.env` mindestens ausfüllen:

| Variable | Bedeutung |
|---|---|
| `ORIGIN` | öffentliche Adresse, z. B. `https://rezepte.example.org` |
| `APP_PASSWORD` | gemeinsames Start-Passwort für die Familie |
| `SESSION_SECRET` | `openssl rand -base64 48` |
| `GEMINI_API_KEY` | von <https://aistudio.google.com/apikey> (oder `EXTRACTOR=claude` + `ANTHROPIC_API_KEY`) |
| `ADDRESS_HEADER` | `X-Forwarded-For` (hinter einem Proxy; sonst sieht die Login-Sperre nur dessen Adresse) |
| `HOST_PORT` | freier Port, an den der Webserver weiterleitet (Standard 3000) |

Alle weiteren Einstellungen sind in [`.env.example`](.env.example) beschrieben. Starten:

```bash
docker compose up -d
curl -sI http://127.0.0.1:3000/login | head -1     # → HTTP/1.1 200 OK
```

Die App lauscht nur auf `127.0.0.1`; der Webserver leitet die Domain dorthin weiter. Beispiel für Caddy:
[`deploy/Caddyfile.example`](deploy/Caddyfile.example). Wichtig bei jedem Webserver: Uploads bis 260 MB
erlauben (bis zu 10 Fotos à 25 MB), bei nginx z. B. `client_max_body_size 260m;`.

Compose holt das fertige Image `ghcr.io/asautermeister/rezeptkiste` (amd64 und arm64, also auch
Raspberry Pi 4/5). Wer lieber selbst baut: `docker compose up -d --build`.

### Updates

```bash
docker compose pull && docker compose up -d
```

Das gilt für A und B. Feste Versionen statt `latest`: `REZEPTKISTE_IMAGE=ghcr.io/asautermeister/rezeptkiste:1.5.0`
in `.env`.
Datenbank-Änderungen spielt die App beim Start selbst ein.

Automatisch per Cron: [`deploy/update-on-server.sh`](deploy/update-on-server.sh) holt neue Commits und
neue Images und startet die App nur neu, wenn sich etwas geändert hat. Docker braucht root, also in die
root-Crontab (`sudo crontab -e`):

```
*/15 * * * *  /home/USER/rezeptkiste/deploy/update-on-server.sh >> /var/log/rezeptkiste-update.log 2>&1
```

Welche Updates ankommen, bestimmt `REZEPTKISTE_IMAGE`: `…:latest` bei jedem Release, `…:main` nach jedem
Merge, `…:1.3.2` gar nicht. Ins Log kommt nur etwas, wenn aktualisiert wurde oder ein Fehler auftrat.
Wer aus dem Quellcode baut, hängt `--build` an.

### Eigene Anpassungen

Was nicht in `.env` passt (anderes Netzwerk, zusätzliche Optionen), gehört in eine
`compose.override.yaml` neben `compose.yaml` – Compose liest sie automatisch, und sie steht nicht in git.
Beispiel mit normalem Docker:

```yaml
services:
  app:
    security_opt: [no-new-privileges:true]
```

**Docker als Snap (Ubuntu):** Snap-Docker kann weder versteckte Ordner noch `/etc` lesen und startet
nicht mit `no-new-privileges`. Den Klon daher in einen normalen Ordner legen; wer die Geheimnisse
woanders aufbewahrt, setzt `REZEPTKISTE_ENV_FILE` (z. B. auf `/var/snap/docker/common/rezeptkiste/env`).

## Rezept-Erkennung und Datenschutz

Austauschbar über `EXTRACTOR` (`src/lib/server/extractor/`):

| `EXTRACTOR` | Standardmodell | Key | Kosten |
|---|---|---|---|
| `gemini` (Standard) | `gemini-3.6-flash`, bei Überlastung oder aufgebrauchtem Kontingent Fallbacks | `GEMINI_API_KEY` | kostenlose Stufe mit Tageskontingent |
| `claude` | `claude-opus-5-5` | `ANTHROPIC_API_KEY` | ca. 5–8 Cent pro Seite |
| `openai` | – (`EXTRACTOR_MODEL` setzen) | `OPENAI_API_KEY`, ggf. `OPENAI_BASE_URL` | je nach Anbieter |
| `mock` | – | – | – |

`openai` spricht jede OpenAI-kompatible Schnittstelle: OpenAI selbst, Azure OpenAI
(`OPENAI_BASE_URL=https://<ressource>.openai.azure.com/openai/v1`, Modell = Deployment-Name) oder ein
lokales Modell, z. B. Ollama (`OPENAI_BASE_URL=http://<rechner>:11434/v1`, ohne Key). Das Modell muss
Bilder verstehen und strukturierte Ausgabe (JSON Schema) unterstützen. Microsoft Copilot selbst hat keine
solche Schnittstelle; die Modelle dahinter gibt es über Azure OpenAI.

**Ausweich-KI:** Mit `FALLBACK_BASE_URL` und `FALLBACK_MODEL` (auch unter *Einstellungen → Rezept-Erkennung*)
übernimmt eine zweite, OpenAI-kompatible KI, z. B. Ollama im eigenen Netz, wenn der gewählte Anbieter sein
Kontingent aufgebraucht hat, überlastet oder nicht erreichbar ist – bei Gemini erst nach den Ausweichmodellen.
Bei falschem Schlüssel oder Modell springt sie nicht ein, damit der Fehler auffällt. Neu einordnen und „alle
übersetzen“ laufen nur über den Hauptanbieter.

**Was das Haus verlässt:** Beim Erkennen gehen die Rezeptfotos, PDFs bzw. der Text an den gewählten
KI-Anbieter, beim Neu-Einordnen und Übersetzen nur Rezepttexte. Ist eine Ausweich-KI eingerichtet, gehen bei einem
Ausfall des Anbieters dieselben Daten an sie – läuft sie im eigenen Netz (z. B. Ollama), verlässt dabei nichts das
Haus. Alles andere – Konten, Rezepte, Fotos – bleibt auf dem
eigenen Server; die App lädt keine Schriften, Skripte oder Tracker von außen. Bei der kostenlosen
Gemini-Stufe darf Google Eingaben zur Produktverbesserung nutzen; wer das nicht will, nimmt die bezahlte
Stufe, `EXTRACTOR=claude` oder ein lokales Modell über `EXTRACTOR=openai`.

Ist das Tageskontingent aufgebraucht (z. B. beim Digitalisieren eines ganzen Kochbuchs), meldet die App
das; Rezepte mit Fehler lassen sich später per „Erneut erkennen“ nachholen.
Modell, Token-Verbrauch und Rohantwort jeder Erkennung stehen in der Tabelle `jobs`.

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

### Anmeldung über PocketID (OpenID Connect)

Optional zusätzlich zum Passwort: Beim Anbieter (PocketID oder ein anderer OpenID-Connect-Dienst)
einen Client mit der Rückleitungs-Adresse `<ORIGIN>/login/oidc/callback` anlegen und in `.env`
`OIDC_ISSUER`, `OIDC_CLIENT_ID` und `OIDC_CLIENT_SECRET` setzen (siehe [`.env.example`](.env.example)).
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

### Rezepte aus Mealie übernehmen

Wer schon Rezepte in [Mealie](https://mealie.io) hat: `MEALIE_URL` und `MEALIE_TOKEN` setzen (Token in Mealie
unter *Profil → API-Tokens*). In der *Verwaltung* holt „Rezepte aus Mealie übernehmen“ dann alle Rezepte samt
Bild – ohne KI, die Felder werden direkt übertragen. Einheiten werden zugeordnet, unbekannte bleiben als
Notiz an der Zutat. Die Rezepte stehen danach auf „zu prüfen“; Gang und Kategorien ordnet bei Bedarf
„Rezepte neu einordnen“ nach der festen Liste. Ein zweiter Abgleich holt nur neue Rezepte. Mealie bleibt
unverändert (nur lesender Zugriff). Welche Endpunkte und Felder genutzt werden, steht in
[docs/mealie-api.md](docs/mealie-api.md).

### Rezepte in mehreren Sprachen

`RECIPE_LANGUAGES` (Standard `de`, auch unter *Verwaltung → Einstellungen → Sprachen*) legt fest, in
welchen Sprachen die Rezepte vorliegen – zur Wahl stehen Deutsch, Englisch, Französisch, Italienisch, Spanisch,
Niederländisch, Kroatisch/Bosnisch/Serbisch und Türkisch. Das Original bleibt immer erhalten und wird bearbeitet;
für jede weitere Sprache übersetzt die KI nach dem Erkennen und nach jeder Änderung im Hintergrund (nur der Text,
Mengen und Einheiten bleiben beim Original). Ändert sich das Original, wird die alte Übersetzung nicht mehr gezeigt,
bis die neue da ist. Ältere Rezepte übersetzt „Rezepte übersetzen“ in der Verwaltung. Jede Person wählt unter
*Mein Profil*, in welcher Sprache sie die Rezepte sieht; beim Rezept lässt sich umschalten. Die öffentliche Seite
zeigt die erste eingestellte Sprache. Ohne Einstellung bleibt alles auf Deutsch, ohne Übersetzungen; wer z. B.
Englisch dazu will, setzt `RECIPE_LANGUAGES=de,en` oder das Häkchen in den Einstellungen. Kosten: pro Rezept und
zusätzlicher Sprache eine KI-Anfrage.

### Oberfläche auf Deutsch oder Englisch

Menüs, Knöpfe und Meldungen gibt es auf Deutsch und Englisch – fest übersetzt, ohne KI. Jede Person wählt die
Sprache der Oberfläche unter *Mein Profil*, unabhängig von der Sprache der Rezepte. Für alle anderen (und die
Anmeldeseite) gilt `UI_LANGUAGE` (Standard `de`, auch unter *Verwaltung → Einstellungen → Sprachen*). Das PDF
richtet sich nach der Sprache des Rezepts. Meldungen der KI und der Hintergrund-Jobs bleiben deutsch.

### Öffentliche Rezeptseite

Mit `PUBLIC_RECIPES=1` sind alle fertigen (und noch zu prüfenden) Rezepte unter `/oeffentlich` ohne Anmeldung
lesbar – als schlichtes HTML ohne JavaScript, mit Suche, Gang-Filter und Druckansicht. Bearbeiten geht dort nicht,
Namen der Familienmitglieder und Erkennungs-Rohtexte erscheinen nicht. Fotos nur, wenn `PUBLIC_PHOTOS` gesetzt ist:
`1` zeigt Fotos vom fertigen Gericht, `alle` auch die Fotos der Vorlagen (z. B. handgeschriebene Karten);
Originaldateien werden nie ausgeliefert. Suchmaschinen werden weiterhin per `X-Robots-Tag: noindex` ferngehalten –
wer den Link kennt, kann aber alles lesen.


## Backen

Bei Rezepten mit Zeitangaben in den Schritten gibt es den Knopf **🍞 Backen**. Jeder Schritt mit einer Zeit
wird eine Phase (z. B. Levain 10 Std., Stockgare 4 Std., Stückgare); die Dauer lässt sich vor dem Start
anpassen, Phasen lassen sich weglassen. Auf der Startseite steht dann oben „Wird gerade gebacken“ mit der
Restzeit der laufenden Phase („fertig in 4:34 h · 21:05“). Ist die Zeit um, zeigt die Kachel und die Seite
des Backvorgangs einen Hinweis; mit „Weiter“ startet die nächste Phase. Mehrere Backvorgänge können
gleichzeitig laufen. Fotos (z. B. vom Glas mit dem Vorteig) und eine Notiz hängen am Backvorgang. Am Ende
kommt er ins **Backprotokoll** oder wird gelöscht. Jede Person sieht nur ihre eigenen Backvorgänge.

Eine Benachrichtigung aufs Handy gibt es nicht – die Rezeptkiste ist eine Webseite. Den Hinweis sieht man,
sobald man sie öffnet.

## Was koche ich heute?

Der Würfel auf der Startseite zieht ein zufälliges **Hauptgericht** (Filter: vegetarisch, bis 30 Min.).
Den Gang bestimmt die Erkennung bei neuen Rezepten; süße Hauptgerichte wie Kaiserschmarrn oder
Dampfnudeln zählen dazu, Pudding nicht. Für ältere Rezepte einmalig in der *Verwaltung*
„Rezepte neu einordnen“ (siehe unten). Korrigieren geht beim Bearbeiten.

## Kategorien

Kategorien kommen aus einer festen Liste in Gruppen – Ernährung, Küche, Hauptzutat, Art & Zubereitung,
Anlass & Saison (`src/lib/tags.ts`, mit Synonymen: „BBQ“ wird „Grillen“, „Cookies“ wird „Plätzchen“).
Der Gang ist ein eigenes Feld, „schnell“ ergibt sich aus den Zeiten; beides ist keine Kategorie.
Freie Schlagwörter („Omas Liebling“) bleiben möglich und stehen im Filter unter „Weitere“.

Neue Rezepte bekommen Gang und Kategorien bei der Erkennung. Ältere ordnet die KI auf Knopfdruck in der
*Verwaltung* neu ein („Rezepte neu einordnen“, nur Text, keine Fotos); freie Schlagwörter und ein schon
gesetzter Gang bleiben dabei. Ändert sich die Liste wesentlich, `TAG_VERSION` erhöhen – dann bietet die
Verwaltung die Neu-Einordnung wieder an.

## Backup

**In der App** (Verwaltung → Backup): „Backup herunterladen“ liefert alles – Datenbank mit Rezepten, Konten und
Einstellungen sowie alle Fotos – als eine `.tar`-Datei. „Backup einspielen“ lädt so eine Datei in Stücken hoch
(darum auch hinter Proxys mit Größengrenze), prüft sie vollständig und ersetzt dann alle Rezepte, Konten und
Einstellungen; Fotos werden nur ergänzt. Abgelehnt werden fremde oder beschädigte Dateien, Backups aus einer
neueren Version und Backups, nach denen sich kein Admin mehr anmelden könnte. Der vorige Stand bleibt als
`.backup/vorher-<zeit>.db` im Datenordner. Danach sind alle abgemeldet, offene Einladungen ungültig. In der App
gespeicherte API-Keys sind nur mit demselben `SESSION_SECRET` lesbar.

**Auf dem Server** macht der Container `backup` jede Nacht (Standard 03:30, `BACKUP_TIME`):
- eine konsistente Kopie der Datenbank nach `backups/db/` (gzip, `BACKUP_KEEP_DAYS` = 30 Tage aufbewahrt)
- eine inkrementelle Kopie aller Fotos nach `backups/photos/`

Der Ordner ist `./backups` neben der Compose-Datei, anderswo per `BACKUP_PATH`. Sofort ein Backup auslösen:

```bash
docker compose exec backup sh /backup.sh now
```

Das sichert nur auf denselben Rechner. Für echte Sicherheit den Backup-Ordner zusätzlich woanders
hin spiegeln (z. B. restic oder rclone auf ein NAS oder einen Cloud-Speicher).

**Wiederherstellen:** `docker compose stop app`, dann die gewünschte `rezeptkiste-*.db.gz` entpackt als
`rezeptkiste.db` und die Fotos nach `photos/` ins Volume `rezeptkiste-data` kopieren, z. B. mit
`docker run --rm -it -v rezeptkiste-data:/data -v "$PWD/backups":/b alpine sh`,
danach `docker compose start app`.

## Entwicklung

Node.js 24 oder neuer (empfohlen: 26, wie im Docker-Image).

```bash
npm install
DATA_DIR=./data APP_PASSWORD=test SESSION_SECRET=dev EXTRACTOR=mock npm run dev
```

Für den Webseiten-Import mit einer Testseite auf `localhost` zusätzlich `WEBIMPORT_ALLOW_PRIVATE=1` setzen
(nur lokal – im Betrieb sperrt die App absichtlich alle internen Adressen).

- `npm run check`: Typprüfung
- `npm run build && node build`: Produktions-Build lokal starten

Beiträge sind willkommen – siehe [CONTRIBUTING.md](CONTRIBUTING.md).
Sicherheitslücken bitte vertraulich melden: [SECURITY.md](SECURITY.md).

## Lizenz

[Apache License 2.0](LICENSE)
