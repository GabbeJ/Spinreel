import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AddVideoModal } from './components/AddVideoModal';
import { HistoryView, SavedView } from './components/LibraryViews';
import { PlayerStage } from './components/PlayerStage';
import { TopBar } from './components/TopBar';
import { CURATED_VIDEOS, shuffleArray } from './data/videos';
import {
  DecadeFilter,
  GenreFilter,
  HistoryEntry,
  MusicVideo,
  ViewMode,
} from './types/music';

const STORAGE_KEYS = {
  savedIds: 'spinreel_saved_ids_v1',
  customVideos: 'spinreel_custom_videos_v1',
  knownVideos: 'spinreel_known_videos_v1',
  history: 'spinreel_history_v1',
  autoNext: 'spinreel_autonext_v1',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export default function App() {
  const [customVideos, setCustomVideos] = useState<MusicVideo[]>(() =>
    readStorage<MusicVideo[]>(STORAGE_KEYS.customVideos, [])
  );
  const [savedIdList, setSavedIdList] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.savedIds, [])
  );
  const [knownVideosMap, setKnownVideosMap] = useState<Record<string, MusicVideo>>(() =>
    readStorage<Record<string, MusicVideo>>(STORAGE_KEYS.knownVideos, {})
  );
  const [historyEntries, setHistoryEntries] = useState<HistoryEntry[]>(() =>
    readStorage<HistoryEntry[]>(STORAGE_KEYS.history, [])
  );
  const [autoNext, setAutoNext] = useState<boolean>(() =>
    readStorage<boolean>(STORAGE_KEYS.autoNext, true)
  );

  const [activeView, setActiveView] = useState<ViewMode>('player');
  const [genreFilter, setGenreFilter] = useState<GenreFilter>('All');
  const [decadeFilter, setDecadeFilter] = useState<DecadeFilter>('All');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  const [feedVideos, setFeedVideos] = useState<MusicVideo[]>([]);
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [isLoadingInitial, setIsLoadingInitial] = useState<boolean>(true);
  const [isFetchingMore, setIsFetchingMore] = useState<boolean>(false);
  const [scrollCommand, setScrollCommand] = useState<{
    index: number;
    token: number;
    instant?: boolean;
  } | null>(null);

  const [preferMuted, setPreferMuted] = useState(false);
  const [showUnmutePrompt, setShowUnmutePrompt] = useState(false);
  const [skipNotice, setSkipNotice] = useState<string | null>(null);

  const skipTimerRef = useRef<number | null>(null);
  const consecutiveErrorsRef = useRef(0);
  const scrollTokenRef = useRef(0);
  const seenIdsRef = useRef<Set<string>>(new Set());
  const fetchingMoreRef = useRef(false);
  const requestVersionRef = useRef(0);

  const videoLookup = useMemo(() => {
    const map = new Map<string, MusicVideo>();
    for (const v of CURATED_VIDEOS) map.set(v.id, v);
    for (const v of Object.values(knownVideosMap)) map.set(v.id, v);
    for (const v of customVideos) map.set(v.id, v);
    for (const v of feedVideos) map.set(v.id, v);
    return map;
  }, [knownVideosMap, customVideos, feedVideos]);

  const savedIds = useMemo(() => new Set(savedIdList), [savedIdList]);

  const savedVideos = useMemo(
    () =>
      savedIdList
        .map((id) => videoLookup.get(id))
        .filter((v): v is MusicVideo => Boolean(v)),
    [savedIdList, videoLookup]
  );

  const currentVideo = feedVideos[activeIndex] ?? feedVideos[0] ?? null;

  useEffect(() => {
    writeStorage(STORAGE_KEYS.savedIds, savedIdList);
  }, [savedIdList]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.customVideos, customVideos);
  }, [customVideos]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.history, historyEntries.slice(0, 100));
  }, [historyEntries]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.autoNext, autoNext);
  }, [autoNext]);

  // Persist metadata for saved + recent history videos so live-scraped songs survive reloads
  useEffect(() => {
    const keepIds = new Set<string>([
      ...savedIdList,
      ...historyEntries.slice(0, 80).map((h) => h.videoId),
    ]);
    const trimmed: Record<string, MusicVideo> = {};
    for (const id of keepIds) {
      const vid = knownVideosMap[id];
      if (vid) trimmed[id] = vid;
    }
    writeStorage(STORAGE_KEYS.knownVideos, trimmed);
  }, [knownVideosMap, savedIdList, historyEntries]);

  const rememberVideos = useCallback((videos: MusicVideo[]) => {
    if (videos.length === 0) return;
    setKnownVideosMap((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const v of videos) {
        if (!next[v.id]) {
          next[v.id] = v;
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, []);

  const showNotice = useCallback((message: string) => {
    setSkipNotice(message);
    if (skipTimerRef.current) {
      window.clearTimeout(skipTimerRef.current);
    }
    skipTimerRef.current = window.setTimeout(() => {
      setSkipNotice(null);
    }, 3600);
  }, []);

  const recordHistory = useCallback((video: MusicVideo) => {
    rememberVideos([video]);
    setHistoryEntries((prev) => {
      const filtered = prev.filter((item, idx) => !(idx === 0 && item.videoId === video.id));
      return [{ videoId: video.id, playedAt: Date.now() }, ...filtered].slice(0, 100);
    });
  }, [rememberVideos]);

  const issueScroll = useCallback((index: number, instant = false) => {
    scrollTokenRef.current += 1;
    setScrollCommand({ index, token: scrollTokenRef.current, instant });
  }, []);

  // Fetch a brand-new random batch directly from our live YouTube scraper (/api/discover)
  const fetchRandomYouTubeBatch = useCallback(
    async (
      genre: GenreFilter,
      decade: DecadeFilter,
      count = 10
    ): Promise<MusicVideo[]> => {
      // Handle local-only Saved or Custom pools directly
      if (genre === 'Saved') {
        const pool = savedVideos.filter((v) => decade === 'All' || v.decade === decade);
        return shuffleArray(pool);
      }
      if (genre === 'Custom') {
        const pool = customVideos.filter((v) => decade === 'All' || v.decade === decade);
        return shuffleArray(pool);
      }

      const excludeParam = Array.from(seenIdsRef.current).slice(-250).join(',');
      const params = new URLSearchParams({
        genre,
        decade,
        count: String(count),
        nonce: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      });
      if (excludeParam) {
        params.set('exclude', excludeParam);
      }

      try {
        const response = await fetch(`/api/discover?${params.toString()}`, {
          cache: 'no-store',
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const payload = (await response.json()) as { videos?: MusicVideo[] };
        const liveVideos = Array.isArray(payload.videos) ? payload.videos : [];
        if (liveVideos.length > 0) {
          return liveVideos;
        }
      } catch {
        // Fallback below if live scrape temporarily fails
      }

      // Graceful fallback if YouTube is unreachable
      const fallbackPool = CURATED_VIDEOS.filter((v) => {
        if (seenIdsRef.current.has(v.id)) return false;
        if (genre !== 'All' && v.genre !== genre) return false;
        if (decade !== 'All' && v.decade !== decade) return false;
        return true;
      });
      return shuffleArray(
        fallbackPool.length > 0 ? fallbackPool : CURATED_VIDEOS
      ).slice(0, count);
    },
    [customVideos, savedVideos]
  );

  // Start a fresh infinite YouTube feed for a given filter
  const loadFreshFeed = useCallback(
    async (
      genre: GenreFilter,
      decade: DecadeFilter,
      startWithVideo?: MusicVideo
    ) => {
      const version = ++requestVersionRef.current;
      fetchingMoreRef.current = false;
      setIsFetchingMore(false);

      if (startWithVideo) {
        setFeedVideos([startWithVideo]);
        setActiveIndex(0);
        setIsLoadingInitial(false);
        issueScroll(0, true);
        seenIdsRef.current.add(startWithVideo.id);
      } else {
        setIsLoadingInitial(true);
      }

      const batch = await fetchRandomYouTubeBatch(genre, decade, 10);
      if (version !== requestVersionRef.current) return;

      const deduped = batch.filter((v) => !startWithVideo || v.id !== startWithVideo.id);
      for (const v of deduped) {
        seenIdsRef.current.add(v.id);
      }
      rememberVideos(deduped);

      if (startWithVideo) {
        setFeedVideos([startWithVideo, ...deduped]);
      } else {
        setFeedVideos(deduped);
        setActiveIndex(0);
        setIsLoadingInitial(false);
        issueScroll(0, true);
      }
    },
    [fetchRandomYouTubeBatch, issueScroll, rememberVideos]
  );

  // Initial load on mount — every user gets a fresh live random YouTube set!
  const didInitialBootRef = useRef(false);
  useEffect(() => {
    if (!didInitialBootRef.current) {
      didInitialBootRef.current = true;
      void loadFreshFeed('All', 'All');
    }
  }, [loadFreshFeed]);

  // Append more live YouTube videos infinitely as the user scrolls
  const appendMoreVideos = useCallback(async () => {
    if (fetchingMoreRef.current || isLoadingInitial) return;
    if (genreFilter === 'Saved' || genreFilter === 'Custom') {
      // Loop saved/custom playlists infinitely with fresh shuffle order
      const source =
        genreFilter === 'Saved'
          ? savedVideos.filter((v) => decadeFilter === 'All' || v.decade === decadeFilter)
          : customVideos.filter((v) => decadeFilter === 'All' || v.decade === decadeFilter);
      if (source.length > 0) {
        setFeedVideos((prev) => [...prev, ...shuffleArray(source)]);
      }
      return;
    }

    const version = requestVersionRef.current;
    fetchingMoreRef.current = true;
    setIsFetchingMore(true);

    try {
      const nextBatch = await fetchRandomYouTubeBatch(genreFilter, decadeFilter, 10);
      if (version !== requestVersionRef.current) return;

      const fresh = nextBatch.filter((v) => !seenIdsRef.current.has(v.id));
      const toAppend = fresh.length > 0 ? fresh : nextBatch;

      for (const v of toAppend) {
        seenIdsRef.current.add(v.id);
      }
      rememberVideos(toAppend);

      if (toAppend.length > 0) {
        setFeedVideos((prev) => [...prev, ...toAppend]);
      }
    } finally {
      if (version === requestVersionRef.current) {
        fetchingMoreRef.current = false;
        setIsFetchingMore(false);
      }
    }
  }, [
    customVideos,
    decadeFilter,
    fetchRandomYouTubeBatch,
    genreFilter,
    isLoadingInitial,
    rememberVideos,
    savedVideos,
  ]);

  // Trigger infinite scroll batch whenever user is within 4 videos of the end
  useEffect(() => {
    if (isLoadingInitial || feedVideos.length === 0) return;
    if (feedVideos.length - activeIndex <= 4) {
      void appendMoreVideos();
    }
  }, [activeIndex, appendMoreVideos, feedVideos.length, isLoadingInitial]);

  // Record history whenever the active video changes
  const lastLoggedIdRef = useRef<string | null>(null);
  useEffect(() => {
    if (!currentVideo) return;
    if (lastLoggedIdRef.current !== currentVideo.id) {
      lastLoggedIdRef.current = currentVideo.id;
      recordHistory(currentVideo);
    }
  }, [currentVideo, recordHistory]);

  const unlockAudioOnGesture = useCallback(() => {
    if (showUnmutePrompt) {
      setPreferMuted(false);
      setShowUnmutePrompt(false);
    }
  }, [showUnmutePrompt]);

  const handleGenreChange = useCallback(
    (nextGenre: GenreFilter) => {
      unlockAudioOnGesture();
      setGenreFilter(nextGenre);
      void loadFreshFeed(nextGenre, decadeFilter);
    },
    [decadeFilter, loadFreshFeed, unlockAudioOnGesture]
  );

  const handleDecadeChange = useCallback(
    (nextDecade: DecadeFilter) => {
      unlockAudioOnGesture();
      setDecadeFilter(nextDecade);
      void loadFreshFeed(genreFilter, nextDecade);
    },
    [genreFilter, loadFreshFeed, unlockAudioOnGesture]
  );

  const handleResetFilters = useCallback(() => {
    unlockAudioOnGesture();
    setGenreFilter('All');
    setDecadeFilter('All');
    void loadFreshFeed('All', 'All');
  }, [loadFreshFeed, unlockAudioOnGesture]);

  const handleFreshShuffle = useCallback(() => {
    unlockAudioOnGesture();
    void loadFreshFeed(genreFilter, decadeFilter);
  }, [decadeFilter, genreFilter, loadFreshFeed, unlockAudioOnGesture]);

  const handleActiveIndexChange = useCallback(
    (nextIndex: number) => {
      if (nextIndex < 0 || nextIndex >= feedVideos.length) return;
      consecutiveErrorsRef.current = 0;
      setActiveIndex(nextIndex);
    },
    [feedVideos.length]
  );

  const handleScrollNext = useCallback(() => {
    if (feedVideos.length === 0) return;
    unlockAudioOnGesture();
    consecutiveErrorsRef.current = 0;

    const nextIdx = activeIndex + 1;
    if (nextIdx < feedVideos.length) {
      setActiveIndex(nextIdx);
      issueScroll(nextIdx);
    } else {
      void appendMoreVideos();
    }
  }, [activeIndex, appendMoreVideos, feedVideos.length, issueScroll, unlockAudioOnGesture]);

  const handleScrollPrev = useCallback(() => {
    if (activeIndex <= 0) return;
    unlockAudioOnGesture();
    consecutiveErrorsRef.current = 0;
    const prevIdx = activeIndex - 1;
    setActiveIndex(prevIdx);
    issueScroll(prevIdx);
  }, [activeIndex, issueScroll, unlockAudioOnGesture]);

  const handleSelectVideo = useCallback(
    (video: MusicVideo) => {
      unlockAudioOnGesture();
      consecutiveErrorsRef.current = 0;
      setActiveView('player');
      void loadFreshFeed(genreFilter === 'Saved' || genreFilter === 'Custom' ? 'All' : genreFilter, decadeFilter, video);
    },
    [decadeFilter, genreFilter, loadFreshFeed, unlockAudioOnGesture]
  );

  const handleToggleSave = useCallback(
    (videoId: string) => {
      const vid = videoLookup.get(videoId);
      if (vid) rememberVideos([vid]);
      setSavedIdList((prev) => {
        if (prev.includes(videoId)) {
          return prev.filter((id) => id !== videoId);
        }
        return [videoId, ...prev];
      });
    },
    [rememberVideos, videoLookup]
  );

  const handleToggleMute = useCallback(() => {
    setShowUnmutePrompt(false);
    setPreferMuted((prev) => !prev);
  }, []);

  const handleUnmuteClick = useCallback(() => {
    setPreferMuted(false);
    setShowUnmutePrompt(false);
  }, []);

  const handleAutoplayMutedFallback = useCallback(() => {
    setPreferMuted(true);
    setShowUnmutePrompt(true);
  }, []);

  const handleVideoEnded = useCallback(() => {
    consecutiveErrorsRef.current = 0;
    if (autoNext) {
      handleScrollNext();
    }
  }, [autoNext, handleScrollNext]);

  const handleEmbedError = useCallback(
    (failedVideoId: string) => {
      consecutiveErrorsRef.current += 1;
      const failedVideo = videoLookup.get(failedVideoId);
      seenIdsRef.current.add(failedVideoId);

      if (consecutiveErrorsRef.current >= 5) {
        showNotice(
          'YouTube embedding appears restricted in this browser. Click YouTube on the right to open directly.'
        );
        return;
      }

      showNotice(
        `Skipped "${failedVideo?.title ?? 'track'}" because YouTube blocked embedding — scrolling to next.`
      );

      window.setTimeout(() => {
        handleScrollNext();
      }, 450);
    },
    [handleScrollNext, showNotice, videoLookup]
  );

  const handleAddVideo = useCallback(
    (video: MusicVideo, playImmediately: boolean) => {
      setCustomVideos((prev) => [video, ...prev]);
      rememberVideos([video]);
      if (playImmediately) {
        unlockAudioOnGesture();
        setGenreFilter('All');
        setDecadeFilter('All');
        setActiveView('player');
        void loadFreshFeed('All', 'All', video);
      }
    },
    [loadFreshFeed, rememberVideos, unlockAudioOnGesture]
  );

  const handleSpinSaved = useCallback(() => {
    if (savedVideos.length === 0) return;
    unlockAudioOnGesture();
    setGenreFilter('Saved');
    setDecadeFilter('All');
    setActiveView('player');
    void loadFreshFeed('Saved', 'All');
  }, [loadFreshFeed, savedVideos.length, unlockAudioOnGesture]);

  // Global keyboard shortcuts (Up/Down/Space/M/S)
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (isAddModalOpen) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (activeView !== 'player') return;

      if (
        event.key === 'ArrowDown' ||
        event.code === 'Space' ||
        event.key === 'n' ||
        event.key === 'N'
      ) {
        event.preventDefault();
        handleScrollNext();
      } else if (event.key === 'ArrowUp' || event.key === 'p' || event.key === 'P') {
        event.preventDefault();
        handleScrollPrev();
      } else if (event.key === 's' || event.key === 'S') {
        event.preventDefault();
        if (currentVideo) handleToggleSave(currentVideo.id);
      } else if (event.key === 'm' || event.key === 'M') {
        event.preventDefault();
        handleToggleMute();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeView,
    currentVideo,
    handleScrollNext,
    handleScrollPrev,
    handleToggleMute,
    handleToggleSave,
    isAddModalOpen,
  ]);

  const existingIds = useMemo(
    () => new Set(customVideos.map((v) => v.id)),
    [customVideos]
  );

  const isPlayerView = activeView === 'player';

  return (
    <div
      className={`bg-[#070708] text-zinc-100 flex flex-col ${
        isPlayerView ? 'h-dvh overflow-hidden' : 'min-h-screen'
      }`}
    >
      <TopBar
        activeView={activeView}
        onNavigate={setActiveView}
        onOpenAddModal={() => setIsAddModalOpen(true)}
      />

      {isPlayerView ? (
        <main className="flex min-h-0 flex-1 overflow-hidden">
          <PlayerStage
            feedVideos={feedVideos}
            activeIndex={activeIndex}
            scrollCommand={scrollCommand}
            genreFilter={genreFilter}
            decadeFilter={decadeFilter}
            autoNext={autoNext}
            preferMuted={preferMuted}
            showUnmutePrompt={showUnmutePrompt}
            isLoadingInitial={isLoadingInitial}
            isFetchingMore={isFetchingMore}
            savedIds={savedIds}
            savedCount={savedVideos.length}
            customCount={customVideos.length}
            skipNotice={skipNotice}
            onActiveIndexChange={handleActiveIndexChange}
            onScrollNext={handleScrollNext}
            onScrollPrev={handleScrollPrev}
            onFreshShuffle={handleFreshShuffle}
            onToggleSave={handleToggleSave}
            onToggleMute={handleToggleMute}
            onUnmuteClick={handleUnmuteClick}
            onToggleAutoNext={() => setAutoNext((prev) => !prev)}
            onGenreChange={handleGenreChange}
            onDecadeChange={handleDecadeChange}
            onResetFilters={handleResetFilters}
            onVideoEnded={handleVideoEnded}
            onEmbedError={handleEmbedError}
            onAutoplayMutedFallback={handleAutoplayMutedFallback}
          />
        </main>
      ) : (
        <>
          <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
            {activeView === 'saved' && (
              <SavedView
                savedVideos={savedVideos}
                currentVideoId={currentVideo?.id ?? ''}
                onSelectVideo={handleSelectVideo}
                onToggleSave={handleToggleSave}
                onSpinSaved={handleSpinSaved}
                onGoToPlayer={() => setActiveView('player')}
              />
            )}

            {activeView === 'history' && (
              <HistoryView
                historyEntries={historyEntries}
                videoLookup={videoLookup}
                savedIds={savedIds}
                currentVideoId={currentVideo?.id ?? ''}
                onSelectVideo={handleSelectVideo}
                onToggleSave={handleToggleSave}
                onClearHistory={() => setHistoryEntries([])}
                onGoToPlayer={() => setActiveView('player')}
              />
            )}
          </main>

          <footer className="border-t border-zinc-900 px-4 py-5 sm:px-6 lg:px-10">
            <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-4 text-xs text-zinc-500">
              <span>SpinReel · Live Random YouTube Music Videos</span>
              <span>Infinite discovery across YouTube</span>
            </div>
          </footer>
        </>
      )}

      <AddVideoModal
        isOpen={isAddModalOpen}
        existingIds={existingIds}
        onClose={() => setIsAddModalOpen(false)}
        onAddVideo={handleAddVideo}
      />
    </div>
  );
}
