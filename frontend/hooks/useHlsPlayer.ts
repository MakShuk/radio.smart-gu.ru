"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Hls from "hls.js";

export type HlsPlayerState = {
  isLoading: boolean;
  isReady: boolean;
  hasError: boolean;
  errorMessage?: string;
  bufferedSeconds: number;
  bufferHealth: number; // 0-1, где 1 = здоровый буфер
  currentLevel: number; // текущий уровень качества
  availableLevels: Array<{ index: number; bitrate: number; height?: number; width?: number }>;
};

export type HlsPlayerConfig = {
  lowLatencyMode?: boolean;
  backBufferLength?: number;
  maxLiveSyncOnStall?: boolean;
  liveSyncDuration?: number;
  fragmentLoadingTimeOut?: number;
  manifestLoadingTimeOut?: number;
  enableWorker?: boolean;
};

export type HlsPlayerCallbacks = {
  onMetadata?: (metadata: any) => void;
  onLevelSwitched?: (level: number) => void;
  onError?: (error: { type: string; details: string; fatal: boolean }) => void;
  onFragmentLoaded?: (data: any) => void;
};

const DEFAULT_CONFIG: HlsPlayerConfig = {
  lowLatencyMode: true,
  backBufferLength: 30,
  maxLiveSyncOnStall: true,
  liveSyncDuration: 2,
  fragmentLoadingTimeOut: 20000,
  manifestLoadingTimeOut: 10000,
  enableWorker: true,
};

