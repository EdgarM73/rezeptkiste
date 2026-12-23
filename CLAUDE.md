# Rezeptkiste – Hinweise für KI-Assistenten

Familien-Rezeptbuch zum Selbsthosten (SvelteKit + Svelte 5, SQLite, Gemini/Claude zur Rezept-Erkennung).
Code-Kommentare und Commit-Nachrichten sind Deutsch. Die Oberfläche gibt es auf Deutsch und Englisch:
neue Texte nie fest in Komponenten schreiben, sondern in `src/lib/i18n/de.ts` und `en.ts` eintragen und mit `t()`
abrufen (Server: `translate()`). Gespeicherte Werte (Kategorien, Gänge, Routen) bleiben deutsch. Siehe auch [CONTRIBUTING.md](CONTRIBUTING.md).

## Git

- **Nie direkt auf `main` pushen.** Jede Änderung: Branch vom aktuellen `main`, committen, pushen,
  Pull Request öffnen. Beschreiben, was sich geändert hat und wie es geprüft wurde, bei sichtbaren
  Änderungen mit Screenshots.
- Keine Geheimnisse, Domains oder persönlichen Server-Details ins Repo – die gehören in `.env`
  bzw. `compose.override.yaml` (beide nicht in git).

## Prüfen

- `npm run check` und `npm run build` müssen sauber durchlaufen.
- Oberfläche mit Playwright bei 375 und 1280 px ansehen; keine Konsolenfehler (strenge CSP!).
- Ohne API-Key mit `EXTRACTOR=mock` testen.

## Konventionen

- Datenbank-Änderungen nur als neue Migration in `src/lib/server/db.ts` (nie alte ändern).
- Keine externen Ressourcen (Schriften, Skripte, CDNs) – die CSP erlaubt nur `self`.
- **Funktionsschalter:** Der Kern braucht keinen Schalter: Rezepte erfassen (Foto, PDF, Link, Text) und mit
  der KI erkennen, ansehen, suchen, bearbeiten, übersetzen, Kategorien, Konten und Verwaltung – auch
  Verbesserungen daran nicht (z. B. Ausweich-KI, bessere Erkennung). Zusatzfunktionen, also alles, was über das
  Rezeptbuch hinausgeht (z. B. Wochenplaner, Einkaufsliste samt Export an andere Apps, Backen, Restekiste,
  Würfeln, öffentliche Seite, Mealie-Import, PocketID), kommen immer mit Schalter, **neue standardmäßig aus**:
  - Eintrag in `FEATURES` und `featureOfPath` (`src/lib/features.ts`)
  - Feld `FEATURE_…` im Abschnitt `funktionen` (`src/lib/settings-schema.ts`), englischer Text in
    `src/lib/i18n/settings.ts`
  - `requireFeature()` in jedem `load` bzw. GET-Handler; Menüs und Knöpfe hinter `data.features.…`
  - eigene Einstellungen in einen Abschnitt mit `feature:`
  - `.env.example`, README (Tabelle „Zusatzfunktionen“) und `docs/funktionen.md` ergänzen
  - Schalter aus: Seiten und Aktionen liefern 404, gespeicherte Daten bleiben erhalten.

  Bestehende Zusatzfunktionen (Backen, Restekiste, Würfeln) bleiben standardmäßig an. Im Zweifel: mit Schalter.
