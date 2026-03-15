export interface AlbumSearchResult {
  mbid: string;
  title: string;
  artist: string;
  year: number | undefined;
}

export interface ArtistSearchResult {
  mbid: string;
  name: string;
  disambiguation?: string;
  country?: string;
}

export interface ReleaseGroupBrowseResult {
  mbid: string;
  title: string;
  primaryType: string;
  secondaryTypes: string[];
  year: number | undefined;
}

const USER_AGENT = 'SorterBuilder/0.1 (sorter-builder-app)';

export async function searchAlbums(query: string): Promise<AlbumSearchResult[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const url = `https://musicbrainz.org/ws/2/release-group/?query=${encodeURIComponent(trimmed)}&fmt=json&limit=10&type=album`;
  const res = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
  });

  if (!res.ok) throw new Error(`MusicBrainz search failed: ${res.status}`);

  const data = await res.json();
  const groups: unknown[] = data['release-groups'] ?? [];

  return groups.map((rg: any) => {
    const dateStr: string = rg['first-release-date'] ?? '';
    const yearNum = parseInt(dateStr.slice(0, 4), 10);

    return {
      mbid: rg.id,
      title: rg.title,
      artist: (rg['artist-credit'] ?? [])
        .map((ac: any) => ac.name + (ac.joinphrase ?? ''))
        .join(''),
      year: Number.isNaN(yearNum) ? undefined : yearNum,
    };
  });
}

export async function searchArtists(query: string): Promise<ArtistSearchResult[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const url = `https://musicbrainz.org/ws/2/artist/?query=${encodeURIComponent(trimmed)}&fmt=json&limit=10`;
  const res = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
  });

  if (!res.ok) throw new Error(`MusicBrainz artist search failed: ${res.status}`);

  const data = await res.json();
  const artists: unknown[] = data.artists ?? [];

  return artists.map((a: any) => ({
    mbid: a.id,
    name: a.name,
    disambiguation: a.disambiguation || undefined,
    country: a.country || undefined,
  }));
}

export async function fetchArtistReleaseGroups(
  artistMbid: string,
  offset = 0,
  limit = 100,
): Promise<{ results: ReleaseGroupBrowseResult[]; totalCount: number }> {
  const url = `https://musicbrainz.org/ws/2/release-group?artist=${encodeURIComponent(artistMbid)}&fmt=json&limit=${limit}&offset=${offset}`;
  const res = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
  });

  if (!res.ok) throw new Error(`MusicBrainz browse failed: ${res.status}`);

  const data = await res.json();
  const groups: unknown[] = data['release-groups'] ?? [];
  const totalCount: number = data['release-group-count'] ?? groups.length;

  const results = groups.map((rg: any) => {
    const dateStr: string = rg['first-release-date'] ?? '';
    const yearNum = parseInt(dateStr.slice(0, 4), 10);

    return {
      mbid: rg.id,
      title: rg.title,
      primaryType: rg['primary-type'] ?? 'Other',
      secondaryTypes: (rg['secondary-types'] ?? []) as string[],
      year: Number.isNaN(yearNum) ? undefined : yearNum,
    };
  });

  return { results, totalCount };
}

export async function fetchCoverArt(mbid: string): Promise<string | undefined> {
  try {
    const res = await fetch(
      `https://coverartarchive.org/release-group/${mbid}/front-250`,
    );
    if (!res.ok) return undefined;

    const blob = await res.blob();
    const buffer = await blob.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return `data:${blob.type || 'image/jpeg'};base64,${btoa(binary)}`;
  } catch {
    return undefined;
  }
}
