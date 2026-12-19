# Mealie-API: was die Rezeptkiste davon nutzt

Der Import (`src/lib/server/mealie.ts`, Job `mealie` in `src/lib/server/jobs.ts`) liest Rezepte über die
REST-API von [Mealie](https://mealie.io). Er liest nur und schreibt nichts nach Mealie zurück.
Abgeglichen mit der OpenAPI-Beschreibung von **Mealie v3.32.0**; die Felder gibt es weitgehend schon seit
v1. Die vollständige Beschreibung liefert jede Mealie-Instanz unter `/docs` (Swagger) bzw. `/openapi.json`.

## Zugang

| Einstellung    | Bedeutung                                                                             |
| -------------- | ------------------------------------------------------------------------------------- |
| `MEALIE_URL`   | Basisadresse, z. B. `https://mealie.example.org` (ein `/` am Ende wird abgeschnitten) |
| `MEALIE_TOKEN` | Langlebiges API-Token aus Mealie: _Profil → API-Tokens_                               |

Jede Anfrage schickt `Authorization: Bearer <MEALIE_TOKEN>`. Das Token hat die Rechte seines Benutzers.
Ein eigener Benutzer nur für den Import ist sinnvoll. Mealie sieht Rezepte pro Haushalt, ein
Benutzer sieht also nur die Rezepte seines Haushalts bzw. der für ihn freigegebenen.

Antworten auf Fehler: `401` heißt Token fehlt oder ist abgelaufen bzw. gelöscht, `403` heißt keine Rechte,
`422` heißt ungültige Parameter (Antwort: `{"detail": [...]}`). Die Rezeptkiste meldet `401`/`403` als
„Mealie lehnt das Token ab“ und bricht nach 30 s Zeitüberschreitung ab.

Weil der Admin die Adresse selbst festlegt, darf `MEALIE_URL` auch eine interne Adresse sein. Die
Sperrliste des Webseiten-Imports gilt hier nicht.

## Genutzte Endpunkte

### `GET /api/recipes`: Rezeptliste (seitenweise)

| Parameter                            | Standard | Nutzung in der Rezeptkiste |
| ------------------------------------ | -------- | -------------------------- |
| `page`                               | `1`      | 1, 2, … bis `total_pages`  |
| `perPage`                            | `50`     | `100`                      |
| `orderBy`, `orderDirection` (`desc`) | –        | nicht gesetzt              |

Weitere Filter (`search`, `categories`, `tags`, `tools`, `foods`, `households`, `queryFilter`,
`cookbook`) nutzt die Rezeptkiste nicht.

Antwort (`PaginationBase[RecipeSummary]`):

```json
{
  "page": 1, "per_page": 100, "total": 128, "total_pages": 2,
  "items": [{ "id": "<uuid>", "slug": "linsensuppe", "name": "Linsensuppe", "image": "Xy3a", … }],
  "next": "/recipes?page=2&perPage=100", "previous": null
}
```

Aus der Liste braucht der Import nur `id` (zum Wiedererkennen, Tabelle `mealie_imports`) und `slug` (für
den Abruf der Details).

### `GET /api/recipes/{slug}`: ein Rezept (`RecipeOut`)

| Mealie-Feld                            | Typ                     | Wird in der Rezeptkiste zu                                         |
| -------------------------------------- | ----------------------- | ------------------------------------------------------------------ |
| `id`                                   | UUID                    | Eintrag in `mealie_imports` (nie doppelt übernehmen)               |
| `name`                                 | Text                    | Titel                                                              |
| `description`                          | Text \| null            | Beschreibung                                                       |
| `recipeServings`                       | Zahl (0 = leer)         | Portionen, Einheit „Portionen“                                     |
| `recipeYieldQuantity`, `recipeYield`   | Zahl, Text              | Ersatz, wenn `recipeServings` leer ist („8 Stück“ wird zu 8 Stück) |
| `prepTimeSeconds` / `prepTime`         | Sekunden (ab v3) / Text | Vorbereitung in Minuten                                            |
| `performTimeSeconds` / `performTime`   | Sekunden / Text         | Garzeit in Minuten                                                 |
| `totalTimeSeconds` / `totalTime`       | Sekunden / Text         | Ersatz für die Vorbereitung, wenn keine Einzelzeiten da sind       |
| `recipeCategory[].name`, `tags[].name` | Liste                   | Schlagwörter (über `canonicalTags`); der Gang wird daraus geraten  |
| `recipeIngredient[]`                   | Liste                   | Zutaten, siehe unten                                               |
| `recipeInstructions[]`                 | `RecipeStep`            | Schritte: `text`, ein `title` wird vorangestellt („Teig: …“)       |
| `notes[]`                              | `{title, text}`         | Notizen, untereinander                                             |
| `orgURL`                               | URL \| null             | Quelle (Link); Quelltext „Mealie“                                  |
| `image`                                | Kennung \| null         | nur als Hinweis, ob es ein Bild gibt                               |

Nicht übernommen werden `tools`, `nutrition`, `assets`, `comments`, `rating`, `extras`, `settings`,
`recipeStep.ingredientReferences` und `durationSeconds` pro Schritt.

Die Zeiten als Text sind frei eingegeben („1 hour 30 minutes“, „1 Std. 30 Min.“, „PT1H30M“, „90“). Ab
Mealie 3 liefert die API zusätzlich `…Seconds`, und die haben Vorrang.

#### Zutaten (`RecipeIngredient`)

```json
{
  "title": "Für den Teig",
  "quantity": 250,
  "unit": { "name": "Gramm", "abbreviation": "g", "pluralName": null, … },
  "food": { "name": "Mehl", … },
  "note": "gesiebt",
  "display": "250 g Mehl gesiebt",
  "originalText": "250 g Mehl, gesiebt",
  "referencedRecipe": null
}
```

- `title`: Zwischenüberschrift. Sie gilt ab dieser Zutat für alle folgenden und wird zur Gruppe.
- **Erfasste Zutat** (`food` oder `unit` gesetzt):
  - Menge kommt aus `quantity`; 0 heißt keine Menge.
  - Die Einheit wird über `unit.name` bzw. `unit.abbreviation` per Wortliste den Einheiten-Codes der
    Rezeptkiste zugeordnet (g, kg, ml, l, EL, TL, Prise, Päckchen, Tasse, Stück …). Eine unbekannte
    Einheit („Becher“) bleibt als Notiz an der Zutat.
  - Eine Menge ohne Einheit wird zur Stückzahl.
- **Nicht erfasste Zutat** (weder `food` noch `unit`): Mealie hat die Zeile nicht zerlegt, sie steht
  vollständig in `note` (sonst in `originalText`/`display`). `quantity` ist dann je nach Version und
  Herkunft 0 oder 1 und bedeutungslos. Die Rezeptkiste zerlegt den Text selbst: „2–3 EL Zucker, fein“,
  „1 1/2 Tassen Milch“, „½ TL Salz“. Bleibt kein Mengenanfang übrig, wird die Zeile Text ohne Menge
  („etwas Butter“).
- Ältere Mealie-Versionen (v1) hatten `settings.disableAmount` bzw. `disableAmount` pro Zutat. Ist es
  gesetzt, wird ebenfalls der Text zerlegt. v3 kennt das Feld nicht mehr.
- `referencedRecipe` (Rezept als Zutat) und `substitutions` werden nicht ausgewertet. Die Zeile kommt
  über ihren Text herein.

### `GET /api/media/recipes/{id}/images/original.webp`: Rezeptbild

`file_name` ist einer von `original.webp`, `min-original.webp` oder `tiny-original.webp`. Die Rezeptkiste holt
`original.webp`, wenn `image` gesetzt ist, und legt es wie ein hochgeladenes Gerichtsfoto ab (sharp
wandelt um und verkleinert). Der Endpunkt braucht laut API kein Token. Die Rezeptkiste schickt es
trotzdem mit, das schadet nicht. Schlägt das Bild fehl, wird das Rezept trotzdem übernommen und der
Fehler nur protokolliert.

## Ablauf eines Abgleichs

1. In der Verwaltung klickt ein Admin „Rezepte aus Mealie übernehmen“. Das legt einen Job `mealie` an,
   aber nur, wenn nicht schon einer läuft.
2. Der Job liest alle Seiten von `/api/recipes` und lässt IDs weg, die schon in `mealie_imports` stehen.
3. Er übernimmt bis zu 20 Rezepte: Details holen, Rezept mit Status „zu prüfen“ anlegen, Bild holen.
4. Bleiben weitere übrig, reiht er sich als neuer Job hinten ein. So kommen Foto-Erkennungen
   dazwischen dran. Fehlgeschlagene IDs reisen im Job mit und werden in diesem Lauf nicht noch einmal
   versucht.
5. Der Fortschritt (`total`, `imported`, `failed`, `lastError`) steht in `jobs.result`, und die
   Verwaltung zeigt ihn an.

Ein späterer Abgleich holt nur Rezepte, deren Mealie-ID noch unbekannt ist. Änderungen an schon
übernommenen Rezepten in Mealie werden **nicht** nachgezogen. Ein in der Rezeptkiste gelöschtes
Rezept bleibt in `mealie_imports` vermerkt und kommt nicht wieder.

## Selbst ausprobieren

```sh
curl -H "Authorization: Bearer $MEALIE_TOKEN" "$MEALIE_URL/api/recipes?page=1&perPage=5"
curl -H "Authorization: Bearer $MEALIE_TOKEN" "$MEALIE_URL/api/recipes/<slug>"
curl -o bild.webp "$MEALIE_URL/api/media/recipes/<id>/images/original.webp"
```
