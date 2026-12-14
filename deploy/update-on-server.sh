#!/usr/bin/env bash
# Hält die Rezeptkiste auf dem Server aktuell – gedacht für die root-Crontab (Docker braucht root).
#
#   sudo crontab -e
#   */15 * * * *  /home/USER/rezeptkiste/deploy/update-on-server.sh >> /var/log/rezeptkiste-update.log 2>&1
#
# Standard (fertiges Image von ghcr.io):
#   holt neue Commits (für Änderungen an compose.yaml), fragt nach neuen Images und startet
#   Container nur neu, wenn sich etwas geändert hat. Welche Updates kommen, bestimmt
#   REZEPTKISTE_IMAGE in .env: …:latest = jedes Release, …:main = jeder Merge, …:1.0.2 = fest.
# --build   stattdessen aus dem Quellcode bauen, wenn neue Commits da sind
# --force   (mit --build) auch ohne neue Commits bauen
#
# git läuft als Besitzer des Klons, damit dessen Zugangsdaten benutzt werden.
# Ins Log schreibt das Script nur, wenn es etwas getan hat – oder bei Fehlern.
set -euo pipefail
cd "$(dirname "$0")/.."
# cron hat einen sehr kurzen PATH; Docker als Snap (Ubuntu) liegt in /snap/bin
export PATH="$PATH:/usr/local/bin:/snap/bin"

build=0
force=0
for arg in "$@"; do
  case "$arg" in
    --build) build=1 ;;
    --force) force=1 ;;
    *) echo "Unbekannte Option: $arg (erlaubt: --build, --force)" >&2; exit 2 ;;
  esac
done

# Nicht zweimal gleichzeitig laufen (z. B. wenn ein Pull länger dauert als der Cron-Abstand)
exec 9>/tmp/rezeptkiste-update.lock
flock -n 9 || exit 0

owner=$(stat -c %U .)
git_as_owner() {
  if [ "$(id -u)" = 0 ] && [ "$owner" != root ]; then
    sudo -u "$owner" -H git "$@"
  else
    git "$@"
  fi
}

# Gibt die Ausgabe eines Befehls nur bei einem Fehler aus
quiet() {
  local out
  if ! out=$("$@" 2>&1); then
    echo "$(date -Is) Fehler bei: $*" >&2
    echo "$out" >&2
    return 1
  fi
}

# Laufende Container mit ihrem Image – daran sieht man hinterher, ob neu gestartet wurde
running() {
  docker compose ps -q | xargs -r docker inspect -f '{{.Name}} {{.Image}}' | sort
}

before=$(git_as_owner rev-parse HEAD)
quiet git_as_owner pull --ff-only
after=$(git_as_owner rev-parse HEAD)
commit=$(git_as_owner rev-parse --short HEAD)

if [ "$build" = 1 ]; then
  if [ "$before" = "$after" ] && [ "$force" = 0 ]; then
    exit 0
  fi
  quiet docker compose up -d --build --remove-orphans
  docker image prune -f >/dev/null
  echo "$(date -Is) gebaut und gestartet: $commit"
  exit 0
fi

was=$(running)
quiet docker compose pull
quiet docker compose up -d --remove-orphans
now=$(running)

if [ "$was" != "$now" ]; then
  docker image prune -f >/dev/null
  echo "$(date -Is) aktualisiert (Repo $commit):"
  echo "$now" | sed 's/^/  /'
elif [ "$before" != "$after" ]; then
  echo "$(date -Is) Repo aktualisiert auf $commit, Container unverändert"
fi