export function useHlsPlayer(
  audioElement: HTMLAudioElement | null,
  config: HlsPlayerConfig = {},
  callbacks: HlsPlayerCallbacks = {}
) {
  const hlsRef = useRef<Hls | null>(null);
  const [state, setState] = useState<HlsPlayerState>({
    isLoading: false,
    isReady: false,
    hasError: false,
    bufferedSeconds: 0,
    bufferHealth: 0,
    currentLevel: -1,
    availableLevels: [],
  });

  // Объединяем конфиг по умолчанию с пользовательским
  const mergedConfig = { ...DEFAULT_CONFIG, ...config };

  // Инициализация HLS
  const initializeHls = useCallback(
    (url: string) => {
      if (!audioElement) {
        console.warn("Audio element not available for HLS initialization");
        return;
      }

      // Проверяем нативную поддержку HLS (Safari/iOS)
      const canPlayNatively = audioElement.canPlayType("application/vnd.apple.mpegurl");
      if (canPlayNatively) {
        console.log("Using native HLS playback");
        audioElement.src = url;
        setState((prev) => ({
          ...prev,
          isReady: true,
          isLoading: false,
          hasError: false,
        }));
        return;
      }

      // Проверяем поддержку MSE для hls.js
      if (!Hls.isSupported()) {
        const error = "HLS is not supported in this browser";
        console.error(error);
        setState((prev) => ({
          ...prev,
          hasError: true,
          errorMessage: error,
          isLoading: false,
        }));
        return;
      }

      setState((prev) => ({ ...prev, isLoading: true, hasError: false }));

      // Создаем новый экземпляр Hls
      const hls = new Hls({
        enableWorker: mergedConfig.enableWorker,
        lowLatencyMode: mergedConfig.lowLatencyMode,
        backBufferLength: mergedConfig.backBufferLength,
        maxLiveSyncPlayback: mergedConfig.maxLiveSyncOnStall,
        liveSyncDuration: mergedConfig.liveSyncDuration,
        fragLoadingTimeOut: mergedConfig.fragmentLoadingTimeOut,
        manifestLoadingTimeOut: mergedConfig.manifestLoadingTimeOut,
        // Дополнительные настройки для LL-HLS
        liveMaxLatencyDuration: 5,
        liveDurationInfinity: true,
        // Стратегии восстановления
        maxLoadingDelay: 4,
        maxBufferLength: 30,
        maxMaxBufferLength: 60,
        // CORS настройки
        xhrSetup: (xhr) => {
          xhr.withCredentials = false;
        },
      });

      // Обработчики событий HLS
      hls.on(Hls.Events.MANIFEST_PARSED, (_, data) => {
        console.log("HLS manifest parsed", data);
        const levels = data.levels.map((level, index) => ({
          index,
          bitrate: level.bitrate,
          height: level.height,
          width: level.width,
        }));

        setState((prev) => ({
          ...prev,
          isLoading: false,
          isReady: true,
          availableLevels: levels,
        }));
      });

      hls.on(Hls.Events.LEVEL_SWITCHED, (_, data) => {
        console.log(`Level switched to: ${data.level}`);
        setState((prev) => ({ ...prev, currentLevel: data.level }));
        callbacks.onLevelSwitched?.(data.level);
      });

      hls.on(Hls.Events.FRAG_LOADING, () => {
        setState((prev) => ({ ...prev, isLoading: true }));
      });

      hls.on(Hls.Events.FRAG_LOADED, (_, data) => {
        setState((prev) => ({ ...prev, isLoading: false }));
        callbacks.onFragmentLoaded?.(data);
        
        // Рассчитываем здоровье буфера
        if (audioElement && audioElement.buffered.length > 0) {
          const currentTime = audioElement.currentTime;
          const bufferedEnd = audioElement.buffered.end(audioElement.buffered.length - 1);
          const bufferedSeconds = Math.max(0, bufferedEnd - currentTime);
          const targetBuffer = mergedConfig.liveSyncDuration || 2;
          const bufferHealth = Math.min(1, bufferedSeconds / (targetBuffer * 2));

          setState((prev) => ({
            ...prev,
            bufferedSeconds,
            bufferHealth,
          }));
        }
      });

      // Обработка метаданных ID3
      hls.on(Hls.Events.FRAG_PARSING_METADATA, (_, data) => {
        console.log("ID3 metadata received:", data);
        callbacks.onMetadata?.(data);
      });

      // Обработка ошибок
      hls.on(Hls.Events.ERROR, (_, data) => {
        console.error("HLS error:", data);
        
        const errorInfo = {
          type: data.type,
          details: data.details,
          fatal: data.fatal,
        };

        callbacks.onError?.(errorInfo);

        if (data.fatal) {
          setState((prev) => ({
            ...prev,
            hasError: true,
            errorMessage: `${data.type}: ${data.details}`,
            isLoading: false,
          }));

          // Стратегии восстановления
          switch (data.type) {
            case Hls.ErrorTypes.NETWORK_ERROR:
              console.log("Attempting to recover from network error");
              setTimeout(() => {
                if (hlsRef.current === hls) {
                  hls.startLoad();
                }
              }, 1000);
              break;

            case Hls.ErrorTypes.MEDIA_ERROR:
              console.log("Attempting to recover from media error");
              setTimeout(() => {
                if (hlsRef.current === hls) {
                  hls.recoverMediaError();
                }
              }, 1000);
              break;

            default:
              console.log("Fatal error, destroying HLS instance");
              hls.destroy();
              hlsRef.current = null;
              break;
          }
        } else {
          // Для некритичных ошибок просто логируем
          console.warn("Non-fatal HLS error:", data);
        }
      });

      // Загружаем источник и подключаем к медиа элементу
      hls.loadSource(url);
      hls.attachMedia(audioElement);
      hlsRef.current = hls;
    },
    [audioElement, mergedConfig, callbacks]
  );

  // Очистка HLS
  const destroyHls = useCallback(() => {
    if (hlsRef.current) {
      console.log("Destroying HLS instance");
      hlsRef.current.destroy();
      hlsRef.current = null;
    }
    setState({
      isLoading: false,
      isReady: false,
      hasError: false,
      bufferedSeconds: 0,
      bufferHealth: 0,
      currentLevel: -1,
      availableLevels: [],
    });
  }, []);

  // Переключение уровня качества
  const switchLevel = useCallback((levelIndex: number) => {
    if (hlsRef.current) {
      hlsRef.current.currentLevel = levelIndex;
      console.log(`Manually switched to level: ${levelIndex}`);
    }
  }, []);

  // Автоматический выбор уровня
  const enableAutoLevel = useCallback(() => {
    if (hlsRef.current) {
      hlsRef.current.currentLevel = -1; // -1 = автоматический выбор
      console.log("Enabled automatic level selection");
    }
  }, []);

  // Получение статистик
  const getStats = useCallback(() => {
    if (!hlsRef.current) return null;

    return {
      loadLevel: hlsRef.current.loadLevel,
      currentLevel: hlsRef.current.currentLevel,
      nextLevel: hlsRef.current.nextLevel,
      autoLevelEnabled: hlsRef.current.autoLevelEnabled,
      bandwidthEstimate: hlsRef.current.bandwidthEstimate,
    };
  }, []);

  // Перезапуск с новой позиции (для LL-HLS)
  const seekToLive = useCallback(() => {
    if (hlsRef.current && audioElement) {
      const seekableEnd = audioElement.seekable.length > 0 
        ? audioElement.seekable.end(audioElement.seekable.length - 1)
        : audioElement.duration;
      
      if (seekableEnd && isFinite(seekableEnd)) {
        audioElement.currentTime = seekableEnd - (mergedConfig.liveSyncDuration || 2);
        console.log(`Seeking to live edge: ${audioElement.currentTime}`);
      }
    }
  }, [audioElement, mergedConfig.liveSyncDuration]);

  // Очистка при размонтировании
  useEffect(() => {
    return () => {
      destroyHls();
    };
  }, [destroyHls]);

  return {
    state,
    initializeHls,
    destroyHls,
    switchLevel,
    enableAutoLevel,
    seekToLive,
    getStats,
    isHlsSupported: Hls.isSupported(),
    hlsInstance: hlsRef.current,
  };
}

// Утилитарная функция для проверки HLS URL
export function isHlsUrl(url: string): boolean {
  return /\.m3u8($|\?)/i.test(url);
}

// Утилитарная функция для форматирования битрейта
export function formatBitrate(bitrate: number): string {
  if (bitrate >= 1000000) {
    return `${(bitrate / 1000000).toFixed(1)} Mbps`;
  }
  return `${Math.round(bitrate / 1000)} kbps`;
}