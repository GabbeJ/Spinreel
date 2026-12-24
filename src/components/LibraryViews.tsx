import { useMemo, useState } from 'react';
import { Bookmark, Play, Search, Shuffle, Trash2 } from 'lucide-react';
import { HistoryEntry, MusicVideo } from '../types/music';
import { VideoThumbnail } from './VideoThumbnail';

const EMPTY_ARTWORK = '/src/assets/images/vinyl_crate_editorial_1798072437098.jpg';

interface SavedViewProps {
  savedVideos: MusicVideo[];
  currentVideoId: string;
  onSelectVideo: (video: MusicVideo) => void;
  onToggleSave: (videoId: string) => void;
  onSpinSaved: () => void;
  onGoToPlayer: () => void;
}

export function SavedView({
  savedVideos,
  currentVideoId,
  onSelectVideo,
  onToggleSave,
  onSpinSaved,
  onGoToPlayer,
}: SavedViewProps) {
  return (
    <section aria-label="Saved music videos" className="space-y-8">
      <div className="flex flex-col gap-4 border-b border-zinc-800/80 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-white">
            Saved Crate
          </h1>
          <p className="mt-1.5 text-sm text-zinc-400">
            <span className="font-mono tabular-nums">{savedVideos.length}</span>{' '}
            {savedVideos.length === 1 ? 'music video' : 'music videos'} bookmarked in this browser
          </p>
        </div>

        {savedVideos.length > 0 && (
          <button
            type="button"
            onClick={onSpinSaved}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-rose-500 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-400"
          >
            <Shuffle className="h-4 w-4" aria-hidden="true" />
            <span>Spin Saved Only</span>
          </button>
        )}
      </div>

      {savedVideos.length === 0 ? (
        <div className="grid gap-8 overflow-hidden rounded-xl border border-zinc-800/80 bg-[#0d0d10] lg:grid-cols-2 lg:items-stretch">
          <div className="relative min-h-[240px] lg:min-h-[320px]">
            <img
              src={EMPTY_ARTWORK}
              alt="Vinyl records and analog tape reels on a dark studio table"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 hidden bg-gradient-to-r from-black/20 to-[#0d0d10]/80 lg:block" />
          </div>
          <div className="flex flex-col justify-center p-8 lg:p-10">
            <h2 className="font-display text-2xl font-semibold text-white [text-wrap:balance]">
              Your saved crate is empty
            </h2>
            <p className="mt-2.5 max-w-md text-sm leading-relaxed text-zinc-400">
              Press Save while scrolling through random YouTube music videos to bookmark hidden gems and shuffle through them anytime.
            </p>
            <div className="mt-6">
              <button
                type="button"
                onClick={onGoToPlayer}
                className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-rose-500 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Shuffle className="h-4 w-4" aria-hidden="true" />
                <span>Back to Feed</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {savedVideos.map((video) => (
            <VideoGridCard
              key={video.id}
              video={video}
              isCurrent={video.id === currentVideoId}
              isSaved={true}
              onPlay={() => onSelectVideo(video)}
              onToggleSave={() => onToggleSave(video.id)}
            />
          ))}
        </div>
      )}
    </section>
  );
}

interface HistoryViewProps {
  historyEntries: HistoryEntry[];
  videoLookup: Map<string, MusicVideo>;
  savedIds: Set<string>;
  currentVideoId: string;
  onSelectVideo: (video: MusicVideo) => void;
  onToggleSave: (videoId: string) => void;
  onClearHistory: () => void;
  onGoToPlayer: () => void;
}

export function HistoryView({
  historyEntries,
  videoLookup,
  savedIds,
  currentVideoId,
  onSelectVideo,
  onToggleSave,
  onClearHistory,
  onGoToPlayer,
}: HistoryViewProps) {
  const [query, setQuery] = useState('');

  const resolved = useMemo(() => {
    const q = query.trim().toLowerCase();
    return historyEntries
      .map((entry) => ({
        entry,
        video: videoLookup.get(entry.videoId),
      }))
      .filter((item): item is { entry: HistoryEntry; video: MusicVideo } => Boolean(item.video))
      .filter(({ video }) => {
        if (!q) return true;
        return (
          video.title.toLowerCase().includes(q) ||
          video.artist.toLowerCase().includes(q) ||
          video.genre.toLowerCase().includes(q)
        );
      });
  }, [historyEntries, videoLookup, query]);

  const formatTime = (timestamp: number) => {
    try {
      return new Intl.DateTimeFormat(undefined, {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      }).format(new Date(timestamp));
    } catch {
      return '';
    }
  };

  return (
    <section aria-label="Playback history" className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-zinc-800/80 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-white">
            Discovery History
          </h1>
          <p className="mt-1.5 text-sm text-zinc-400">
            <span className="font-mono tabular-nums">{resolved.length}</span> discovered tracks stored locally
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {historyEntries.length > 0 && (
            <>
              <div className="relative min-w-[220px] flex-1 sm:flex-initial">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search discovered tracks..."
                  aria-label="Search history"
                  className="min-h-10 w-full rounded-lg border border-zinc-800 bg-[#111114] pl-9 pr-3 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-zinc-600 focus:outline-none"
                />
              </div>

              <button
                type="button"
                onClick={onClearHistory}
                className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-zinc-800 bg-[#111114] px-4 py-2 text-xs font-medium text-zinc-300 transition-colors hover:border-zinc-700 hover:bg-zinc-800 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Clear History</span>
              </button>
            </>
          )}
        </div>
      </div>

      {resolved.length === 0 ? (
        <div className="rounded-xl border border-zinc-800/80 bg-[#0d0d10] px-6 py-16 text-center">
          <p className="text-base font-medium text-zinc-200">
            {historyEntries.length > 0 ? 'No matching tracks in history' : 'No playback history yet'}
          </p>
          <p className="mt-1.5 text-sm text-zinc-400">
            {historyEntries.length > 0
              ? 'Try another search term.'
              : 'Scroll through the feed and every random YouTube music video you watch will be logged here.'}
          </p>
          <button
            type="button"
            onClick={historyEntries.length > 0 ? () => setQuery('') : onGoToPlayer}
            className="mt-5 inline-flex min-h-10 items-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-rose-500 cursor-pointer"
          >
            <span>{historyEntries.length > 0 ? 'Clear Search' : 'Open Feed'}</span>
          </button>
        </div>
      ) : (
        <ul className="divide-y divide-zinc-800/70 rounded-xl border border-zinc-800/80 bg-[#0d0d10]">
          {resolved.map(({ entry, video }) => {
            const isSaved = savedIds.has(video.id);
            const isCurrent = video.id === currentVideoId;
            return (
              <li
                key={`${entry.videoId}-${entry.playedAt}`}
                className="group flex items-center gap-4 px-4 py-3 transition-colors hover:bg-zinc-900/60"
              >
                <button
                  type="button"
                  onClick={() => onSelectVideo(video)}
                  className="flex min-w-0 flex-1 items-center gap-4 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-500 rounded-md"
                >
                  <div className="relative w-28 sm:w-32 shrink-0 overflow-hidden rounded-md border border-zinc-800/80">
                    <VideoThumbnail video={video} />
                    <div className="absolute inset-0 flex items-center justify-center bg-black/45 opacity-0 transition-opacity duration-150 group-hover:opacity-100">
                      <Play className="h-5 w-5 fill-white text-white" aria-hidden="true" />
                    </div>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p
                      className={`truncate text-sm sm:text-base font-medium ${
                        isCurrent ? 'text-rose-400' : 'text-zinc-100 group-hover:text-white'
                      }`}
                    >
                      {video.title}
                    </p>
                    <p className="truncate text-xs sm:text-sm text-zinc-400">
                      {video.artist}
                    </p>
                    <p className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-zinc-500">
                      <span>{video.genre}</span>
                      {video.views && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{video.views}</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{formatTime(entry.playedAt)}</span>
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onToggleSave(video.id)}
                  aria-label={isSaved ? `Remove ${video.title} from saved` : `Save ${video.title}`}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-white cursor-pointer"
                >
                  <Bookmark
                    className={`h-4 w-4 ${isSaved ? 'fill-rose-500 text-rose-500' : ''}`}
                    aria-hidden="true"
                  />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

interface VideoGridCardProps {
  video: MusicVideo;
  isCurrent: boolean;
  isSaved: boolean;
  onPlay: () => void;
  onToggleSave: () => void;
}

function VideoGridCard({
  video,
  isCurrent,
  isSaved,
  onPlay,
  onToggleSave,
}: VideoGridCardProps) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-zinc-800/80 bg-[#0d0d10] transition-colors hover:border-zinc-700">
      <button
        type="button"
        onClick={onPlay}
        className="relative block w-full text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-rose-500"
      >
        <VideoThumbnail video={video} />
        <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity duration-150 group-hover:opacity-100">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-600/95 text-white">
            <Play className="h-5 w-5 translate-x-0.5 fill-white" aria-hidden="true" />
          </span>
        </div>
      </button>

      <div className="flex flex-1 items-start justify-between gap-3 p-4">
        <button
          type="button"
          onClick={onPlay}
          className="min-w-0 flex-1 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-rose-500 rounded"
        >
          <h3
            className={`truncate font-display text-base font-semibold ${
              isCurrent ? 'text-rose-400' : 'text-zinc-100 group-hover:text-white'
            }`}
          >
            {video.title}
          </h3>
          <p className="mt-0.5 truncate text-sm text-zinc-400">{video.artist}</p>
          <p className="mt-2 text-xs text-zinc-500">
            {video.genre}
            {video.views ? ` · ${video.views}` : ` · ${video.year}`}
          </p>
        </button>

        <button
          type="button"
          onClick={onToggleSave}
          aria-label={isSaved ? `Remove ${video.title} from saved` : `Save ${video.title}`}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-white cursor-pointer"
        >
          <Bookmark
            className={`h-4 w-4 ${isSaved ? 'fill-rose-500 text-rose-500' : ''}`}
            aria-hidden="true"
          />
        </button>
      </div>
    </article>
  );
}
