# Album Import from MusicBrainz — Design Spec

## Context

The sorter builder wizard currently requires users to add items manually one at a time — typing in name, year, uploading an image. For music album sorters (the primary use case), this is tedious when the data already exists in public databases.

This feature adds album search and import powered by MusicBrainz (metadata) and Cover Art Archive (cover images), letting users search for an album by name and import it as an item with one click.

## Non-Goals

- No artist-level discography import (bulk import of an entire artist's catalog)
- No genre/style tag import or auto-filter creation
- No tracklist, label, or extended metadata import
- No Discogs or other data source support (MusicBrainz only)
- No offline/cached search results
- No duplicate detection — importing the same album twice creates two items (user can delete duplicates manually)

## Design

### UI Location

The import UI lives directly in the Items step (Step 2), below the existing manual "Add Item" form. It consists of:

1. An "Import Album" section with a search input field
2. A results dropdown/list showing matches (placeholder icon, album name, artist, year)
3. Clicking a result imports it immediately as an `Item` and clears the search

### Data Sources

- **MusicBrainz API** — album metadata (name, artist, year, MusicBrainz ID)
  - Endpoint: `GET https://musicbrainz.org/ws/2/release-group/?query={query}&fmt=json&limit=10&type=album`
  - Uses `release-group` (not `release`) to avoid duplicate pressings of the same album
  - Query value must be URI-encoded via `encodeURIComponent()`
  - Requires `User-Agent` header with app name and contact info per MusicBrainz API terms
- **Cover Art Archive** — album cover images
  - Endpoint: `GET https://coverartarchive.org/release-group/{mbid}/front-250`
  - Returns a JPEG via redirect to Internet Archive; CORS headers are set correctly for browser fetch
  - We fetch as blob and convert to base64 data URL for storage as `ImageAsset`
  - If CORS issues arise, fallback is `<img>` element with canvas extraction

### Data Mapping

Each imported album maps to the existing `Item` type with no schema changes:

| MusicBrainz field | Item field | Notes |
|---|---|---|
| `title` | `name` | Album title |
| `first-release-date` | `year` | Parsed to number; set to `undefined` if missing/empty/NaN |
| Cover Art Archive image | `image` | `{ name: "{slug}.jpg", data: "data:image/jpeg;base64,..." }` or `undefined` if unavailable |
| — | `quote` | Left as `undefined` |
| — | `filterKeys` | Empty `{}` |
| — | `id` | Generated via `crypto.randomUUID()` |

Note: `ImageAsset` in the codebase uses `name: string` and `data: string` (base64 data URL), not `filename`/`dataUrl`.

### Search Behavior

- User types in the search field; searches are debounced at 300ms
- Results show up to 10 matches in a dropdown below the input
- Each result displays: a music note placeholder icon (no cover art prefetch), album title, artist name, year
  - Cover art is only fetched when the user imports an album, not for all 10 search results — this avoids 10 extra HTTP requests per search
- Clicking a result triggers import:
  1. Album metadata is used to create the `Item` immediately (name + year) via `addItem`
  2. Cover art fetch begins in the background via Cover Art Archive
  3. Once cover art resolves, the item's image is updated via `updateItem`
  4. If cover art fails (404 or network error), the item remains with `image: undefined`
- Search field clears after import, ready for the next search
- Clicking outside the dropdown or pressing Escape closes it

### Error Handling

| Scenario | Behavior |
|---|---|
| No search results | "No albums found" message in dropdown |
| Cover art unavailable (404) | Item imported without image; user can upload manually |
| Network error on search | Inline error message below search field |
| Network error on cover art | Item imported without image; no error shown to user |
| Missing release date | `year` set to `undefined` (not `NaN`) |
| MusicBrainz rate limiting | Debounced searches (300ms); MusicBrainz allows 1 req/s — debounce is sufficient for search. Cover Art Archive requests do not count against MusicBrainz rate limit. |

### New Files

- `src/lib/musicbrainz.ts` — Contains `searchAlbums(query: string)` and `fetchCoverArt(mbid: string)` functions

### Modified Files

- `src/components/Wizard/ItemsStep.tsx` — Add the import search UI section below the existing form

### No Changes Required

- `src/types.ts` — Existing `Item` and `ImageAsset` types are sufficient (`image?: ImageAsset`, `year?: number`)
- `src/hooks/useProjectStore.ts` — Existing `addItem` and `updateItem` actions are sufficient
- No new dependencies needed — uses browser `fetch` API

## Verification Plan

1. **Search:** Type an album name, verify results appear with correct metadata
2. **Import:** Click a result, verify item appears in the items list with name and year
3. **Cover art:** Verify cover art loads and displays on the imported item
4. **Missing cover art:** Search for an obscure release, verify it imports without image and no error is shown
5. **Missing date:** Import a release with no date, verify year shows as empty (not NaN)
6. **Network error:** Disconnect network, attempt search, verify error message appears
7. **Debounce:** Type quickly, verify only one API call fires after typing stops
8. **Multiple imports:** Import several albums in a row, verify all appear correctly in the list
9. **Persistence:** Import albums, refresh page, verify they persist via IndexedDB
10. **Edit after import:** Import an album, edit it via the existing edit form, verify changes save
