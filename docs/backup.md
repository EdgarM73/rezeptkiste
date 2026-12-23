# Backup und Wiederherstellen

[← Zurück zur Übersicht](../README.md)

**In der App** (Verwaltung → Daten & Backup): „Backup herunterladen“ liefert alles – Datenbank mit Rezepten, Konten und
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
