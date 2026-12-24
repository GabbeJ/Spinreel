import { useCallback, useEffect, useRef, useState } from 'react';

interface YTPlayerInstance {
  loadVideoById: (videoId: string) => void;
  cueVideoById: (videoId: string) => void;
  playVideo: () => void;
  pauseVideo: () => void;
  mute: () => void;
  unMute: () => void;
  isMuted: () => boolean;
  getPlayerState: () => number;
  destroy: () => void;
}

interface YTNamespace {
  Player: new (
    element: HTMLElement | string,
    options: {
      videoId: string;
      width?: string | number;
      height?: string | number;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: (event: { target: YTPlayerInstance }) => void;
        onStateChange?: (event: { data: number; target: YTPlayerInstance }) => void;
        onError?: (event: { data: number }) => void;
      };
    }
  ) => YTPlayerInstance;
  PlayerState: {
    UNSTARTED: number;
    ENDED: number;
    PLAYING: number;
    PAUSED: number;
    BUFFERING: number;
    CUED: number;
  };
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let apiLoadPromise: Promise<YTNamespace> | null = null;

function loadYouTubeIframeAPI(): Promise<YTNamespace> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('No window'));
  }
  if (window.YT && window.YT.Player) {
    return Promise.resolve(window.YT);
  }
  if (apiLoadPromise) {
    return apiLoadPromise;
  }

  apiLoadPromise = new Promise<YTNamespace>((resolve, reject) => {
    const timeout = window.setTimeout(() => {
      reject(new Error('YouTube IFrame API load timeout'));
    }, 5500);

    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      window.clearTimeout(timeout);
      if (prevReady) prevReady();
      if (window.YT && window.YT.Player) {
        resolve(window.YT);
      } else {
        reject(new Error('YT namespace unavailable'));
      }
    };

    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[src="https://www.youtube.com/iframe_api"]'
    );
    if (!existingScript) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.onerror = () => {
        window.clearTimeout(timeout);
        reject(new Error('Failed to load YouTube IFrame API script'));
      };
      document.head.appendChild(script);
    }
  });

  return apiLoadPromise;
}

interface UseYouTubePlayerOptions {
  videoId: string;
  preferMuted: boolean;
  onEnded: () => void;
  onEmbedError: (errorCode: number) => void;
  onAutoplayMutedFallback: () => void;
}

