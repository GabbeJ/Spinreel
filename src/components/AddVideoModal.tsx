import { FormEvent, useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { extractYouTubeId, GENRES, yearToDecade } from '../data/videos';
import { Genre, MusicVideo } from '../types/music';

interface AddVideoModalProps {
  isOpen: boolean;
  existingIds: Set<string>;
  onClose: () => void;
  onAddVideo: (video: MusicVideo, playImmediately: boolean) => void;
}

export function AddVideoModal({
  isOpen,
  existingIds,
  onClose,
  onAddVideo,
}: AddVideoModalProps) {
  const [urlInput, setUrlInput] = useState('');
  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [genre, setGenre] = useState<Genre>('Indie & Alt');
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [playNow, setPlayNow] = useState(true);
  const [lookupStatus, setLookupStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const parsedId = extractYouTubeId(urlInput);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!parsedId) {
      setLookupStatus(null);
      return;
    }

    let cancelled = false;
    setLookupStatus('Looking up title from YouTube...');

    fetch(
      `https://www.youtube.com/oembed?url=${encodeURIComponent(
        `https://www.youtube.com/watch?v=${parsedId}`
      )}&format=json`
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { title?: string; author_name?: string } | null) => {
        if (cancelled) return;
        if (!data || !data.title) {
          setLookupStatus(null);
          return;
        }
        const rawTitle = data.title.trim();
        const dashMatch = rawTitle.split(/\s[-–—]\s/);
        if (dashMatch.length >= 2) {
          const parsedArtist = dashMatch[0].trim();
          const parsedSong = dashMatch
            .slice(1)
            .join(' - ')
            .replace(/\s*\((Official.*?|Music Video.*?|Video.*?)\)/gi, '')
            .replace(/\s*\[(Official.*?|Music Video.*?)\]/gi, '')
            .trim();
          setArtist((prev) => prev || parsedArtist);
          setTitle((prev) => prev || parsedSong || rawTitle);
        } else {
          setTitle((prev) => prev || rawTitle);
          if (data.author_name) {
            setArtist((prev) =>
              prev || data.author_name!.replace(/\s*-\s*Topic$/i, '').replace(/VEVO$/i, '').trim()
            );
          }
        }
        setLookupStatus('Video details loaded from YouTube.');
      })
      .catch(() => {
        if (!cancelled) {
          setLookupStatus(null);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [parsedId]);

  if (!isOpen) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!parsedId) {
      setError('Paste a valid YouTube link or 11-character video ID.');
      return;
    }

    if (existingIds.has(parsedId)) {
      setError('This YouTube video is already in your SpinReel catalog.');
      return;
    }

    const cleanTitle = title.trim();
    const cleanArtist = artist.trim();
    if (!cleanTitle || !cleanArtist) {
      setError('Enter both a song title and artist name.');
      return;
    }

    const parsedYear = Number.parseInt(year, 10);
    const validYear =
      Number.isFinite(parsedYear) && parsedYear >= 1950 && parsedYear <= 2030
        ? parsedYear
        : new Date().getFullYear();

    const newVideo: MusicVideo = {
      id: parsedId,
      title: cleanTitle,
      artist: cleanArtist,
      genre,
      year: validYear,
      decade: yearToDecade(validYear),
      duration: '',
      isCustom: true,
    };

    onAddVideo(newVideo, playNow);
    setUrlInput('');
    setTitle('');
    setArtist('');
    setError(null);
    setLookupStatus(null);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-video-heading"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg overflow-hidden rounded-xl border border-zinc-800 bg-[#0d0d10]">
        <div className="flex items-center justify-between border-b border-zinc-800 px-6 py-4">
          <h2 id="add-video-heading" className="font-display text-lg font-semibold text-white">
            Add YouTube Music Video
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          <div>
            <label htmlFor="yt-url" className="block text-xs font-medium text-zinc-300">
              YouTube URL or Video ID
            </label>
            <input
              id="yt-url"
              type="text"
              value={urlInput}
              onChange={(e) => {
                setUrlInput(e.target.value);
                setError(null);
              }}
              placeholder="https://www.youtube.com/watch?v=..."
              className="mt-1.5 min-h-11 w-full rounded-lg border border-zinc-800 bg-[#141418] px-3.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-zinc-600 focus:outline-none"
              autoFocus
            />
            {lookupStatus && (
              <p className="mt-1.5 text-xs text-zinc-400">{lookupStatus}</p>
            )}
          </div>

          {parsedId && (
            <div className="overflow-hidden rounded-lg border border-zinc-800 bg-black">
              <img
                src={`https://i.ytimg.com/vi/${parsedId}/hqdefault.jpg`}
                alt="YouTube video preview thumbnail"
                referrerPolicy="no-referrer"
                className="aspect-video w-full object-cover"
              />
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="yt-title" className="block text-xs font-medium text-zinc-300">
                Song Title
              </label>
              <input
                id="yt-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Digital Love"
                className="mt-1.5 min-h-11 w-full rounded-lg border border-zinc-800 bg-[#141418] px-3.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-zinc-600 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="yt-artist" className="block text-xs font-medium text-zinc-300">
                Artist
              </label>
              <input
                id="yt-artist"
                type="text"
                value={artist}
                onChange={(e) => setArtist(e.target.value)}
                placeholder="e.g. Daft Punk"
                className="mt-1.5 min-h-11 w-full rounded-lg border border-zinc-800 bg-[#141418] px-3.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-zinc-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="yt-genre" className="block text-xs font-medium text-zinc-300">
                Genre
              </label>
              <select
                id="yt-genre"
                value={genre}
                onChange={(e) => setGenre(e.target.value as Genre)}
                className="mt-1.5 min-h-11 w-full rounded-lg border border-zinc-800 bg-[#141418] px-3.5 text-sm text-zinc-100 focus:border-zinc-600 focus:outline-none"
              >
                {GENRES.map((g) => (
                  <option key={g} value={g} className="bg-zinc-950 text-zinc-100">
                    {g}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="yt-year" className="block text-xs font-medium text-zinc-300">
                Release Year
              </label>
              <input
                id="yt-year"
                type="number"
                min={1950}
                max={2030}
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="mt-1.5 min-h-11 w-full rounded-lg border border-zinc-800 bg-[#141418] px-3.5 font-mono text-sm text-zinc-100 tabular-nums focus:border-zinc-600 focus:outline-none"
              />
            </div>
          </div>

          <label className="flex items-center gap-2.5 pt-1 text-sm text-zinc-300 cursor-pointer">
            <input
              type="checkbox"
              checked={playNow}
              onChange={(e) => setPlayNow(e.target.checked)}
              className="h-4 w-4 rounded border-zinc-700 bg-zinc-900 accent-rose-600"
            />
            <span>Play immediately after adding</span>
          </label>

          {error && (
            <p role="alert" className="text-xs font-medium text-rose-400">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 border-t border-zinc-800/80 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="min-h-10 rounded-lg border border-zinc-800 bg-transparent px-4 py-2 text-sm font-medium text-zinc-300 transition-colors hover:bg-zinc-800 hover:text-white cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-10 rounded-lg bg-rose-600 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-rose-500 cursor-pointer"
            >
              Add to Shuffle
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
