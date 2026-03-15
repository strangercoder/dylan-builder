import { useCallback, useEffect, useRef, useState } from 'react';
import {
  searchArtists,
  fetchArtistReleaseGroups,
} from '../../lib/musicbrainz';
import type {
  ArtistSearchResult,
  ReleaseGroupBrowseResult,
} from '../../lib/musicbrainz';
import { createThrottledQueue } from '../../lib/throttledQueue';
import type { Item } from '../../types';

type Category = 'Albums' | 'EPs' | 'Singles' | 'Live' | 'Compilations';

function categorize(rg: ReleaseGroupBrowseResult): Category {
  if (rg.secondaryTypes.includes('Live')) return 'Live';
  if (rg.secondaryTypes.includes('Compilation')) return 'Compilations';
  if (rg.primaryType === 'EP') return 'EPs';
  if (rg.primaryType === 'Single') return 'Singles';
  return 'Albums';
}

const ALL_CATEGORIES: Category[] = ['Albums', 'EPs', 'Singles', 'Live', 'Compilations'];

interface DiscographyImportModalProps {
  open: boolean;
  onClose: () => void;
  onImport: (albums: { mbid: string; title: string; year?: number }[]) => void;
  existingItems: Item[];
}

export default function DiscographyImportModal({
  open,
  onClose,
  onImport,
  existingItems,
}: DiscographyImportModalProps) {
  // Phase A state
  const [artistQuery, setArtistQuery] = useState('');
  const [artistResults, setArtistResults] = useState<ArtistSearchResult[]>([]);
  const [artistLoading, setArtistLoading] = useState(false);
  const [artistError, setArtistError] = useState<string | null>(null);

  // Phase B state
  const [selectedArtist, setSelectedArtist] = useState<ArtistSearchResult | null>(null);
  const [releaseGroups, setReleaseGroups] = useState<ReleaseGroupBrowseResult[]>([]);
  const [loadingReleases, setLoadingReleases] = useState(false);
  const [releaseError, setReleaseError] = useState<string | null>(null);
  const [activeFilters, setActiveFilters] = useState<Set<Category>>(new Set(['Albums']));
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const debounceRef = useRef<ReturnType<typeof setTimeout>>(null);
  const abortRef = useRef<AbortController | null>(null);

  // Reset when modal closes
  useEffect(() => {
    if (!open) {
      setArtistQuery('');
      setArtistResults([]);
      setArtistError(null);
      setSelectedArtist(null);
      setReleaseGroups([]);
      setReleaseError(null);
      setActiveFilters(new Set(['Albums']));
      setSelected(new Set());
      abortRef.current?.abort();
    }
  }, [open]);

  // Artist search with debounce
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (!artistQuery.trim()) {
      setArtistResults([]);
      return;
    }

    debounceRef.current = setTimeout(async () => {
      setArtistLoading(true);
      setArtistError(null);
      try {
        const results = await searchArtists(artistQuery);
        setArtistResults(results);
      } catch {
        setArtistError('Search failed. Check your connection and try again.');
        setArtistResults([]);
      } finally {
        setArtistLoading(false);
      }
    }, 400);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [artistQuery]);

  // Fetch release groups when artist is selected
  useEffect(() => {
    if (!selectedArtist) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const queue = createThrottledQueue(1100);

    async function loadAll() {
      setLoadingReleases(true);
      setReleaseError(null);
      setReleaseGroups([]);

      try {
        const first = await fetchArtistReleaseGroups(selectedArtist!.mbid, 0, 100);
        if (controller.signal.aborted) return;
        setReleaseGroups(first.results);

        let offset = first.results.length;
        while (offset < first.totalCount) {
          if (controller.signal.aborted) return;
          const currentOffset = offset;
          const page = await queue.enqueue(
            () => fetchArtistReleaseGroups(selectedArtist!.mbid, currentOffset, 100),
            controller.signal,
          );
          if (controller.signal.aborted) return;
          setReleaseGroups((prev) => [...prev, ...page.results]);
          offset += page.results.length;
          if (page.results.length === 0) break;
        }
      } catch (e) {
        if (!controller.signal.aborted) {
          setReleaseError('Failed to load discography. Try again.');
        }
      } finally {
        if (!controller.signal.aborted) setLoadingReleases(false);
      }
    }

    loadAll();
    return () => controller.abort();
  }, [selectedArtist]);

  const categoryCounts = useCallback(() => {
    const counts: Record<Category, number> = { Albums: 0, EPs: 0, Singles: 0, Live: 0, Compilations: 0 };
    for (const rg of releaseGroups) {
      counts[categorize(rg)]++;
    }
    return counts;
  }, [releaseGroups]);

  const filteredReleases = releaseGroups
    .filter((rg) => activeFilters.has(categorize(rg)))
    .sort((a, b) => (a.year ?? 9999) - (b.year ?? 9999));

  const toggleFilter = (cat: Category) => {
    setActiveFilters((prev) => {
      const next = new Set(prev);
      if (next.has(cat)) {
        next.delete(cat);
      } else {
        next.add(cat);
      }
      return next;
    });
  };

  const selectAll = () => {
    setSelected((prev) => {
      const next = new Set(prev);
      for (const rg of filteredReleases) next.add(rg.mbid);
      return next;
    });
  };

  const selectNone = () => {
    setSelected((prev) => {
      const next = new Set(prev);
      for (const rg of filteredReleases) next.delete(rg.mbid);
      return next;
    });
  };

  const isDuplicate = (rg: ReleaseGroupBrowseResult) =>
    existingItems.some(
      (item) =>
        item.name.toLowerCase() === rg.title.toLowerCase() &&
        item.year === rg.year,
    );

  const handleImport = () => {
    const toImport = releaseGroups
      .filter((rg) => selected.has(rg.mbid) && !isDuplicate(rg))
      .map((rg) => ({ mbid: rg.mbid, title: rg.title, year: rg.year }));

    onImport(toImport);
    onClose();
  };

  const selectedCount = selected.size;
  const duplicateCount = releaseGroups.filter(
    (rg) => selected.has(rg.mbid) && isDuplicate(rg),
  ).length;
  const importCount = selectedCount - duplicateCount;

  if (!open) return null;

  const counts = categoryCounts();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={onClose}>
      <div
        className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[80vh] flex flex-col mx-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Import Discography</h2>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {!selectedArtist ? (
            /* Phase A: Artist Search */
            <div className="space-y-4">
              <div className="relative">
                <input
                  type="text"
                  value={artistQuery}
                  onChange={(e) => setArtistQuery(e.target.value)}
                  placeholder="Search for an artist (e.g. Miles Davis)"
                  autoFocus
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                {artistLoading && (
                  <div className="absolute right-3 top-1/2 -translate-y-1/2">
                    <div className="w-4 h-4 border-2 border-gray-300 border-t-blue-500 rounded-full animate-spin" />
                  </div>
                )}
              </div>

              {artistError && <p className="text-xs text-red-500">{artistError}</p>}

              {artistResults.length > 0 && (
                <div className="border border-gray-200 rounded-lg divide-y divide-gray-100">
                  {artistResults.map((artist) => (
                    <button
                      key={artist.mbid}
                      type="button"
                      onClick={() => {
                        setSelectedArtist(artist);
                        setArtistQuery('');
                        setArtistResults([]);
                      }}
                      className="w-full text-left px-4 py-3 hover:bg-gray-50 transition-colors cursor-pointer"
                    >
                      <div className="text-sm font-medium text-gray-900">{artist.name}</div>
                      <div className="text-xs text-gray-500">
                        {[artist.disambiguation, artist.country].filter(Boolean).join(' \u00b7 ')}
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {artistQuery.trim() && !artistLoading && artistResults.length === 0 && !artistError && (
                <p className="text-sm text-gray-500 text-center py-4">No artists found</p>
              )}
            </div>
          ) : (
            /* Phase B: Discography Browser */
            <div className="space-y-4">
              {/* Artist header */}
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-medium text-gray-900">{selectedArtist.name}</h3>
                  {selectedArtist.disambiguation && (
                    <p className="text-xs text-gray-500">{selectedArtist.disambiguation}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedArtist(null);
                    setReleaseGroups([]);
                    setSelected(new Set());
                    setActiveFilters(new Set(['Albums']));
                  }}
                  className="text-sm text-blue-600 hover:text-blue-700 cursor-pointer"
                >
                  Change artist
                </button>
              </div>

              {releaseError && <p className="text-xs text-red-500">{releaseError}</p>}

              {/* Type filter pills */}
              <div className="flex flex-wrap gap-2">
                {ALL_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => toggleFilter(cat)}
                    className={`text-xs px-3 py-1.5 rounded-full border transition-colors cursor-pointer ${
                      activeFilters.has(cat)
                        ? 'bg-blue-100 border-blue-300 text-blue-700'
                        : 'bg-gray-50 border-gray-200 text-gray-500 hover:border-gray-300'
                    }`}
                  >
                    {cat} ({counts[cat]})
                  </button>
                ))}
              </div>

              {/* Select all / none */}
              <div className="flex items-center justify-between text-xs text-gray-500">
                <div className="flex gap-3">
                  <button type="button" onClick={selectAll} className="text-blue-600 hover:text-blue-700 cursor-pointer">
                    Select All
                  </button>
                  <button type="button" onClick={selectNone} className="text-blue-600 hover:text-blue-700 cursor-pointer">
                    Select None
                  </button>
                </div>
                <span>
                  {selectedCount} of {releaseGroups.length} selected
                </span>
              </div>

              {/* Release list */}
              {loadingReleases && releaseGroups.length === 0 ? (
                <div className="flex items-center justify-center py-12">
                  <div className="w-6 h-6 border-2 border-gray-300 border-t-blue-500 rounded-full animate-spin" />
                  <span className="ml-3 text-sm text-gray-500">Loading discography...</span>
                </div>
              ) : (
                <div className="border border-gray-200 rounded-lg divide-y divide-gray-100 max-h-80 overflow-y-auto">
                  {filteredReleases.length === 0 ? (
                    <div className="px-4 py-8 text-sm text-gray-500 text-center">
                      {releaseGroups.length === 0 ? 'No releases found' : 'No releases match selected filters'}
                    </div>
                  ) : (
                    filteredReleases.map((rg) => {
                      const dup = isDuplicate(rg);
                      return (
                        <label
                          key={rg.mbid}
                          className={`flex items-center gap-3 px-4 py-2.5 hover:bg-gray-50 transition-colors cursor-pointer ${
                            dup ? 'opacity-50' : ''
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={selected.has(rg.mbid)}
                            disabled={dup}
                            onChange={() => {
                              setSelected((prev) => {
                                const next = new Set(prev);
                                if (next.has(rg.mbid)) {
                                  next.delete(rg.mbid);
                                } else {
                                  next.add(rg.mbid);
                                }
                                return next;
                              });
                            }}
                            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                          />
                          <div className="flex-1 min-w-0">
                            <span className="text-sm text-gray-900 truncate block">{rg.title}</span>
                          </div>
                          {rg.year && <span className="text-xs text-gray-400 flex-shrink-0">{rg.year}</span>}
                          <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-500 flex-shrink-0">
                            {categorize(rg)}
                          </span>
                          {dup && (
                            <span className="text-xs text-amber-600 flex-shrink-0">duplicate</span>
                          )}
                        </label>
                      );
                    })
                  )}
                </div>
              )}

              {loadingReleases && releaseGroups.length > 0 && (
                <p className="text-xs text-gray-400 text-center">Loading more releases...</p>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        {selectedArtist && (
          <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-between">
            <div className="text-xs text-gray-500">
              {duplicateCount > 0 && (
                <span>{duplicateCount} duplicate{duplicateCount !== 1 ? 's' : ''} will be skipped</span>
              )}
            </div>
            <button
              type="button"
              onClick={handleImport}
              disabled={importCount === 0}
              className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              Import {importCount > 0 ? `${importCount} Album${importCount !== 1 ? 's' : ''}` : 'Selected'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
