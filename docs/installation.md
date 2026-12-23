# Installation und Betrieb

[← Zurück zur Übersicht](../README.md)

Die Rezeptkiste ist ein einzelner Container, der nur HTTP spricht (Port 3000). Für den Einsatz mit Handys
gehört **HTTPS** davor – ohne funktionieren Teilen, „Bildschirm bleibt an“ und die Installation als App
nicht, und Passwörter gingen unverschlüsselt durchs Netz. Dafür gibt es zwei Wege:

| | A: alles in Docker | B: vorhandener Webserver |
|---|---|---|
| Für wen | eigener Server oder Rechner, auf dem noch kein Webserver läuft | es läuft schon Caddy, nginx, Traefik o. ä. (z. B. für andere Dienste) |
| Datei | [`examples/docker-compose.yml`](../examples/docker-compose.yml) | [`compose.yaml`](../compose.yaml) |
| HTTPS | Caddy-Container holt das Let's-Encrypt-Zertifikat selbst | macht der vorhandene Webserver |
| Klon nötig | nein, nur die eine Datei + `.env` | ja (oder `compose.yaml` + `.env.example` kopieren) |

In beiden Fällen braucht es eine (Sub-)Domain, deren DNS auf den Rechner zeigt. Zu Hause hinter einem
Router heißt das: Ports 80 und 443 an den Rechner weiterleiten (bei wechselnder IP mit DynDNS).
Wer die App nur im Heimnetz oder per VPN (z. B. Tailscale) nutzt, kann sich das Zertifikat auch anders
besorgen – wichtig ist nur, dass `ORIGIN` genau der Adresse im Browser entspricht. Passt es nicht, lehnt die App
jedes Formular ab; Einrichtung und Anmeldung zeigen dann einen Hinweis mit der richtigen Zeile zum Kopieren.
Bei Weg A kommt `ORIGIN` aus `DOMAIN`, dort also `DOMAIN` anpassen.

## A: Alles in Docker (mit Caddy)

```bash
mkdir rezeptkiste && cd rezeptkiste
curl -fsSLo docker-compose.yml https://raw.githubusercontent.com/asautermeister/rezeptkiste/main/examples/docker-compose.yml
curl -fsSLo .env https://raw.githubusercontent.com/asautermeister/rezeptkiste/main/.env.example
chmod 600 .env
```

In `.env` eine Zeile `DOMAIN=rezepte.example.org` ergänzen und `SESSION_SECRET` ausfüllen (Wert aus
`openssl rand -base64 48`). `ORIGIN`, Port und Proxy-Einstellungen setzt die Beispieldatei selbst; API-Key und
alles Weitere fragt die Einrichtung in der App ab. Dann:

```bash
docker compose up -d
```

Nach einigen Sekunden läuft die App unter `https://rezepte.example.org`. Die Beispieldatei startet drei
Container: die App (von außen nicht erreichbar), Caddy (Ports 80/443) und das nächtliche Backup nach `./backups`.

## B: Hinter einem vorhandenen Webserver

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
| `SESSION_SECRET` | `openssl rand -base64 48`; leer erzeugt die App ab 1.6.0 [selbst eins](einstellungen.md#das-geheimnis-session_secret) |
| `ADDRESS_HEADER` | `X-Forwarded-For` (hinter einem Proxy; sonst sieht die Login-Sperre nur dessen Adresse) |
| `HOST_PORT` | freier Port, an den der Webserver weiterleitet (Standard 3000) |

API-Key, Anmeldung und Funktionen fragt die Einrichtung in der App ab; sie lassen sich auch hier setzen, siehe
[`.env.example`](../.env.example). Starten:

```bash
docker compose up -d
curl -sI http://127.0.0.1:3000/login | head -1     # → HTTP/1.1 200 OK
```

Die App lauscht nur auf `127.0.0.1`; der Webserver leitet die Domain dorthin weiter. Beispiel für Caddy:
[`deploy/Caddyfile.example`](../deploy/Caddyfile.example). Wichtig bei jedem Webserver: Uploads bis 260 MB
erlauben (bis zu 10 Fotos à 25 MB), bei nginx z. B. `client_max_body_size 260m;`.

Compose holt das fertige Image `ghcr.io/asautermeister/rezeptkiste` (amd64 und arm64, also auch
Raspberry Pi 4/5). Wer lieber selbst baut: `docker compose up -d --build`.

## Erster Start: die Einrichtung

Eine neue Installation öffnet die **Einrichtung**. Den Code dafür schreibt die App beim Start ins Log:

```bash
docker compose logs app
```

Damit legst du dein Admin-Konto an. Danach geht es Schritt für Schritt durch Funktionen, KI-Anbieter, Sprachen und
Anmeldung. Jeder Schritt lässt sich überspringen und später unter *Verwaltung* ändern.

Zum Ausprobieren füllt „Beispielrezepte laden“ am Ende die leere Kiste, ganz ohne KI. Unter *Verwaltung → Daten & Backup*
lassen sich die Beispiele wieder entfernen; was ihr inzwischen bearbeitet oder mit Foto versehen habt, bleibt.

## Updates

```bash
docker compose pull && docker compose up -d
```

Das gilt für A und B. Feste Version statt `latest`, z. B. `REZEPTKISTE_IMAGE=ghcr.io/asautermeister/rezeptkiste:1.5.1`
in `.env`.
Datenbank-Änderungen spielt die App beim Start selbst ein.

Automatisch per Cron: [`deploy/update-on-server.sh`](../deploy/update-on-server.sh) holt neue Commits und
neue Images und startet die App nur neu, wenn sich etwas geändert hat. Docker braucht root, also in die
root-Crontab (`sudo crontab -e`):

```
*/15 * * * *  /home/USER/rezeptkiste/deploy/update-on-server.sh >> /var/log/rezeptkiste-update.log 2>&1
```

Welche Updates ankommen, bestimmt `REZEPTKISTE_IMAGE`: `…:latest` bei jedem Release, `…:main` nach jedem
Merge, `…:1.3.2` gar nicht. Ins Log kommt nur etwas, wenn aktualisiert wurde oder ein Fehler auftrat.
Wer aus dem Quellcode baut, hängt `--build` an.

## Eigene Anpassungen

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
