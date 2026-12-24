import { Volume2 } from 'lucide-react';
import { useYouTubePlayer } from '../hooks/useYouTubePlayer';
import { MusicVideo } from '../types/music';

interface FeedVideoPlayerProps {
  video: MusicVideo;
  preferMuted: boolean;
  showUnmutePrompt: boolean;
  skipNotice: string | null;
  onUnmuteClick: () => void;
  onEnded: () => void;
  onEmbedError: (videoId: string, errorCode: number) => void;
  onAutoplayMutedFallback: () => void;
}

const STAGE_BACKDROP = '/src/assets/images/stage_cinema_backdrop_1798072436238.jpg';

export function FeedVideoPlayer({
  video,
  preferMuted,
  showUnmutePrompt,
  skipNotice,
  onUnmuteClick,
  onEnded,
  onEmbedError,
  onAutoplayMutedFallback,
}: FeedVideoPlayerProps) {
  const {
    containerRef,
    isReady,
    isMuted,
    useFallbackIframe,
    unmuteAndPlay,
  } = useYouTubePlayer({
    videoId: video.id,
    preferMuted,
    onEnded,
    onEmbedError: (code) => onEmbedError(video.id, code),
    onAutoplayMutedFallback,
  });

  const handleUnmute = () => {
    unmuteAndPlay();
    onUnmuteClick();
  };

  return (
    <div className="relative aspect-video w-full overflow-hidden bg-black">
      {!isReady && !useFallbackIframe && (
        <div className="pointer-events-none absolute inset-0 z-0">
          <img
            src={STAGE_BACKDROP}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover opacity-55"
          />
          <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-t from-black/80 via-black/30 to-black/50">
            <span className="text-sm font-medium text-zinc-200">
              Starting playback...
            </span>
          </div>
        </div>
      )}

      {useFallbackIframe ? (
        <iframe
          key={`${video.id}-${preferMuted ? 'm' : 'u'}`}
          src={`https://www.youtube-nocookie.com/embed/${video.id}?autoplay=1&mute=${preferMuted ? 1 : 0}&controls=1&rel=0&modestbranding=1&playsinline=1`}
          title={`${video.artist} — ${video.title}`}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          className="relative z-10 h-full w-full border-0"
        />
      ) : (
        <div ref={containerRef} className="relative z-10 h-full w-full" />
      )}

      {(showUnmutePrompt || (preferMuted && isMuted)) && (
        <button
          type="button"
          onClick={handleUnmute}
          className="absolute top-4 right-4 z-20 inline-flex min-h-10 items-center gap-2 rounded-lg bg-rose-600/95 px-4 py-2 text-xs font-semibold text-white shadow-lg backdrop-blur-sm transition-colors hover:bg-rose-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white whitespace-nowrap cursor-pointer"
        >
          <Volume2 className="h-4 w-4" aria-hidden="true" />
          <span>Unmute Audio</span>
        </button>
      )}

      {skipNotice && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none absolute top-4 left-4 right-4 z-20 mx-auto max-w-md rounded-lg border border-zinc-700/80 bg-zinc-950/95 px-4 py-2.5 text-center text-xs font-medium text-zinc-200 backdrop-blur-md"
        >
          {skipNotice}
        </div>
      )}
    </div>
  );
}
