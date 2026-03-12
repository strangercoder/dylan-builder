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

## Design

### UI Location

The import UI lives directly in the Items step (Step 2), below the existing manual "Add Item" form. It consists of:

1. An "Import Album" section with a search input field
2. A results dropdown/list showing matches (cover thumbnail, album name, artist, year)
3. Clicking a result imports it immediately as an `Item` and clears the search

### Data Sources

- **MusicBrainz API** — album metadata (name, artist, year, MusicBrainz ID)
  - Endpoint: `GET https://musicbrainz.org/ws/2/release/?query={album}&fmt=json&limit=10`
  - Requires `User-Agent` header with app name and contact info per MusicBrainz API terms
- **Cover Art Archive** — album cover images
  - Endpoint: `GET https://coverartarchive.org/release/{mbid}/front-250`
  - Returns a JPEG via redirect; we fetch and convert to base64 for storage as `ImageAsset`

### Data Mapping

Each imported album maps to the existing `Item` type with no schema changes:

| MusicBrainz field | Item field | Notes |
|---|---|---|
| `title` | `name` | Album title |
| `date` / `first-release-date` | `year` | Parsed to number |
| Cover Art Archive image | `image` | Fetched, converted to base64 `ImageAsset` |
| — | `quote` | Left empty |
| — | `filterKeys` | Empty `{}` |
| — | `id` | Generated via `crypto.randomUUID()` |

### Search Behavior

- User types in the search field; searches are debounced at 300ms
- Results show up to 10 matches in a dropdown below the input
- Each result displays: small cover art thumbnail (or placeholder), album title, artist name, year
- Clicking a result triggers import:
  1. Album metadata is used to create the `Item` immediately (name + year)
  2. Cover art fetch begins in the background via Cover Art Archive
  3. Once cover art resolves, the item's image is updated
  4. If cover art fails (404 or network error), the item remains without an image
- Search field clears after import, ready for the next search
- Clicking outside the dropdown or pressing Escape closes it

### Error Handling

| Scenario | Behavior |
|---|---|
| No search results | "No albums found" message in dropdown |
| Cover art unavailable (404) | Item imported without image; user can upload manually |
| Network error on search | Inline error message below search field |
| Network error on cover art | Item imported without image; no error shown to user |
| MusicBrainz rate limiting | Debounced searches (300ms) prevent excessive requests |

### New Files

- `src/lib/musicbrainz.ts` — Contains `searchAlbums(query: string)` and `fetchCoverArt(mbid: string)` functions

### Modified Files

- `src/components/Wizard/ItemsStep.tsx` — Add the import search UI section below the existing form

### No Changes Required

- `src/types.ts` — Existing `Item` and `ImageAsset` types are sufficient
- `src/hooks/useProjectStore.ts` — Existing `addItem` and `updateItem` actions are sufficient
- No new dependencies needed — uses browser `fetch` API

## Verification Plan

1. **Search:** Type an album name, verify results appear with correct metadata
2. **Import:** Click a result, verify item appears in the items list with name and year
3. **Cover art:** Verify cover art loads and displays on the imported item
4. **Missing cover art:** Search for an obscure release, verify it imports without image and no error is shown
5. **Network error:** Disconnect network, attempt search, verify error message appears
6. **Debounce:** Type quickly, verify only one API call fires after typing stops
7. **Multiple imports:** Import several albums in a row, verify all appear correctly in the list
8. **Persistence:** Import albums, refresh page, verify they persist via IndexedDB
9. **Edit after import:** Import an album, edit it via the existing edit form, verify changes save
