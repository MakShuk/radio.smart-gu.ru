"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Hls from "hls.js";

export type AudioSource = {
  url: string;
  mimeType?: string;
  title?: string;
  artworkUrl?: string;
};

type AudioContextValue = {
  audioElementRef: React.RefObject<HTMLAudioElement>;
  source: AudioSource | null;
  setSource: (source: AudioSource | null) => void;
  isPlaying: boolean;
  play: () => Promise<void>;
  pause: () => void;
  togglePlay: () => Promise<void>;
  currentTime: number;
  duration: number | null;
  seekTo: (timeSeconds: number) => void;
  volume: number; // 0..1
  setVolume: (volume: number) => void;
  muted: boolean;
  toggleMute: () => void;
};

const InternalAudioContext = createContext<AudioContextValue | undefined>(
  undefined
);

const VOLUME_STORAGE_KEY = "audio.volume";
const MUTED_STORAGE_KEY = "audio.muted";

export function AudioProvider({ children }: { children: React.ReactNode }) {
  const audioElementRef = useRef<HTMLAudioElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const [source, setSource] = useState<AudioSource | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState<number | null>(null);
  // Важно: начальные значения должны быть детерминированными на сервере и клиенте,
  // чтобы избежать ошибок гидратации. Значения из localStorage читаем после монтирования.
  const [volume, setVolumeState] = useState<number>(0.8);
  const [muted, setMuted] = useState<boolean>(false);

  // Грузим сохранённые настройки звука только на клиенте после монтирования
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const storedVolume = window.localStorage.getItem(VOLUME_STORAGE_KEY);
      if (storedVolume !== null) {
        const parsed = parseFloat(storedVolume);
        if (Number.isFinite(parsed)) {
          setVolumeState(Math.min(1, Math.max(0, parsed)));
        }
      }
      const storedMuted = window.localStorage.getItem(MUTED_STORAGE_KEY);
      if (storedMuted !== null) {
        setMuted(storedMuted === "true");
      }
    } catch {
      // Игнорируем ошибки доступа к localStorage (например, в приватном режиме)
    }
  }, []);

  useEffect(() => {
    const audio = audioElementRef.current;
    if (!audio) return;
    audio.volume = volume;
  }, [volume]);

  useEffect(() => {
    const audio = audioElementRef.current;
    if (!audio) return;
    audio.muted = muted;
  }, [muted]);

  useEffect(() => {
    const audio = audioElementRef.current;
    if (!audio) return;

    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onTimeUpdate = () => setCurrentTime(audio.currentTime || 0);
    const onLoadedMetadata = () =>
      setDuration(Number.isFinite(audio.duration) ? audio.duration : null);
    const onEnded = () => setIsPlaying(false);

    audio.addEventListener("play", onPlay);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("timeupdate", onTimeUpdate);
    audio.addEventListener("loadedmetadata", onLoadedMetadata);
    audio.addEventListener("ended", onEnded);

    return () => {
      audio.removeEventListener("play", onPlay);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("timeupdate", onTimeUpdate);
      audio.removeEventListener("loadedmetadata", onLoadedMetadata);
      audio.removeEventListener("ended", onEnded);
    };
  }, []);

  // Инициализация HLS (hls.js) для потоков .m3u8 в браузерах без нативной поддержки
  useEffect(() => {
    const audio = audioElementRef.current;
    const url = source?.url;
    if (!audio || !url) {
      // Очистка, если источник снят
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
      return;
    }

    const isHls = /\.m3u8($|\?)/i.test(url) || source?.mimeType === "application/vnd.apple.mpegurl";
    if (!isHls) {
      // Обычный прогрессивный источник
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
      if (audio.src !== url) {
        audio.src = url;
      }
      return;
    }

    const canPlayNatively = audio.canPlayType("application/vnd.apple.mpegurl");
    if (canPlayNatively) {
      // Safari/iOS — нативное воспроизведение HLS
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
      if (audio.src !== url) {
        audio.src = url;
      }
      return;
    }

    if (Hls.isSupported()) {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: false,
        backBufferLength: 60,
        fragLoadingTimeOut: 20000,
        manifestLoadingTimeOut: 20000,
        xhrSetup: (xhr) => {
          xhr.withCredentials = false;
        },
      });
      hls.on(Hls.Events.ERROR, (_evt, data) => {
        // Фоновые ошибки логируем в консоль для дебага; критические — пробуем восстановиться
        // eslint-disable-next-line no-console
        console.debug("hls.js error", data);
        if (data.fatal) {
          switch (data.type) {
            case Hls.ErrorTypes.NETWORK_ERROR:
              hls.startLoad();
              break;
            case Hls.ErrorTypes.MEDIA_ERROR:
              hls.recoverMediaError();
              break;
            default:
              hls.destroy();
              hlsRef.current = null;
          }
        }
      });
      hls.loadSource(url);
      hls.attachMedia(audio);
      hlsRef.current = hls;
      return () => {
        hls.destroy();
        hlsRef.current = null;
      };
    }

    // Последний вариант: браузер не поддерживает MSE и не умеет HLS нативно
    // В этом случае плеер не сможет воспроизвести .m3u8
  }, [source]);

  const play = useCallback(async () => {
    const audio = audioElementRef.current;
    if (!audio) return;
    try {
      await audio.play();
    } catch {
      // Блокируем ошибки автоплея
    }
  }, []);

  const pause = useCallback(() => {
    const audio = audioElementRef.current;
    if (!audio) return;
    audio.pause();
  }, []);

  const togglePlay = useCallback(async () => {
    if (isPlaying) {
      pause();
    } else {
      await play();
    }
  }, [isPlaying, pause, play]);

  const seekTo = useCallback((timeSeconds: number) => {
    const audio = audioElementRef.current;
    if (!audio) return;
    audio.currentTime = Math.max(0, timeSeconds);
    setCurrentTime(audio.currentTime);
  }, []);

  const setVolumeSafe = useCallback((v: number) => {
    const normalized = Math.min(1, Math.max(0, v));
    setVolumeState(normalized);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(VOLUME_STORAGE_KEY, String(normalized));
    }
  }, []);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      if (typeof window !== "undefined") {
        window.localStorage.setItem(MUTED_STORAGE_KEY, String(next));
      }
      return next;
    });
  }, []);

  const contextValue = useMemo<AudioContextValue>(() => {
    return {
      audioElementRef,
      source,
      setSource,
      isPlaying,
      play,
      pause,
      togglePlay,
      currentTime,
      duration,
      seekTo,
      volume,
      setVolume: setVolumeSafe,
      muted,
      toggleMute,
    };
  }, [
    source,
    isPlaying,
    play,
    pause,
    togglePlay,
    currentTime,
    duration,
    seekTo,
    volume,
    setVolumeSafe,
    muted,
    toggleMute,
  ]);

  // Для HLS через hls.js не выставляем src в разметке, чтобы не конфликтовать с attachMedia
  const isHlsSource = useMemo(
    () => (source?.url ? /\.m3u8($|\?)/i.test(source.url) || source?.mimeType === "application/vnd.apple.mpegurl" : false),
    [source]
  );
  const renderedSrc = isHlsSource ? undefined : source?.url ?? undefined;

  return (
    <InternalAudioContext.Provider value={contextValue}>
      {children}
      <audio ref={audioElementRef} src={renderedSrc} preload="auto" crossOrigin="anonymous" />
    </InternalAudioContext.Provider>
  );
}

export function useAudioContext(): AudioContextValue {
  const ctx = useContext(InternalAudioContext);
  if (!ctx) {
    throw new Error("useAudioContext must be used within an AudioProvider");
  }
  return ctx;
}