export function useYouTubePlayer({
  videoId,
  preferMuted,
  onEnded,
  onEmbedError,
  onAutoplayMutedFallback,
}: UseYouTubePlayerOptions) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayerInstance | null>(null);
  const initialVideoRef = useRef(videoId);
  const preferMutedRef = useRef(preferMuted);
  const onEndedRef = useRef(onEnded);
  const onEmbedErrorRef = useRef(onEmbedError);
  const onAutoplayMutedFallbackRef = useRef(onAutoplayMutedFallback);

  const [isReady, setIsReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(preferMuted);
  const [useFallbackIframe, setUseFallbackIframe] = useState(false);

  useEffect(() => {
    preferMutedRef.current = preferMuted;
  }, [preferMuted]);

  useEffect(() => {
    onEndedRef.current = onEnded;
  }, [onEnded]);

  useEffect(() => {
    onEmbedErrorRef.current = onEmbedError;
  }, [onEmbedError]);

  useEffect(() => {
    onAutoplayMutedFallbackRef.current = onAutoplayMutedFallback;
  }, [onAutoplayMutedFallback]);

  useEffect(() => {
    let cancelled = false;
    let autoplayCheckTimer1: number | null = null;
    let autoplayCheckTimer2: number | null = null;
    const hostEl = containerRef.current;
    if (!hostEl) return;

    const clearWatchdogs = () => {
      if (autoplayCheckTimer1) {
        window.clearTimeout(autoplayCheckTimer1);
        autoplayCheckTimer1 = null;
      }
      if (autoplayCheckTimer2) {
        window.clearTimeout(autoplayCheckTimer2);
        autoplayCheckTimer2 = null;
      }
    };

    loadYouTubeIframeAPI()
      .then((YT) => {
        if (cancelled || !hostEl) return;

        const mountDiv = document.createElement('div');
        mountDiv.style.width = '100%';
        mountDiv.style.height = '100%';
        hostEl.innerHTML = '';
        hostEl.appendChild(mountDiv);

        const startMuted = preferMutedRef.current;

        const ensurePlaying = (allowMuteFallback: boolean) => {
          if (cancelled || !playerRef.current) return;
          try {
            const state = playerRef.current.getPlayerState();
            if (
              state !== YT.PlayerState.PLAYING &&
              state !== YT.PlayerState.BUFFERING
            ) {
              if (allowMuteFallback) {
                playerRef.current.mute();
                setIsMuted(true);
                onAutoplayMutedFallbackRef.current();
              }
              playerRef.current.playVideo();
            }
          } catch {
            // Ignore transient YT state errors
          }
        };

        const player = new YT.Player(mountDiv, {
          videoId: initialVideoRef.current,
          width: '100%',
          height: '100%',
          playerVars: {
            autoplay: 1,
            mute: startMuted ? 1 : 0,
            controls: 1,
            fs: 1,
            rel: 0,
            modestbranding: 1,
            playsinline: 1,
            iv_load_policy: 3,
            origin: window.location.origin,
          },
          events: {
            onReady: (event) => {
              if (cancelled) return;
              const target = event.target;
              playerRef.current = target;
              setIsReady(true);

              try {
                if (preferMutedRef.current) {
                  target.mute();
                  setIsMuted(true);
                } else {
                  target.unMute();
                  setIsMuted(false);
                }
                target.playVideo();
              } catch {
                // Ignore initial call errors
              }

              // Retry unmuted or fall back to muted autoplay if the browser blocked
              // unmuted playback (e.g. initial load or after an async fetch).
              autoplayCheckTimer1 = window.setTimeout(() => ensurePlaying(true), 800);
              autoplayCheckTimer2 = window.setTimeout(() => ensurePlaying(true), 1800);
            },
            onStateChange: (event) => {
              if (cancelled) return;
              const state = event.data;
              if (state === YT.PlayerState.PLAYING) {
                clearWatchdogs();
                setIsPlaying(true);
                try {
                  setIsMuted(event.target.isMuted());
                } catch {
                  // Ignore
                }
              } else if (state === YT.PlayerState.PAUSED || state === YT.PlayerState.CUED) {
                setIsPlaying(false);
              } else if (state === YT.PlayerState.ENDED) {
                setIsPlaying(false);
                onEndedRef.current();
              }
            },
            onError: (event) => {
              if (cancelled) return;
              clearWatchdogs();
              setIsPlaying(false);
              onEmbedErrorRef.current(event.data);
            },
          },
        });

        playerRef.current = player;
      })
      .catch(() => {
        if (!cancelled) {
          setUseFallbackIframe(true);
        }
      });

    return () => {
      cancelled = true;
      clearWatchdogs();
      if (playerRef.current) {
        try {
          playerRef.current.destroy();
        } catch {
          // Ignore teardown errors
        }
        playerRef.current = null;
      }
      setIsReady(false);
    };
  }, []);

  useEffect(() => {
    const player = playerRef.current;
    if (!player || !isReady || useFallbackIframe) return;
    try {
      if (preferMuted) {
        player.mute();
        setIsMuted(true);
      } else {
        player.unMute();
        setIsMuted(false);
      }
    } catch {
      // Ignore
    }
  }, [preferMuted, isReady, useFallbackIframe]);

  const unmuteAndPlay = useCallback(() => {
    const player = playerRef.current;
    if (!player || !isReady) return;
    try {
      player.unMute();
      player.playVideo();
      setIsMuted(false);
    } catch {
      // Ignore
    }
  }, [isReady]);

  const togglePlayPause = useCallback(() => {
    const player = playerRef.current;
    if (!player || !isReady) return;
    try {
      if (isPlaying) {
        player.pauseVideo();
      } else {
        player.playVideo();
      }
    } catch {
      // Ignore
    }
  }, [isPlaying, isReady]);

  return {
    containerRef,
    isReady,
    isPlaying,
    isMuted,
    useFallbackIframe,
    unmuteAndPlay,
    togglePlayPause,
  };
}
