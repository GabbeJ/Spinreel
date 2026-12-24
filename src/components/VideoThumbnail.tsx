import { useState } from 'react';
import { MusicVideo } from '../types/music';

interface VideoThumbnailProps {
  video: MusicVideo;
  className?: string;
  showDuration?: boolean;
}

const FALLBACK_ARTWORK = '/src/assets/images/vinyl_crate_editorial_1798072437098.jpg';

export function VideoThumbnail({
  video,
  className = '',
  showDuration = true,
}: VideoThumbnailProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div
      className={`relative aspect-video overflow-hidden bg-zinc-950 select-none ${className}`}
    >
      {!imgFailed ? (
        <img
          src={`https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`}
          alt={`${video.artist} — ${video.title}`}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover transition-transform duration-200 ease-out group-hover:scale-[1.03]"
        />
      ) : (
        <div className="relative h-full w-full">
          <img
            src={FALLBACK_ARTWORK}
            alt={`${video.artist} — ${video.title}`}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover opacity-70"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-black/20 flex flex-col justify-end p-2.5">
            <span className="font-mono text-[10px] text-zinc-300 tabular-nums">
              {video.year}
            </span>
            <span className="text-xs font-medium text-white truncate">
              {video.artist}
            </span>
          </div>
        </div>
      )}

      {showDuration && video.duration && (
        <span className="absolute bottom-1.5 right-1.5 rounded bg-black/80 px-1.5 py-0.5 font-mono text-[11px] font-medium text-zinc-100 tabular-nums backdrop-blur-xs">
          {video.duration}
        </span>
      )}
    </div>
  );
}
