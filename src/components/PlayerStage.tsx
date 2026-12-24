import { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  Loader2,
  Play,
  RotateCcw,
  Shuffle,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { DECADES, GENRES } from '../data/videos';
import {
  DecadeFilter,
  GenreFilter,
  MusicVideo,
} from '../types/music';
import { FeedVideoPlayer } from './FeedVideoPlayer';
import { VideoThumbnail } from './VideoThumbnail';

interface ScrollCommand {
  index: number;
  token: number;
  instant?: boolean;
}

interface PlayerStageProps {
  feedVideos: MusicVideo[];
  activeIndex: number;
  scrollCommand: ScrollCommand | null;
  genreFilter: GenreFilter;
  decadeFilter: DecadeFilter;
  autoNext: boolean;
  preferMuted: boolean;
  showUnmutePrompt: boolean;
  isLoadingInitial: boolean;
  isFetchingMore: boolean;
  savedIds: Set<string>;
  savedCount: number;
  customCount: number;
  skipNotice: string | null;
  onActiveIndexChange: (index: number) => void;
  onScrollNext: () => void;
  onScrollPrev: () => void;
  onFreshShuffle: () => void;
  onToggleSave: (videoId: string) => void;
  onToggleMute: () => void;
  onUnmuteClick: () => void;
  onToggleAutoNext: () => void;
  onGenreChange: (genre: GenreFilter) => void;
  onDecadeChange: (decade: DecadeFilter) => void;
  onResetFilters: () => void;
  onVideoEnded: () => void;
  onEmbedError: (videoId: string, errorCode: number) => void;
  onAutoplayMutedFallback: () => void;
}

const STAGE_BACKDROP = '/src/assets/images/stage_cinema_backdrop_1798072436238.jpg';

export function PlayerStage({
  feedVideos,
  activeIndex,
  scrollCommand,
  genreFilter,
  decadeFilter,
  autoNext,
  preferMuted,
  showUnmutePrompt,
  isLoadingInitial,
  isFetchingMore,
  savedIds,
  savedCount,
  customCount,
  skipNotice,
  onActiveIndexChange,
  onScrollNext,
  onScrollPrev,
  onFreshShuffle,
  onToggleSave,
  onToggleMute,
  onUnmuteClick,
  onToggleAutoNext,
  onGenreChange,
  onDecadeChange,
  onResetFilters,
  onVideoEnded,
  onEmbedError,
  onAutoplayMutedFallback,
}: PlayerStageProps) {
  const snapContainerRef = useRef<HTMLDivElement | null>(null);
  const slideRefs = useRef<Map<number, HTMLDivElement>>(new Map());
  const programmaticLockUntilRef = useRef<number>(0);
  const scrollSettleTimerRef = useRef<number | null>(null);
  const activeIndexRef = useRef(activeIndex);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCardClick = (index: number) => {
    const slideEl = slideRefs.current.get(index);
    if (slideEl) {
      programmaticLockUntilRef.current = Date.now() + 650;
      slideEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    onUnmuteClick();
    onActiveIndexChange(index);
  };

  useEffect(() => {
    activeIndexRef.current = activeIndex;
  }, [activeIndex]);

  useEffect(() => {
    if (!scrollCommand || isLoadingInitial) return;
    const container = snapContainerRef.current;
    const slideEl = slideRefs.current.get(scrollCommand.index);
    if (!container || !slideEl) return;

    programmaticLockUntilRef.current = Date.now() + (scrollCommand.instant ? 150 : 650);
    if (scrollCommand.instant && scrollCommand.index === 0) {
      container.scrollTop = 0;
    } else {
      slideEl.scrollIntoView({
        behavior: scrollCommand.instant ? 'auto' : 'smooth',
        block: 'start',
      });
    }
  }, [scrollCommand, isLoadingInitial]);

  useEffect(() => {
    if (isLoadingInitial) return;
    const container = snapContainerRef.current;
    if (!container) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (Date.now() < programmaticLockUntilRef.current) return;

        let bestEntry: IntersectionObserverEntry | null = null;
        for (const entry of entries) {
          if (entry.isIntersecting) {
            if (!bestEntry || entry.intersectionRatio > bestEntry.intersectionRatio) {
              bestEntry = entry;
            }
          }
        }

        if (bestEntry && bestEntry.intersectionRatio >= 0.55) {
          const idxAttr = bestEntry.target.getAttribute('data-slide-index');
          const parsedIdx = idxAttr !== null ? Number.parseInt(idxAttr, 10) : -1;
          if (parsedIdx >= 0 && parsedIdx !== activeIndexRef.current) {
            onActiveIndexChange(parsedIdx);
          }
        }
      },
      {
        root: container,
        threshold: [0.55, 0.75, 0.9],
      }
    );

    slideRefs.current.forEach((el) => {
      observer.observe(el);
    });

    return () => {
      observer.disconnect();
    };
  }, [feedVideos, isLoadingInitial, onActiveIndexChange]);

  useEffect(() => {
    return () => {
      if (scrollSettleTimerRef.current) {
        window.clearTimeout(scrollSettleTimerRef.current);
      }
    };
  }, []);

  const handleContainerScroll = () => {
    if (Date.now() < programmaticLockUntilRef.current) return;
    const container = snapContainerRef.current;
    if (!container || container.clientHeight <= 0) return;

    if (scrollSettleTimerRef.current) {
      window.clearTimeout(scrollSettleTimerRef.current);
    }

    scrollSettleTimerRef.current = window.setTimeout(() => {
      const el = snapContainerRef.current;
      if (!el || el.clientHeight <= 0) return;
      if (Date.now() < programmaticLockUntilRef.current) return;
      const snappedIdx = Math.round(el.scrollTop / el.clientHeight);
      if (
        snappedIdx >= 0 &&
        snappedIdx < feedVideos.length &&
        snappedIdx !== activeIndexRef.current
      ) {
        onActiveIndexChange(snappedIdx);
      }
    }, 110);
  };

  const handleCopyLink = async (videoId: string) => {
    const url = `https://www.youtube.com/watch?v=${videoId}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(videoId);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === videoId ? null : prev));
      }, 1800);
    } catch {
      // Clipboard blocked
    }
  };

  const genreOptions: { value: GenreFilter; label: string }[] = [
    { value: 'All', label: 'All YouTube' },
    ...GENRES.map((g) => ({ value: g as GenreFilter, label: g })),
    ...(savedCount > 0 ? [{ value: 'Saved' as GenreFilter, label: `Saved (${savedCount})` }] : []),
    ...(customCount > 0 ? [{ value: 'Custom' as GenreFilter, label: `Added (${customCount})` }] : []),
  ];

  return (
    <section
      aria-label="Scrollable random music video feed"
      className="flex min-w-0 flex-1 flex-col overflow-hidden"
    >
      {/* Compact Single-Row Filter & Shuffle Bar */}
      <div className="flex items-center justify-between gap-4 border-b border-zinc-800/80 bg-[#070708] px-4 py-2.5 sm:px-6 lg:px-10 shrink-0">
        <div
          className="flex items-center gap-1.5 overflow-x-auto scrollbar-subtle"
          role="group"
          aria-label="Filter by genre"
        >
          {genreOptions.map((option) => {
            const active = genreFilter === option.value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => onGenreChange(option.value)}
                aria-pressed={active}
                className={`min-h-8 rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-500 ${
                  active
                    ? 'bg-zinc-100 text-zinc-950'
                    : 'bg-[#121216] text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <select
            aria-label="Filter by decade"
            value={decadeFilter}
            onChange={(e) => onDecadeChange(e.target.value as DecadeFilter)}
            className="min-h-8 rounded-md border border-zinc-800 bg-[#111114] px-2.5 py-1 text-xs font-medium text-zinc-200 focus:border-zinc-600 focus:outline-none cursor-pointer"
          >
            <option value="All" className="bg-zinc-950 text-zinc-100">
              All Eras
            </option>
            {DECADES.map((d) => (
              <option key={d} value={d} className="bg-zinc-950 text-zinc-100">
                {d}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onToggleAutoNext}
            aria-pressed={autoNext}
            className="hidden sm:inline-flex min-h-8 items-center rounded-md border border-zinc-800 bg-[#111114] px-2.5 py-1 text-xs font-medium text-zinc-300 transition-colors hover:border-zinc-700 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            Auto-Next: {autoNext ? 'On' : 'Off'}
          </button>

          <button
            type="button"
            onClick={onFreshShuffle}
            disabled={isLoadingInitial}
            title="Pull a completely new random batch from YouTube"
            className="inline-flex min-h-8 items-center gap-1.5 rounded-md border border-zinc-800 bg-[#111114] px-2.5 py-1 text-xs font-medium text-zinc-200 transition-colors hover:border-zinc-700 hover:bg-zinc-800 hover:text-white disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden md:inline">Fresh Batch</span>
          </button>
        </div>
      </div>

      {/* TikTok-Style Full-Width Vertical Snap-Scroll Feed */}
      {isLoadingInitial ? (
        <div className="flex flex-1 items-center justify-center p-6">
          <div className="relative w-full max-w-[960px] overflow-hidden rounded-2xl border border-zinc-800/80 bg-black aspect-video">
            <img
              src={STAGE_BACKDROP}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover opacity-50"
            />
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-gradient-to-t from-black/85 via-black/45 to-black/50 px-6 text-center">
              <Loader2 className="h-7 w-7 animate-spin text-rose-500" aria-hidden="true" />
              <p className="font-display text-lg font-medium text-white">
                Finding random music videos across YouTube...
              </p>
              <p className="text-xs text-zinc-400">
                Building a fresh, unique scroll stream for your session
              </p>
            </div>
          </div>
        </div>
      ) : feedVideos.length === 0 ? (
        <div className="flex flex-1 items-center justify-center p-6">
          <div className="max-w-md rounded-xl border border-zinc-800 bg-[#0d0d10] p-8 text-center">
            <p className="font-display text-xl font-semibold text-white">
              No matching music videos
            </p>
            <p className="mt-2 text-sm text-zinc-400">
              Try resetting your filter or pulling a fresh random batch from YouTube.
            </p>
            <button
              type="button"
              onClick={onResetFilters}
              className="mt-5 inline-flex min-h-10 items-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-rose-500 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Reset Filters</span>
            </button>
          </div>
        </div>
      ) : (
        <div
          ref={snapContainerRef}
          onScroll={handleContainerScroll}
          className="flex-1 min-h-0 overflow-y-scroll snap-y snap-mandatory scrollbar-subtle"
        >
          {feedVideos.map((video, index) => {
            const isActive = index === activeIndex;
            const isSaved = savedIds.has(video.id);
            const isCopied = copiedId === video.id;
            const displayIndex = String(index + 1).padStart(2, '0');

            return (
              <div
                key={`${video.id}-${index}`}
                data-slide-index={index}
                ref={(el) => {
                  if (el) {
                    slideRefs.current.set(index, el);
                  } else {
                    slideRefs.current.delete(index);
                  }
                }}
                className="flex h-full w-full snap-start snap-always items-center justify-center px-4 py-4 sm:px-6 sm:py-5 lg:px-12"
              >
                <div className="flex w-full max-w-[1140px] flex-col items-center gap-4 sm:flex-row sm:items-center sm:gap-7">
                  {/* Center Cinema Video + Track Metadata */}
                  <div className="flex w-full min-w-0 flex-1 flex-col">
                    <div
                      className={`overflow-hidden rounded-2xl border bg-black transition-colors duration-200 ${
                        isActive
                          ? 'border-zinc-700/90 shadow-2xl shadow-black/80'
                          : 'border-zinc-800/70 opacity-75'
                      }`}
                    >
                      {isActive ? (
                        <FeedVideoPlayer
                          key={video.id}
                          video={video}
                          preferMuted={preferMuted}
                          showUnmutePrompt={showUnmutePrompt}
                          skipNotice={skipNotice}
                          onUnmuteClick={onUnmuteClick}
                          onEnded={onVideoEnded}
                          onEmbedError={onEmbedError}
                          onAutoplayMutedFallback={onAutoplayMutedFallback}
                        />
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleCardClick(index)}
                          className="group relative block w-full text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-rose-500"
                          aria-label={`Play ${video.title} by ${video.artist}`}
                        >
                          <VideoThumbnail video={video} />
                          <div className="absolute inset-0 flex items-center justify-center bg-black/45 transition-colors group-hover:bg-black/30">
                            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-rose-600/95 text-white">
                              <Play className="h-6 w-6 translate-x-0.5 fill-white" aria-hidden="true" />
                            </span>
                          </div>
                        </button>
                      )}
                    </div>

                    {/* Clean Unboxed Track Metadata */}
                    <div className="mt-3.5 flex items-end justify-between gap-4 px-0.5">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline gap-2.5">
                          <span className="font-mono text-xs text-zinc-500 tabular-nums shrink-0">
                            {displayIndex}
                          </span>
                          <h1 className="truncate font-display text-xl font-semibold tracking-tight text-white sm:text-2xl">
                            {video.title}
                          </h1>
                        </div>
                        <p className="mt-0.5 truncate text-sm font-medium text-zinc-300 sm:text-base">
                          {video.artist}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-zinc-400">
                          <span>{video.genre}</span>
                          {video.views && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums">{video.views}</span>
                            </>
                          )}
                          {video.publishedText ? (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{video.publishedText}</span>
                            </>
                          ) : (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums">{video.year}</span>
                            </>
                          )}
                          {video.duration && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums">{video.duration}</span>
                            </>
                          )}
                        </div>
                      </div>

                      {index === 0 && activeIndex === 0 && (
                        <button
                          type="button"
                          onClick={onScrollNext}
                          className="hidden md:inline-flex items-center gap-1.5 text-xs text-zinc-400 transition-colors hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <span>Scroll for next video</span>
                          <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}

                      {isFetchingMore && index === feedVideos.length - 1 && (
                        <span className="inline-flex items-center gap-1.5 text-xs text-zinc-400 whitespace-nowrap shrink-0">
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-rose-500" aria-hidden="true" />
                          <span>Loading more...</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Vertical TikTok-Style Action Rail (horizontal on mobile) */}
                  <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:flex-col sm:justify-center sm:gap-3.5 shrink-0">
                    <ActionRailButton
                      onClick={onScrollPrev}
                      disabled={index === 0}
                      label="Prev"
                      title="Previous video (Up Arrow)"
                    >
                      <ChevronUp className="h-5 w-5" aria-hidden="true" />
                    </ActionRailButton>

                    <ActionRailButton
                      onClick={onScrollNext}
                      primary
                      label="Next"
                      title="Next random video (Down Arrow or Space)"
                    >
                      <ChevronDown className="h-5 w-5" aria-hidden="true" />
                    </ActionRailButton>

                    <ActionRailButton
                      onClick={() => onToggleSave(video.id)}
                      active={isSaved}
                      label={isSaved ? 'Saved' : 'Save'}
                      title="Save video (S)"
                    >
                      <Bookmark
                        className={`h-5 w-5 ${isSaved ? 'fill-rose-500 text-rose-500' : ''}`}
                        aria-hidden="true"
                      />
                    </ActionRailButton>

                    <ActionRailButton
                      onClick={onToggleMute}
                      label={preferMuted ? 'Muted' : 'Sound'}
                      title="Toggle audio (M)"
                    >
                      {preferMuted ? (
                        <VolumeX className="h-5 w-5 text-zinc-400" aria-hidden="true" />
                      ) : (
                        <Volume2 className="h-5 w-5" aria-hidden="true" />
                      )}
                    </ActionRailButton>

                    <ActionRailButton
                      onClick={() => handleCopyLink(video.id)}
                      label={isCopied ? 'Copied' : 'Share'}
                      title="Copy YouTube link"
                    >
                      {isCopied ? (
                        <Check className="h-5 w-5 text-emerald-400" aria-hidden="true" />
                      ) : (
                        <Copy className="h-4 w-4" aria-hidden="true" />
                      )}
                    </ActionRailButton>

                    <a
                      href={`https://www.youtube.com/watch?v=${video.id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Open on YouTube"
                      className="flex flex-col items-center gap-1 text-zinc-400 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-500 rounded-lg"
                    >
                      <span className="flex h-11 w-11 items-center justify-center rounded-full border border-zinc-800 bg-[#121216] transition-colors hover:border-zinc-700 hover:bg-zinc-800">
                        <ExternalLink className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="text-[11px] font-medium whitespace-nowrap">
                        YouTube
                      </span>
                    </a>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

interface ActionRailButtonProps {
  onClick: () => void;
  disabled?: boolean;
  primary?: boolean;
  active?: boolean;
  label: string;
  title: string;
  children: React.ReactNode;
}

function ActionRailButton({
  onClick,
  disabled = false,
  primary = false,
  active = false,
  label,
  title,
  children,
}: ActionRailButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      className="group flex flex-col items-center gap-1 disabled:cursor-not-allowed disabled:opacity-35 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-500 rounded-lg"
    >
      <span
        className={`flex h-11 w-11 items-center justify-center rounded-full border transition-all duration-150 ${
          primary
            ? 'border-rose-500 bg-rose-600 text-white group-hover:bg-rose-500 group-active:scale-95'
            : active
              ? 'border-rose-500/60 bg-rose-600/15 text-rose-200 group-hover:bg-rose-600/25'
              : 'border-zinc-800 bg-[#121216] text-zinc-200 group-hover:border-zinc-700 group-hover:bg-zinc-800'
        }`}
      >
        {children}
      </span>
      <span className="text-[11px] font-medium text-zinc-400 group-hover:text-zinc-200 whitespace-nowrap">
        {label}
      </span>
    </button>
  );
}
