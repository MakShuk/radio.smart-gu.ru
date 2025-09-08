

**Автор:** Manus AI  
**Дата:** 7 сентября 2025  
**Версия:** 1.0

## Аннотация

Данное техническое руководство представляет всестороннее исследование технических аспектов создания современного онлайн радио с использованием NextJS для frontend разработки и NestJS для backend архитектуры. Документ охватывает ключевые области разработки: архитектуру клиентской части, работу с аудио в браузере, backend стриминг, протоколы передачи данных, масштабирование и производительность. 

Исследование основано на анализе современных технологий, лучших практик индустрии и реальных примеров реализации от ведущих компаний в области аудиостриминга. Руководство предназначено для разработчиков, архитекторов программного обеспечения и технических специалистов, работающих над созданием высококачественных онлайн радио сервисов.

## Содержание

1. [Введение](#введение)
2. [Архитектура frontend на NextJS](#архитектура-frontend-на-nextjs)
3. [Backend решения на NestJS](#backend-решения-на-nestjs)
4. [Протоколы стриминга и аудиотехнологии](#протоколы-стриминга-и-аудиотехнологии)
5. [Масштабирование и производительность](#масштабирование-и-производительность)
6. [Практические рекомендации](#практические-рекомендации)
7. [Заключение](#заключение)
8. [Список литературы](#список-литературы)

## Введение

Онлайн радио представляет собой сложную техническую систему, требующую глубокого понимания современных веб-технологий, аудиопротоколов и принципов масштабирования. В эпоху цифровой трансформации медиа-индустрии, создание качественного онлайн радио сервиса становится все более актуальной задачей для разработчиков и предпринимателей.

Современное онлайн радио должно обеспечивать высокое качество звука, минимальную задержку, стабильную работу при различных условиях сети и поддержку большого количества одновременных слушателей. Это требует использования передовых технологий как на стороне клиента, так и на стороне сервера.

NextJS, как мощный React-фреймворк с поддержкой Server-Side Rendering (SSR) и Static Site Generation (SSG), предоставляет отличную основу для создания производительного и SEO-оптимизированного frontend. NestJS, в свою очередь, обеспечивает масштабируемую и модульную архитектуру backend с поддержкой TypeScript и современных паттернов разработки.

Данное руководство основано на анализе лучших практик индустрии, включая опыт таких компаний как Spotify, Apple Music, и других ведущих поставщиков аудиостриминга. Мы рассмотрим как теоретические аспекты, так и практические примеры реализации ключевых компонентов онлайн радио системы.



## Архитектура frontend на NextJS

### Организация компонентов плеера и управления стримом

Правильная архитектура frontend является фундаментом успешного онлайн радио сервиса. NextJS предоставляет мощные инструменты для создания производительных и масштабируемых клиентских приложений с поддержкой Server-Side Rendering (SSR) и Static Site Generation (SSG).

Для эффективной организации компонентов аудиоплеера в NextJS рекомендуется модульная архитектура, основанная на принципах разделения ответственности и повторного использования кода. Основная структура должна включать следующие ключевые компоненты:

**Основной компонент AudioPlayer** служит центральным узлом управления всей функциональностью плеера. Этот компонент отвечает за координацию между различными подкомпонентами и управление общим состоянием воспроизведения. Он инкапсулирует логику работы с Web Audio API, управление метаданными и взаимодействие с backend сервисами.

**Компоненты управления** представляют собой отдельные модули для различных элементов интерфейса: кнопки воспроизведения и паузы, регуляторы громкости, элементы навигации по трекам. Такое разделение обеспечивает легкость тестирования, повторное использование и простоту поддержки кода.

**Компонент визуализации** отвечает за отображение прогресса воспроизведения, временных меток и аудиовизуализации в реальном времени. Этот компонент активно использует Web Audio API для создания динамических визуальных эффектов, синхронизированных с аудиопотоком.

**Компонент метаданных** управляет отображением информации о текущем треке, включая название, исполнителя, обложку альбома и дополнительную информацию. Он также отвечает за обновление метаданных в реальном времени при смене треков.

Пример реализации основного компонента AudioPlayer демонстрирует использование React hooks для управления состоянием и жизненным циклом компонента:

```typescript
"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { useAudioContext } from "@/contexts/AudioContext";
import { PlayControls } from "./PlayControls";
import { VolumeControl } from "./VolumeControl";
import { ProgressBar } from "./ProgressBar";
import { TrackInfo } from "./TrackInfo";
import { Visualizer } from "./Visualizer";

interface AudioPlayerProps {
  stationId: string;
  autoPlay?: boolean;
  showVisualizer?: boolean;
}

const AudioPlayer: React.FC<AudioPlayerProps> = ({ 
  stationId, 
  autoPlay = false, 
  showVisualizer = true 
}) => {
  const { currentTrack, isPlaying, volume, setVolume } = useAudioContext();
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isBuffering, setIsBuffering] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);

  const initializeAudioContext = useCallback(async () => {
    if (!audioContextRef.current && audioRef.current) {
      audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
      analyserRef.current = audioContextRef.current.createAnalyser();
      
      const source = audioContextRef.current.createMediaElementSource(audioRef.current);
      source.connect(analyserRef.current);
      analyserRef.current.connect(audioContextRef.current.destination);
      
      analyserRef.current.fftSize = 256;
    }
  }, []);

  const handleTimeUpdate = useCallback(() => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime);
      setDuration(audioRef.current.duration || 0);
    }
  }, []);

  const handleWaiting = useCallback(() => {
    setIsBuffering(true);
  }, []);

  const handleCanPlay = useCallback(() => {
    setIsBuffering(false);
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('waiting', handleWaiting);
    audio.addEventListener('canplay', handleCanPlay);
    audio.addEventListener('loadstart', initializeAudioContext);

    return () => {
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('waiting', handleWaiting);
      audio.removeEventListener('canplay', handleCanPlay);
      audio.removeEventListener('loadstart', initializeAudioContext);
    };
  }, [handleTimeUpdate, handleWaiting, handleCanPlay, initializeAudioContext]);

  return (
    <div className="audio-player">
      <audio
        ref={audioRef}
        src={`/api/stream/${stationId}`}
        preload="metadata"
        crossOrigin="anonymous"
      />
      
      <div className="player-main">
        <TrackInfo track={currentTrack} />
        <PlayControls 
          audioRef={audioRef}
          isPlaying={isPlaying}
          isBuffering={isBuffering}
        />
        <VolumeControl 
          volume={volume}
          onVolumeChange={setVolume}
          audioRef={audioRef}
        />
      </div>
      
      <ProgressBar 
        currentTime={currentTime}
        duration={duration}
        onSeek={(time) => {
          if (audioRef.current) {
            audioRef.current.currentTime = time;
          }
        }}
      />
      
      {showVisualizer && analyserRef.current && (
        <Visualizer analyser={analyserRef.current} />
      )}
    </div>
  );
};

export default AudioPlayer;
```

### Паттерны управления состоянием

Выбор правильного паттерна управления состоянием критически важен для производительности и масштабируемости онлайн радио приложения. Каждый из доступных подходов имеет свои преимущества и области применения.

**Context API** представляет собой встроенное в React решение для управления глобальным состоянием. Для онлайн радио приложений Context API особенно подходит для управления состоянием аудиоплеера, поскольку это состояние должно быть доступно из различных компонентов приложения.

Преимущества Context API включают отсутствие дополнительных зависимостей, простоту настройки и естественную интеграцию с React экосистемой. Однако Context API может вызывать избыточные ререндеры при частых обновлениях состояния, что критично для аудиоплеера, где состояние обновляется каждую секунду.

```typescript
// contexts/AudioContext.tsx
import React, { createContext, useContext, useReducer, useCallback } from 'react';

interface AudioState {
  currentTrack: Track | null;
  isPlaying: boolean;
  volume: number;
  currentTime: number;
  duration: number;
  playlist: Track[];
  currentIndex: number;
  isLoading: boolean;
  error: string | null;
}

type AudioAction = 
  | { type: 'SET_TRACK'; payload: Track }
  | { type: 'PLAY' }
  | { type: 'PAUSE' }
  | { type: 'SET_VOLUME'; payload: number }
  | { type: 'UPDATE_TIME'; payload: { currentTime: number; duration: number } }
  | { type: 'SET_PLAYLIST'; payload: Track[] }
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_ERROR'; payload: string | null };

const initialState: AudioState = {
  currentTrack: null,
  isPlaying: false,
  volume: 1,
  currentTime: 0,
  duration: 0,
  playlist: [],
  currentIndex: 0,
  isLoading: false,
  error: null,
};

const audioReducer = (state: AudioState, action: AudioAction): AudioState => {
  switch (action.type) {
    case 'SET_TRACK':
      return { ...state, currentTrack: action.payload, error: null };
    case 'PLAY':
      return { ...state, isPlaying: true };
    case 'PAUSE':
      return { ...state, isPlaying: false };
    case 'SET_VOLUME':
      return { ...state, volume: action.payload };
    case 'UPDATE_TIME':
      return { 
        ...state, 
        currentTime: action.payload.currentTime,
        duration: action.payload.duration 
      };
    case 'SET_PLAYLIST':
      return { ...state, playlist: action.payload };
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload };
    case 'SET_ERROR':
      return { ...state, error: action.payload, isLoading: false };
    default:
      return state;
  }
};

const AudioContext = createContext<{
  state: AudioState;
  dispatch: React.Dispatch<AudioAction>;
  actions: {
    playTrack: (track: Track) => void;
    togglePlayPause: () => void;
    setVolume: (volume: number) => void;
    updateTime: (currentTime: number, duration: number) => void;
    setPlaylist: (playlist: Track[]) => void;
    nextTrack: () => void;
    previousTrack: () => void;
  };
} | null>(null);

export const AudioProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(audioReducer, initialState);

  const actions = {
    playTrack: useCallback((track: Track) => {
      dispatch({ type: 'SET_TRACK', payload: track });
      dispatch({ type: 'PLAY' });
    }, []),

    togglePlayPause: useCallback(() => {
      dispatch({ type: state.isPlaying ? 'PAUSE' : 'PLAY' });
    }, [state.isPlaying]),

    setVolume: useCallback((volume: number) => {
      dispatch({ type: 'SET_VOLUME', payload: volume });
    }, []),

    updateTime: useCallback((currentTime: number, duration: number) => {
      dispatch({ type: 'UPDATE_TIME', payload: { currentTime, duration } });
    }, []),

    setPlaylist: useCallback((playlist: Track[]) => {
      dispatch({ type: 'SET_PLAYLIST', payload: playlist });
    }, []),

    nextTrack: useCallback(() => {
      const nextIndex = (state.currentIndex + 1) % state.playlist.length;
      if (state.playlist[nextIndex]) {
        dispatch({ type: 'SET_TRACK', payload: state.playlist[nextIndex] });
      }
    }, [state.currentIndex, state.playlist]),

    previousTrack: useCallback(() => {
      const prevIndex = state.currentIndex === 0 ? state.playlist.length - 1 : state.currentIndex - 1;
      if (state.playlist[prevIndex]) {
        dispatch({ type: 'SET_TRACK', payload: state.playlist[prevIndex] });
      }
    }, [state.currentIndex, state.playlist]),
  };

  return (
    <AudioContext.Provider value={{ state, dispatch, actions }}>
      {children}
    </AudioContext.Provider>
  );
};

export const useAudioContext = () => {
  const context = useContext(AudioContext);
  if (!context) {
    throw new Error('useAudioContext must be used within AudioProvider');
  }
  return context;
};
```



### Реализация SSR/SSG для динамического контента

Server-Side Rendering (SSR) и Static Site Generation (SSG) являются ключевыми возможностями NextJS, которые особенно важны для онлайн радио сервисов. Правильное использование этих технологий обеспечивает быструю загрузку страниц, лучшую SEO оптимизацию и улучшенный пользовательский опыт.

**Server-Side Rendering (SSR)** генерирует HTML на сервере при каждом запросе, что идеально подходит для страниц с динамическим контентом, таким как текущий трек, актуальные плейлисты или персонализированные рекомендации.

```typescript
// pages/radio/[stationId].tsx
import { GetServerSideProps } from 'next';
import { AudioPlayer } from '@/components/AudioPlayer';
import { StationInfo } from '@/components/StationInfo';
import { CurrentPlaylist } from '@/components/CurrentPlaylist';

interface RadioPageProps {
  station: Station;
  currentTrack: Track | null;
  playlist: Track[];
  listeners: number;
}

const RadioPage: React.FC<RadioPageProps> = ({ 
  station, 
  currentTrack, 
  playlist, 
  listeners 
}) => {
  return (
    <div className="radio-page">
      <Head>
        <title>{station.name} - Live Radio</title>
        <meta name="description" content={`Listen to ${station.name} live. Currently playing: ${currentTrack?.title || 'Loading...'}`} />
        <meta property="og:title" content={`${station.name} - Live Radio`} />
        <meta property="og:description" content={`Currently playing: ${currentTrack?.title || 'Loading...'}`} />
        {currentTrack?.artwork && (
          <meta property="og:image" content={currentTrack.artwork} />
        )}
      </Head>
      
      <StationInfo 
        station={station} 
        listeners={listeners}
        currentTrack={currentTrack}
      />
      
      <AudioPlayer 
        stationId={station.id}
        initialTrack={currentTrack}
        autoPlay={false}
      />
      
      <CurrentPlaylist 
        playlist={playlist}
        currentTrack={currentTrack}
      />
    </div>
  );
};

export const getServerSideProps: GetServerSideProps<RadioPageProps> = async (context) => {
  const { stationId } = context.params!;
  
  try {
    // Параллельное получение данных для лучшей производительности
    const [stationResponse, currentTrackResponse, playlistResponse, listenersResponse] = await Promise.all([
      fetch(`${process.env.API_BASE_URL}/stations/${stationId}`),
      fetch(`${process.env.API_BASE_URL}/stations/${stationId}/current-track`),
      fetch(`${process.env.API_BASE_URL}/stations/${stationId}/playlist`),
      fetch(`${process.env.API_BASE_URL}/stations/${stationId}/listeners`),
    ]);

    const [station, currentTrack, playlist, listenersData] = await Promise.all([
      stationResponse.json(),
      currentTrackResponse.json(),
      playlistResponse.json(),
      listenersResponse.json(),
    ]);

    return {
      props: {
        station,
        currentTrack: currentTrack || null,
        playlist: playlist || [],
        listeners: listenersData.count || 0,
      },
    };
  } catch (error) {
    console.error('Error fetching radio data:', error);
    
    return {
      notFound: true,
    };
  }
};

export default RadioPage;
```

**Static Site Generation (SSG)** генерирует HTML во время сборки приложения, что обеспечивает максимальную производительность для статического контента. Для онлайн радио это подходит для страниц со списками станций, информацией о программах и архивами.

```typescript
// pages/stations/index.tsx
import { GetStaticProps } from 'next';
import { StationCard } from '@/components/StationCard';
import { GenreFilter } from '@/components/GenreFilter';

interface StationsPageProps {
  stations: Station[];
  genres: Genre[];
  featuredStations: Station[];
}

const StationsPage: React.FC<StationsPageProps> = ({ 
  stations, 
  genres, 
  featuredStations 
}) => {
  return (
    <div className="stations-page">
      <Head>
        <title>Radio Stations - Discover Your Favorite Music</title>
        <meta name="description" content="Discover and listen to radio stations from around the world. Find your favorite genres and artists." />
      </Head>
      
      <section className="featured-stations">
        <h2>Featured Stations</h2>
        <div className="stations-grid">
          {featuredStations.map(station => (
            <StationCard key={station.id} station={station} featured />
          ))}
        </div>
      </section>
      
      <section className="all-stations">
        <div className="filters">
          <GenreFilter genres={genres} />
        </div>
        
        <div className="stations-grid">
          {stations.map(station => (
            <StationCard key={station.id} station={station} />
          ))}
        </div>
      </section>
    </div>
  );
};

export const getStaticProps: GetStaticProps<StationsPageProps> = async () => {
  try {
    const [stationsResponse, genresResponse] = await Promise.all([
      fetch(`${process.env.API_BASE_URL}/stations`),
      fetch(`${process.env.API_BASE_URL}/genres`),
    ]);

    const [stations, genres] = await Promise.all([
      stationsResponse.json(),
      genresResponse.json(),
    ]);

    const featuredStations = stations.filter((station: Station) => station.featured);

    return {
      props: {
        stations,
        genres,
        featuredStations,
      },
      revalidate: 3600, // Обновление каждый час
    };
  } catch (error) {
    console.error('Error fetching stations data:', error);
    
    return {
      props: {
        stations: [],
        genres: [],
        featuredStations: [],
      },
      revalidate: 60, // Повторная попытка через минуту при ошибке
    };
  }
};

export default StationsPage;
```

**Гибридный подход** комбинирует SSR, SSG и клиентский рендеринг для оптимальной производительности. Рекомендуется использовать:

- SSG для статических страниц (главная, о нас, контакты, списки станций)
- SSR для динамических страниц (текущие треки, персональные рекомендации)
- Client-side рендеринг для интерактивных элементов (аудиоплеер, чат, комментарии)
- Incremental Static Regeneration (ISR) для контента, который обновляется периодически

### Работа с Web Audio API

Web Audio API предоставляет мощные инструменты для создания сложных аудиообработок и визуализаций в браузере. Для онлайн радио это открывает возможности создания профессиональных аудиовизуализаций и эффектов в реальном времени.

**Создание аудиовизуализации в реальном времени:**

```typescript
// components/AudioVisualizer.tsx
import React, { useRef, useEffect, useCallback } from 'react';

interface AudioVisualizerProps {
  analyser: AnalyserNode;
  width?: number;
  height?: number;
  barColor?: string;
  backgroundColor?: string;
  barCount?: number;
}

export const AudioVisualizer: React.FC<AudioVisualizerProps> = ({
  analyser,
  width = 800,
  height = 200,
  barColor = '#00ff41',
  backgroundColor = 'rgba(0, 0, 0, 0.1)',
  barCount = 64,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationIdRef = useRef<number>();

  const draw = useCallback(() => {
    if (!canvasRef.current || !analyser) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d')!;
    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    analyser.getByteFrequencyData(dataArray);

    // Очистка canvas
    ctx.fillStyle = backgroundColor;
    ctx.fillRect(0, 0, width, height);

    // Настройка визуализации
    const barWidth = width / barCount;
    let barHeight;
    let x = 0;

    // Создание градиента для баров
    const gradient = ctx.createLinearGradient(0, height, 0, 0);
    gradient.addColorStop(0, barColor);
    gradient.addColorStop(1, `${barColor}80`); // Полупрозрачный верх

    ctx.fillStyle = gradient;

    for (let i = 0; i < barCount; i++) {
      // Усреднение данных для более плавной визуализации
      const dataIndex = Math.floor((i * bufferLength) / barCount);
      barHeight = (dataArray[dataIndex] / 255) * height;

      // Добавление эффекта свечения
      ctx.shadowColor = barColor;
      ctx.shadowBlur = 10;
      
      ctx.fillRect(x, height - barHeight, barWidth - 2, barHeight);
      
      x += barWidth;
    }

    // Сброс эффекта свечения
    ctx.shadowBlur = 0;

    animationIdRef.current = requestAnimationFrame(draw);
  }, [analyser, width, height, barColor, backgroundColor, barCount]);

  useEffect(() => {
    draw();
    
    return () => {
      if (animationIdRef.current) {
        cancelAnimationFrame(animationIdRef.current);
      }
    };
  }, [draw]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      className="audio-visualizer"
      style={{ 
        border: '1px solid #333',
        borderRadius: '8px',
        background: 'linear-gradient(45deg, #000, #111)',
      }}
    />
  );
};

// Хук для создания и управления Web Audio API
export const useWebAudio = (audioElement: HTMLAudioElement | null) => {
  const [audioContext, setAudioContext] = useState<AudioContext | null>(null);
  const [analyser, setAnalyser] = useState<AnalyserNode | null>(null);
  const [source, setSource] = useState<MediaElementAudioSourceNode | null>(null);

  useEffect(() => {
    if (!audioElement) return;

    const initAudioContext = async () => {
      try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const analyserNode = ctx.createAnalyser();
        const sourceNode = ctx.createMediaElementSource(audioElement);

        // Настройка анализатора
        analyserNode.fftSize = 256;
        analyserNode.smoothingTimeConstant = 0.8;

        // Подключение узлов
        sourceNode.connect(analyserNode);
        analyserNode.connect(ctx.destination);

        setAudioContext(ctx);
        setAnalyser(analyserNode);
        setSource(sourceNode);
      } catch (error) {
        console.error('Error initializing Web Audio API:', error);
      }
    };

    // Инициализация после первого взаимодействия пользователя
    const handleUserInteraction = () => {
      initAudioContext();
      document.removeEventListener('click', handleUserInteraction);
      document.removeEventListener('touchstart', handleUserInteraction);
    };

    document.addEventListener('click', handleUserInteraction);
    document.addEventListener('touchstart', handleUserInteraction);

    return () => {
      document.removeEventListener('click', handleUserInteraction);
      document.removeEventListener('touchstart', handleUserInteraction);
      
      if (audioContext && audioContext.state !== 'closed') {
        audioContext.close();
      }
    };
  }, [audioElement]);

  return { audioContext, analyser, source };
};
```

**Оптимизация буферизации аудиопотока:**

Эффективная буферизация критически важна для бесперебойного воспроизведения онлайн радио. Современные браузеры предоставляют несколько механизмов для оптимизации буферизации:

```typescript
// hooks/useAudioBuffer.ts
import { useState, useEffect, useCallback } from 'react';

interface BufferState {
  buffered: TimeRanges | null;
  bufferHealth: number; // 0-1, где 1 - полный буфер
  isBuffering: boolean;
  bufferSize: number; // в секундах
}

export const useAudioBuffer = (audioElement: HTMLAudioElement | null) => {
  const [bufferState, setBufferState] = useState<BufferState>({
    buffered: null,
    bufferHealth: 0,
    isBuffering: false,
    bufferSize: 0,
  });

  const updateBufferState = useCallback(() => {
    if (!audioElement) return;

    const buffered = audioElement.buffered;
    const currentTime = audioElement.currentTime;
    const duration = audioElement.duration;

    if (buffered.length > 0) {
      // Найти текущий буферизованный диапазон
      let currentBufferEnd = 0;
      for (let i = 0; i < buffered.length; i++) {
        if (buffered.start(i) <= currentTime && buffered.end(i) > currentTime) {
          currentBufferEnd = buffered.end(i);
          break;
        }
      }

      const bufferSize = currentBufferEnd - currentTime;
      const bufferHealth = duration > 0 ? Math.min(bufferSize / 30, 1) : 0; // 30 секунд = идеальный буфер

      setBufferState({
        buffered,
        bufferHealth,
        isBuffering: audioElement.readyState < 3, // HAVE_FUTURE_DATA
        bufferSize,
      });
    }
  }, [audioElement]);

  useEffect(() => {
    if (!audioElement) return;

    const events = ['progress', 'waiting', 'canplay', 'canplaythrough'];
    
    events.forEach(event => {
      audioElement.addEventListener(event, updateBufferState);
    });

    // Периодическое обновление состояния буфера
    const interval = setInterval(updateBufferState, 1000);

    return () => {
      events.forEach(event => {
        audioElement.removeEventListener(event, updateBufferState);
      });
      clearInterval(interval);
    };
  }, [audioElement, updateBufferState]);

  return bufferState;
};

// Компонент индикатора буфера
export const BufferIndicator: React.FC<{ bufferState: BufferState }> = ({ bufferState }) => {
  const getBufferColor = (health: number) => {
    if (health > 0.7) return '#00ff41';
    if (health > 0.3) return '#ffaa00';
    return '#ff4444';
  };

  return (
    <div className="buffer-indicator">
      <div className="buffer-bar">
        <div 
          className="buffer-fill"
          style={{
            width: `${bufferState.bufferHealth * 100}%`,
            backgroundColor: getBufferColor(bufferState.bufferHealth),
            transition: 'all 0.3s ease',
          }}
        />
      </div>
      <span className="buffer-text">
        {bufferState.isBuffering ? 'Buffering...' : `${Math.round(bufferState.bufferSize)}s`}
      </span>
    </div>
  );
};
```

**Обработка прерываний и автоматическое переподключение:**

Стабильность соединения является ключевым фактором качества онлайн радио. Реализация надежной системы переподключения обеспечивает непрерывное воспроизведение даже при нестабильном интернет-соединении:

```typescript
// hooks/useAutoReconnect.ts
import { useState, useEffect, useCallback, useRef } from 'react';

interface ReconnectConfig {
  maxAttempts: number;
  initialDelay: number;
  maxDelay: number;
  backoffFactor: number;
}

const defaultConfig: ReconnectConfig = {
  maxAttempts: 10,
  initialDelay: 1000,
  maxDelay: 30000,
  backoffFactor: 2,
};

export const useAutoReconnect = (
  audioElement: HTMLAudioElement | null,
  streamUrl: string,
  config: Partial<ReconnectConfig> = {}
) => {
  const [isReconnecting, setIsReconnecting] = useState(false);
  const [reconnectAttempts, setReconnectAttempts] = useState(0);
  const [connectionState, setConnectionState] = useState<'connected' | 'disconnected' | 'reconnecting'>('disconnected');
  
  const reconnectTimeoutRef = useRef<NodeJS.Timeout>();
  const configRef = useRef({ ...defaultConfig, ...config });

  const reconnect = useCallback(async () => {
    if (!audioElement || reconnectAttempts >= configRef.current.maxAttempts) {
      setConnectionState('disconnected');
      setIsReconnecting(false);
      return;
    }

    setIsReconnecting(true);
    setConnectionState('reconnecting');

    const delay = Math.min(
      configRef.current.initialDelay * Math.pow(configRef.current.backoffFactor, reconnectAttempts),
      configRef.current.maxDelay
    );

    reconnectTimeoutRef.current = setTimeout(async () => {
      try {
        // Сброс источника аудио
        audioElement.src = '';
        audioElement.load();
        
        // Установка нового источника
        audioElement.src = streamUrl;
        audioElement.load();
        
        // Попытка воспроизведения
        await audioElement.play();
        
        setConnectionState('connected');
        setIsReconnecting(false);
        setReconnectAttempts(0);
      } catch (error) {
        console.error(`Reconnection attempt ${reconnectAttempts + 1} failed:`, error);
        setReconnectAttempts(prev => prev + 1);
        reconnect(); // Рекурсивная попытка
      }
    }, delay);
  }, [audioElement, streamUrl, reconnectAttempts]);

  const handleError = useCallback((error: Event) => {
    console.error('Audio error occurred:', error);
    setConnectionState('disconnected');
    reconnect();
  }, [reconnect]);

  const handleStalled = useCallback(() => {
    console.warn('Audio stream stalled');
    if (connectionState === 'connected') {
      reconnect();
    }
  }, [connectionState, reconnect]);

  const handleCanPlay = useCallback(() => {
    setConnectionState('connected');
    setIsReconnecting(false);
    setReconnectAttempts(0);
  }, []);

  useEffect(() => {
    if (!audioElement) return;

    audioElement.addEventListener('error', handleError);
    audioElement.addEventListener('stalled', handleStalled);
    audioElement.addEventListener('canplay', handleCanPlay);
    audioElement.addEventListener('abort', handleError);

    return () => {
      audioElement.removeEventListener('error', handleError);
      audioElement.removeEventListener('stalled', handleStalled);
      audioElement.removeEventListener('canplay', handleCanPlay);
      audioElement.removeEventListener('abort', handleError);
      
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
    };
  }, [audioElement, handleError, handleStalled, handleCanPlay]);

  const forceReconnect = useCallback(() => {
    setReconnectAttempts(0);
    reconnect();
  }, [reconnect]);

  return {
    isReconnecting,
    reconnectAttempts,
    connectionState,
    forceReconnect,
    maxAttempts: configRef.current.maxAttempts,
  };
};

// Компонент статуса соединения
export const ConnectionStatus: React.FC<{
  connectionState: 'connected' | 'disconnected' | 'reconnecting';
  isReconnecting: boolean;
  reconnectAttempts: number;
  maxAttempts: number;
  onForceReconnect: () => void;
}> = ({ connectionState, isReconnecting, reconnectAttempts, maxAttempts, onForceReconnect }) => {
  const getStatusColor = () => {
    switch (connectionState) {
      case 'connected': return '#00ff41';
      case 'reconnecting': return '#ffaa00';
      case 'disconnected': return '#ff4444';
      default: return '#666';
    }
  };

  const getStatusText = () => {
    switch (connectionState) {
      case 'connected': return 'Connected';
      case 'reconnecting': return `Reconnecting... (${reconnectAttempts}/${maxAttempts})`;
      case 'disconnected': return 'Disconnected';
      default: return 'Unknown';
    }
  };

  return (
    <div className="connection-status">
      <div 
        className="status-indicator"
        style={{ 
          backgroundColor: getStatusColor(),
          width: '12px',
          height: '12px',
          borderRadius: '50%',
          display: 'inline-block',
          marginRight: '8px',
        }}
      />
      <span className="status-text">{getStatusText()}</span>
      {connectionState === 'disconnected' && (
        <button 
          onClick={onForceReconnect}
          className="reconnect-button"
          style={{ marginLeft: '8px' }}
        >
          Retry
        </button>
      )}
    </div>
  );
};
```

Эта архитектура frontend на NextJS обеспечивает надежную основу для создания высококачественного онлайн радио сервиса с современным пользовательским интерфейсом, эффективным управлением состоянием и оптимизированной производительностью.


## Backend решения на NestJS

### Архитектура стриминга и управление соединениями

NestJS предоставляет мощную и гибкую платформу для создания масштабируемых backend решений для онлайн радио. Фреймворк построен на принципах модульности, dependency injection и декораторов, что обеспечивает чистую архитектуру и легкость тестирования.

**Настройка стриминга файлов с поддержкой Range запросов:**

Эффективная передача аудиофайлов является основой качественного онлайн радио сервиса. NestJS предоставляет встроенную поддержку для потоковой передачи файлов через класс `StreamableFile`, который оптимизирован для работы с большими файлами и поддерживает HTTP Range запросы.

```typescript
import { Controller, Get, StreamableFile, Headers, Res, Param } from '@nestjs/common';
import { createReadStream, statSync } from 'fs';
import { join } from 'path';
import type { Response } from 'express';

@Controller('audio')
export class AudioStreamingController {
  @Get('stream/:stationId')
  async streamAudio(
    @Param('stationId') stationId: string,
    @Headers('Range') range: string,
    @Headers('User-Agent') userAgent: string,
    @Res({ passthrough: true }) res: Response,
  ): Promise<StreamableFile> {
    const audioPath = join(process.cwd(), 'audio', `${stationId}.mp3`);
    
    try {
      const stat = statSync(audioPath);
      const fileSize = stat.size;
      
      // Установка базовых заголовков
      res.set({
        'Content-Type': 'audio/mpeg',
        'Accept-Ranges': 'bytes',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      });

      if (range) {
        // Обработка Range запросов для частичного контента
        const parts = range.replace(/bytes=/, "").split("-");
        const start = parseInt(parts[0], 10);
        const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
        const chunkSize = (end - start) + 1;

        if (start >= fileSize || end >= fileSize) {
          res.status(416).set({
            'Content-Range': `bytes */${fileSize}`
          });
          return;
        }

        const stream = createReadStream(audioPath, { start, end });
        
        res.status(206).set({
          'Content-Range': `bytes ${start}-${end}/${fileSize}`,
          'Content-Length': chunkSize.toString(),
        });
        
        return new StreamableFile(stream);
      }
      
      // Полный файл без Range запроса
      const stream = createReadStream(audioPath);
      res.set({
        'Content-Length': fileSize.toString(),
      });
      
      return new StreamableFile(stream, {
        type: 'audio/mpeg',
        disposition: `inline; filename="${stationId}.mp3"`,
      });
    } catch (error) {
      res.status(404).json({ error: 'Audio file not found' });
      return;
    }
  }

  @Get('live/:stationId')
  async streamLiveAudio(
    @Param('stationId') stationId: string,
    @Res({ passthrough: true }) res: Response,
  ): Promise<StreamableFile> {
    // Настройка заголовков для live стриминга
    res.set({
      'Content-Type': 'audio/mpeg',
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0',
      'Connection': 'keep-alive',
      'Transfer-Encoding': 'chunked',
    });

    const liveStream = await this.audioStreamingService.getLiveStream(stationId);
    return new StreamableFile(liveStream);
  }
}
```

**Управление множественными одновременными подключениями:**

Для обработки большого количества одновременных слушателей необходима эффективная система управления соединениями. NestJS позволяет реализовать различные паттерны для оптимизации производительности:

```typescript
@Injectable()
export class ConnectionManagerService {
  private readonly connectionPool = new Map<string, Set<Response>>();
  private readonly connectionStats = new Map<string, ConnectionStats>();
  private readonly maxConnectionsPerStation = 10000;
  
  addConnection(stationId: string, response: Response, clientInfo: ClientInfo): boolean {
    // Проверка лимита подключений
    if (this.getConnectionCount(stationId) >= this.maxConnectionsPerStation) {
      return false;
    }

    if (!this.connectionPool.has(stationId)) {
      this.connectionPool.set(stationId, new Set());
      this.connectionStats.set(stationId, {
        totalConnections: 0,
        activeConnections: 0,
        peakConnections: 0,
        bytesTransferred: 0,
        startTime: Date.now(),
      });
    }
    
    const connections = this.connectionPool.get(stationId)!;
    connections.add(response);
    
    // Обновление статистики
    const stats = this.connectionStats.get(stationId)!;
    stats.activeConnections = connections.size;
    stats.totalConnections++;
    stats.peakConnections = Math.max(stats.peakConnections, stats.activeConnections);
    
    // Обработка отключения клиента
    response.on('close', () => {
      this.removeConnection(stationId, response);
    });
    
    response.on('error', (error) => {
      console.error(`Connection error for station ${stationId}:`, error);
      this.removeConnection(stationId, response);
    });
    
    return true;
  }
  
  removeConnection(stationId: string, response: Response): void {
    const connections = this.connectionPool.get(stationId);
    if (connections) {
      connections.delete(response);
      
      const stats = this.connectionStats.get(stationId);
      if (stats) {
        stats.activeConnections = connections.size;
      }
      
      // Очистка пустых пулов
      if (connections.size === 0) {
        this.connectionPool.delete(stationId);
      }
    }
  }
  
  broadcastToStation(stationId: string, data: Buffer): void {
    const connections = this.connectionPool.get(stationId);
    if (!connections) return;
    
    const failedConnections: Response[] = [];
    
    connections.forEach(response => {
      try {
        if (!response.destroyed && response.writable) {
          response.write(data);
          
          // Обновление статистики
          const stats = this.connectionStats.get(stationId);
          if (stats) {
            stats.bytesTransferred += data.length;
          }
        } else {
          failedConnections.push(response);
        }
      } catch (error) {
        console.error('Error broadcasting to connection:', error);
        failedConnections.push(response);
      }
    });
    
    // Удаление неактивных соединений
    failedConnections.forEach(response => {
      this.removeConnection(stationId, response);
    });
  }
  
  getConnectionCount(stationId: string): number {
    return this.connectionPool.get(stationId)?.size || 0;
  }
  
  getStationStats(stationId: string): ConnectionStats | null {
    return this.connectionStats.get(stationId) || null;
  }
  
  getAllStats(): Map<string, ConnectionStats> {
    return new Map(this.connectionStats);
  }
}

interface ClientInfo {
  userAgent: string;
  ipAddress: string;
  country?: string;
  connectionType?: 'wifi' | 'cellular' | 'ethernet';
}

interface ConnectionStats {
  totalConnections: number;
  activeConnections: number;
  peakConnections: number;
  bytesTransferred: number;
  startTime: number;
}
```

**Микросервисная архитектура для масштабирования:**

Для обеспечения высокой доступности и масштабируемости рекомендуется использовать микросервисную архитектуру. NestJS предоставляет встроенную поддержку различных транспортных протоколов для межсервисной коммуникации:

```typescript
// Audio Streaming Microservice
@Controller()
export class AudioStreamingMicroservice {
  constructor(
    @Inject('AUDIO_SERVICE') private readonly audioService: ClientProxy,
    @Inject('METADATA_SERVICE') private readonly metadataService: ClientProxy,
  ) {}

  @MessagePattern('stream.start')
  async startStream(data: { stationId: string, quality: StreamQuality }): Promise<StreamInfo> {
    try {
      // Получение информации о станции
      const stationInfo = await this.audioService.send('station.get', { id: data.stationId }).toPromise();
      
      // Создание стрима с указанным качеством
      const streamConfig = await this.createStreamConfig(data.stationId, data.quality);
      
      // Уведомление сервиса метаданных о начале стрима
      this.metadataService.emit('stream.started', {
        stationId: data.stationId,
        streamId: streamConfig.id,
        startTime: Date.now(),
      });
      
      return {
        streamId: streamConfig.id,
        url: streamConfig.url,
        quality: data.quality,
        station: stationInfo,
      };
    } catch (error) {
      throw new RpcException(`Failed to start stream: ${error.message}`);
    }
  }

  @MessagePattern('stream.stop')
  async stopStream(data: { streamId: string }): Promise<void> {
    await this.cleanupStream(data.streamId);
    
    this.metadataService.emit('stream.stopped', {
      streamId: data.streamId,
      stopTime: Date.now(),
    });
  }

  @EventPattern('metadata.updated')
  async handleMetadataUpdate(data: { stationId: string, metadata: TrackMetadata }): Promise<void> {
    // Обновление метаданных для всех активных стримов станции
    await this.updateStreamMetadata(data.stationId, data.metadata);
  }

  private async createStreamConfig(stationId: string, quality: StreamQuality): Promise<StreamConfig> {
    const streamId = `stream_${stationId}_${Date.now()}`;
    
    return {
      id: streamId,
      url: `${process.env.STREAM_BASE_URL}/stream/${streamId}`,
      stationId,
      quality,
      createdAt: Date.now(),
    };
  }
}

// Redis Transport Configuration
@Module({
  imports: [
    ClientsModule.register([
      {
        name: 'AUDIO_SERVICE',
        transport: Transport.REDIS,
        options: {
          host: process.env.REDIS_HOST,
          port: parseInt(process.env.REDIS_PORT),
          retryAttempts: 5,
          retryDelay: 3000,
        },
      },
      {
        name: 'METADATA_SERVICE',
        transport: Transport.REDIS,
        options: {
          host: process.env.REDIS_HOST,
          port: parseInt(process.env.REDIS_PORT),
        },
      },
    ]),
  ],
  controllers: [AudioStreamingMicroservice],
  providers: [AudioStreamingService],
})
export class AudioStreamingModule {}
```

### Управление аудиоформатами и кодирование

**Поддержка множественных аудиоформатов:**

Современные онлайн радио сервисы должны поддерживать различные аудиоформаты для обеспечения совместимости с разными устройствами и оптимизации пропускной способности:

```typescript
@Injectable()
export class AudioFormatService {
  private readonly supportedFormats = {
    mp3: { codec: 'libmp3lame', extension: 'mp3', mimeType: 'audio/mpeg' },
    aac: { codec: 'aac', extension: 'm4a', mimeType: 'audio/mp4' },
    ogg: { codec: 'libvorbis', extension: 'ogg', mimeType: 'audio/ogg' },
    opus: { codec: 'libopus', extension: 'opus', mimeType: 'audio/opus' },
  };

  async transcodeAudio(
    inputPath: string,
    outputFormat: keyof typeof this.supportedFormats,
    bitrate: number = 128,
    sampleRate: number = 44100,
  ): Promise<Buffer> {
    const format = this.supportedFormats[outputFormat];
    if (!format) {
      throw new Error(`Unsupported format: ${outputFormat}`);
    }

    return new Promise((resolve, reject) => {
      const chunks: Buffer[] = [];
      
      const ffmpegCommand = ffmpeg()
        .input(inputPath)
        .audioCodec(format.codec)
        .audioBitrate(bitrate)
        .audioFrequency(sampleRate)
        .format(outputFormat)
        .on('error', (error) => {
          console.error('FFmpeg error:', error);
          reject(error);
        })
        .on('end', () => {
          resolve(Buffer.concat(chunks));
        });

      // Дополнительные настройки для каждого формата
      switch (outputFormat) {
        case 'mp3':
          ffmpegCommand.audioQuality(2); // VBR quality
          break;
        case 'aac':
          ffmpegCommand.outputOptions(['-profile:a', 'aac_low']);
          break;
        case 'ogg':
          ffmpegCommand.outputOptions(['-q:a', '5']); // Quality level
          break;
        case 'opus':
          ffmpegCommand.outputOptions(['-application', 'audio']);
          break;
      }

      const stream = ffmpegCommand.pipe();
      stream.on('data', (chunk: Buffer) => chunks.push(chunk));
    });
  }

  async getOptimalFormat(userAgent: string, connectionSpeed: number): Promise<{
    format: keyof typeof this.supportedFormats;
    bitrate: number;
    reason: string;
  }> {
    // Анализ User-Agent для определения поддерживаемых форматов
    const supportsOpus = this.supportsOpus(userAgent);
    const supportsAAC = this.supportsAAC(userAgent);
    
    // Выбор оптимального формата на основе скорости соединения
    if (connectionSpeed < 100) {
      return {
        format: supportsOpus ? 'opus' : 'mp3',
        bitrate: 64,
        reason: 'Low bandwidth connection',
      };
    } else if (connectionSpeed < 500) {
      return {
        format: supportsAAC ? 'aac' : 'mp3',
        bitrate: 128,
        reason: 'Medium bandwidth connection',
      };
    } else {
      return {
        format: supportsAAC ? 'aac' : 'mp3',
        bitrate: 192,
        reason: 'High bandwidth connection',
      };
    }
  }

  private supportsOpus(userAgent: string): boolean {
    // Chrome 33+, Firefox 15+, Opera 20+
    return /Chrome\/(?:3[3-9]|[4-9]\d|\d{3,})/.test(userAgent) ||
           /Firefox\/(?:1[5-9]|[2-9]\d|\d{3,})/.test(userAgent) ||
           /Opera\/(?:2[0-9]|[3-9]\d|\d{3,})/.test(userAgent);
  }

  private supportsAAC(userAgent: string): boolean {
    // Большинство современных браузеров поддерживают AAC
    return !/(?:Firefox|Opera Mini)/.test(userAgent);
  }
}
```

**Адаптивное качество стрима:**

Реализация адаптивного битрейта позволяет автоматически подстраивать качество аудио под условия сети пользователя:

```typescript
@Injectable()
export class AdaptiveStreamingService {
  private readonly qualityLevels = [
    { bitrate: 64, quality: 'low', minBandwidth: 80 },
    { bitrate: 128, quality: 'medium', minBandwidth: 160 },
    { bitrate: 192, quality: 'high', minBandwidth: 240 },
    { bitrate: 320, quality: 'ultra', minBandwidth: 400 },
  ];

  private clientBandwidths = new Map<string, BandwidthInfo>();

  async determineOptimalQuality(
    clientId: string,
    currentBandwidth: number,
    bufferHealth: number,
  ): Promise<QualityLevel> {
    // Обновление информации о пропускной способности клиента
    this.updateBandwidthInfo(clientId, currentBandwidth);
    
    const bandwidthInfo = this.clientBandwidths.get(clientId);
    const averageBandwidth = bandwidthInfo?.average || currentBandwidth;
    
    // Выбор качества с учетом буферизации
    let targetQuality = this.qualityLevels[0]; // По умолчанию низкое качество
    
    for (const level of this.qualityLevels) {
      if (averageBandwidth >= level.minBandwidth) {
        targetQuality = level;
      } else {
        break;
      }
    }
    
    // Понижение качества при проблемах с буферизацией
    if (bufferHealth < 0.3) {
      const currentIndex = this.qualityLevels.indexOf(targetQuality);
      if (currentIndex > 0) {
        targetQuality = this.qualityLevels[currentIndex - 1];
      }
    }
    
    return targetQuality;
  }

  async switchQuality(
    streamId: string,
    newQuality: QualityLevel,
    crossfadeDuration: number = 2000,
  ): Promise<void> {
    const currentStream = this.activeStreams.get(streamId);
    if (!currentStream) return;

    // Создание нового стрима с новым качеством
    const newStream = await this.createStreamWithQuality(newQuality);
    
    // Плавное переключение между стримами
    await this.crossfadeStreams(currentStream, newStream, crossfadeDuration);
    
    // Обновление активного стрима
    this.activeStreams.set(streamId, newStream);
    
    // Очистка старого стрима
    await this.cleanupStream(currentStream);
  }

  private updateBandwidthInfo(clientId: string, bandwidth: number): void {
    const existing = this.clientBandwidths.get(clientId) || {
      samples: [],
      average: bandwidth,
      lastUpdate: Date.now(),
    };

    existing.samples.push(bandwidth);
    
    // Сохранение только последних 10 измерений
    if (existing.samples.length > 10) {
      existing.samples.shift();
    }
    
    // Расчет средней пропускной способности
    existing.average = existing.samples.reduce((sum, val) => sum + val, 0) / existing.samples.length;
    existing.lastUpdate = Date.now();
    
    this.clientBandwidths.set(clientId, existing);
  }

  private async crossfadeStreams(
    oldStream: AudioStream,
    newStream: AudioStream,
    duration: number,
  ): Promise<void> {
    const steps = 20;
    const stepDuration = duration / steps;
    
    for (let i = 0; i <= steps; i++) {
      const progress = i / steps;
      const oldVolume = 1 - progress;
      const newVolume = progress;
      
      await Promise.all([
        this.setStreamVolume(oldStream, oldVolume),
        this.setStreamVolume(newStream, newVolume),
      ]);
      
      await this.sleep(stepDuration);
    }
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

interface QualityLevel {
  bitrate: number;
  quality: 'low' | 'medium' | 'high' | 'ultra';
  minBandwidth: number;
}

interface BandwidthInfo {
  samples: number[];
  average: number;
  lastUpdate: number;
}
```

### WebSocket интеграция для real-time функций

WebSocket соединения обеспечивают двунаправленную коммуникацию в реальном времени, что критически важно для интерактивных функций онлайн радио:

```typescript
@WebSocketGateway({
  cors: {
    origin: process.env.ALLOWED_ORIGINS?.split(',') || '*',
    credentials: true,
  },
  transports: ['websocket', 'polling'],
})
export class RadioWebSocketGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private connectedClients = new Map<string, ClientConnection>();

  constructor(
    private readonly metadataService: MetadataService,
    private readonly chatService: ChatService,
    private readonly analyticsService: AnalyticsService,
  ) {}

  async handleConnection(client: Socket): Promise<void> {
    const clientInfo: ClientConnection = {
      id: client.id,
      socket: client,
      stationId: null,
      joinTime: Date.now(),
      lastActivity: Date.now(),
      userAgent: client.handshake.headers['user-agent'] || '',
      ipAddress: client.handshake.address,
    };

    this.connectedClients.set(client.id, clientInfo);
    
    console.log(`Client connected: ${client.id}`);
    
    // Отправка приветственного сообщения
    client.emit('connection-established', {
      clientId: client.id,
      serverTime: Date.now(),
    });
  }

  async handleDisconnect(client: Socket): Promise<void> {
    const clientInfo = this.connectedClients.get(client.id);
    
    if (clientInfo?.stationId) {
      // Выход из комнаты станции
      client.leave(`station-${clientInfo.stationId}`);
      
      // Обновление статистики
      await this.analyticsService.recordDisconnection(clientInfo.stationId, {
        duration: Date.now() - clientInfo.joinTime,
        userAgent: clientInfo.userAgent,
      });
    }
    
    this.connectedClients.delete(client.id);
    console.log(`Client disconnected: ${client.id}`);
  }

  @SubscribeMessage('join-station')
  async handleJoinStation(
    @MessageBody() data: { stationId: string },
    @ConnectedSocket() client: Socket,
  ): Promise<void> {
    const clientInfo = this.connectedClients.get(client.id);
    if (!clientInfo) return;

    // Выход из предыдущей станции
    if (clientInfo.stationId) {
      client.leave(`station-${clientInfo.stationId}`);
    }

    // Присоединение к новой станции
    client.join(`station-${data.stationId}`);
    clientInfo.stationId = data.stationId;
    clientInfo.lastActivity = Date.now();

    // Отправка текущих метаданных
    const currentTrack = await this.metadataService.getCurrentTrack(data.stationId);
    const listeners = await this.getListenerCount(data.stationId);
    
    client.emit('station-joined', {
      stationId: data.stationId,
      currentTrack,
      listeners,
      joinTime: Date.now(),
    });

    // Уведомление других слушателей о новом подключении
    client.to(`station-${data.stationId}`).emit('listener-joined', {
      listeners: listeners + 1,
    });

    // Запись аналитики
    await this.analyticsService.recordConnection(data.stationId, {
      userAgent: clientInfo.userAgent,
      ipAddress: clientInfo.ipAddress,
    });
  }

  @SubscribeMessage('send-chat-message')
  async handleChatMessage(
    @MessageBody() data: { stationId: string; message: string; username?: string },
    @ConnectedSocket() client: Socket,
  ): Promise<void> {
    const clientInfo = this.connectedClients.get(client.id);
    if (!clientInfo || clientInfo.stationId !== data.stationId) {
      client.emit('error', { message: 'Not joined to this station' });
      return;
    }

    // Валидация сообщения
    if (!data.message || data.message.trim().length === 0) {
      client.emit('error', { message: 'Message cannot be empty' });
      return;
    }

    if (data.message.length > 500) {
      client.emit('error', { message: 'Message too long' });
      return;
    }

    // Проверка rate limiting
    const canSendMessage = await this.chatService.checkRateLimit(client.id);
    if (!canSendMessage) {
      client.emit('error', { message: 'Rate limit exceeded' });
      return;
    }

    // Сохранение сообщения
    const chatMessage = await this.chatService.saveMessage({
      stationId: data.stationId,
      clientId: client.id,
      username: data.username || 'Anonymous',
      message: data.message.trim(),
      timestamp: Date.now(),
    });

    // Отправка сообщения всем слушателям станции
    this.server.to(`station-${data.stationId}`).emit('chat-message', chatMessage);
  }

  @SubscribeMessage('request-quality-change')
  async handleQualityChange(
    @MessageBody() data: { quality: 'low' | 'medium' | 'high' },
    @ConnectedSocket() client: Socket,
  ): Promise<void> {
    const clientInfo = this.connectedClients.get(client.id);
    if (!clientInfo?.stationId) return;

    try {
      // Изменение качества стрима для конкретного клиента
      const newStreamUrl = await this.adaptiveStreamingService.switchQuality(
        client.id,
        data.quality,
      );

      client.emit('quality-changed', {
        quality: data.quality,
        streamUrl: newStreamUrl,
      });
    } catch (error) {
      client.emit('error', { message: 'Failed to change quality' });
    }
  }

  @SubscribeMessage('heartbeat')
  handleHeartbeat(@ConnectedSocket() client: Socket): void {
    const clientInfo = this.connectedClients.get(client.id);
    if (clientInfo) {
      clientInfo.lastActivity = Date.now();
      client.emit('heartbeat-ack', { timestamp: Date.now() });
    }
  }

  // Broadcast метаданных всем слушателям станции
  async broadcastMetadata(stationId: string, metadata: TrackMetadata): Promise<void> {
    this.server.to(`station-${stationId}`).emit('metadata-update', {
      ...metadata,
      timestamp: Date.now(),
    });
  }

  // Broadcast уведомлений о событиях станции
  async broadcastStationEvent(stationId: string, event: StationEvent): Promise<void> {
    this.server.to(`station-${stationId}`).emit('station-event', {
      ...event,
      timestamp: Date.now(),
    });
  }

  private async getListenerCount(stationId: string): Promise<number> {
    const room = this.server.sockets.adapter.rooms.get(`station-${stationId}`);
    return room ? room.size : 0;
  }

  // Периодическая очистка неактивных соединений
  @Cron('0 */5 * * * *') // Каждые 5 минут
  async cleanupInactiveConnections(): Promise<void> {
    const now = Date.now();
    const inactivityThreshold = 10 * 60 * 1000; // 10 минут

    for (const [clientId, clientInfo] of this.connectedClients) {
      if (now - clientInfo.lastActivity > inactivityThreshold) {
        console.log(`Disconnecting inactive client: ${clientId}`);
        clientInfo.socket.disconnect(true);
      }
    }
  }
}

interface ClientConnection {
  id: string;
  socket: Socket;
  stationId: string | null;
  joinTime: number;
  lastActivity: number;
  userAgent: string;
  ipAddress: string;
}

interface TrackMetadata {
  title: string;
  artist: string;
  album?: string;
  duration?: number;
  artwork?: string;
  genre?: string;
}

interface StationEvent {
  type: 'track-changed' | 'show-started' | 'show-ended' | 'announcement';
  data: any;
}
```

Эта архитектура backend на NestJS обеспечивает надежную основу для создания масштабируемого онлайн радио сервиса с поддержкой множественных форматов, адаптивного качества и real-time взаимодействия с пользователями.


## Протоколы стриминга и аудиотехнологии

### Сравнительный анализ протоколов стриминга

Выбор правильного протокола стриминга является одним из наиболее критических решений при разработке онлайн радио сервиса. Каждый протокол имеет свои уникальные характеристики, преимущества и ограничения, которые напрямую влияют на качество пользовательского опыта, совместимость с устройствами и общую производительность системы.

#### HTTP Live Streaming (HLS)

HLS представляет собой наиболее широко используемый протокол стриминга, разработанный Apple для замены Adobe Flash на мобильных устройствах. Протокол основан на HTTP и использует сегментированный подход к доставке контента, что обеспечивает высокую совместимость и надежность.

**Технические характеристики HLS:**

HLS разбивает аудиопоток на небольшие сегменты (обычно 6-10 секунд) и создает плейлист-файлы (.m3u8), которые содержат ссылки на эти сегменты. Клиент последовательно загружает сегменты и воспроизводит их, создавая непрерывный поток аудио.

```typescript
@Injectable()
export class HLSStreamingService {
  private readonly SEGMENT_DURATION = 6; // секунды
  private readonly PLAYLIST_SIZE = 10; // количество сегментов в плейлисте
  private readonly TARGET_DURATION = 10; // максимальная длительность сегмента
  
  async generateMasterPlaylist(
    stationId: string, 
    qualityLevels: QualityLevel[]
  ): Promise<string> {
    let playlist = '#EXTM3U\n';
    playlist += '#EXT-X-VERSION:6\n';
    playlist += '#EXT-X-INDEPENDENT-SEGMENTS\n\n';
    
    // Добавление различных уровней качества
    for (const level of qualityLevels) {
      playlist += `#EXT-X-STREAM-INF:BANDWIDTH=${level.bandwidth},CODECS="${level.codecs}",AUDIO="${level.audioGroup}"\n`;
      playlist += `${stationId}_${level.bitrate}k.m3u8\n\n`;
    }
    
    // Добавление аудио групп для многоязычной поддержки
    playlist += '#EXT-X-MEDIA:TYPE=AUDIO,GROUP-ID="audio",NAME="English",DEFAULT=YES,AUTOSELECT=YES,LANGUAGE="en",URI="audio_en.m3u8"\n';
    playlist += '#EXT-X-MEDIA:TYPE=AUDIO,GROUP-ID="audio",NAME="Spanish",DEFAULT=NO,AUTOSELECT=YES,LANGUAGE="es",URI="audio_es.m3u8"\n';
    
    return playlist;
  }
  
  async generateMediaPlaylist(
    stationId: string, 
    bitrate: number,
    currentSegment: number,
    isLive: boolean = true
  ): Promise<string> {
    let playlist = '#EXTM3U\n';
    playlist += '#EXT-X-VERSION:6\n';
    playlist += `#EXT-X-TARGETDURATION:${this.TARGET_DURATION}\n`;
    playlist += `#EXT-X-MEDIA-SEQUENCE:${Math.max(0, currentSegment - this.PLAYLIST_SIZE + 1)}\n`;
    
    if (isLive) {
      playlist += '#EXT-X-PLAYLIST-TYPE:EVENT\n';
    }
    
    // Добавление сегментов
    const startSegment = Math.max(0, currentSegment - this.PLAYLIST_SIZE + 1);
    for (let i = startSegment; i <= currentSegment; i++) {
      const segmentDuration = await this.getSegmentDuration(stationId, bitrate, i);
      playlist += `#EXTINF:${segmentDuration.toFixed(3)},\n`;
      
      // Добавление метаданных сегмента
      const metadata = await this.getSegmentMetadata(stationId, i);
      if (metadata) {
        playlist += `#EXT-X-PROGRAM-DATE-TIME:${metadata.timestamp}\n`;
      }
      
      playlist += `${stationId}_${bitrate}k_${i}.ts\n`;
    }
    
    return playlist;
  }
  
  async createAudioSegment(
    audioData: Buffer,
    segmentIndex: number,
    bitrate: number,
    format: 'aac' | 'mp3' = 'aac'
  ): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const outputChunks: Buffer[] = [];
      
      const ffmpegArgs = [
        '-f', 's16le', // Входной формат
        '-ar', '44100', // Частота дискретизации
        '-ac', '2', // Стерео
        '-i', 'pipe:0', // Вход из stdin
        '-c:a', format === 'aac' ? 'aac' : 'libmp3lame',
        '-b:a', `${bitrate}k`,
        '-f', 'mpegts', // Выходной формат для HLS
        '-muxdelay', '0',
        '-muxpreload', '0',
        'pipe:1'
      ];
      
      const ffmpeg = spawn('ffmpeg', ffmpegArgs);
      
      ffmpeg.stdout.on('data', (chunk: Buffer) => {
        outputChunks.push(chunk);
      });
      
      ffmpeg.on('close', (code) => {
        if (code === 0) {
          resolve(Buffer.concat(outputChunks));
        } else {
          reject(new Error(`FFmpeg exited with code ${code}`));
        }
      });
      
      ffmpeg.stdin.write(audioData);
      ffmpeg.stdin.end();
    });
  }
  
  private async getSegmentDuration(stationId: string, bitrate: number, segmentIndex: number): Promise<number> {
    // В реальной реализации это будет получение из базы данных или файловой системы
    return this.SEGMENT_DURATION;
  }
  
  private async getSegmentMetadata(stationId: string, segmentIndex: number): Promise<{ timestamp: string } | null> {
    // Получение метаданных сегмента
    const timestamp = new Date(Date.now() - (this.PLAYLIST_SIZE - segmentIndex) * this.SEGMENT_DURATION * 1000);
    return { timestamp: timestamp.toISOString() };
  }
}

interface QualityLevel {
  bitrate: number;
  bandwidth: number;
  codecs: string;
  audioGroup: string;
}
```

**Преимущества HLS:**
- **Универсальная совместимость** - поддерживается практически всеми устройствами и браузерами
- **Адаптивный битрейт** - автоматическое переключение качества в зависимости от скорости соединения
- **Надежность** - HTTP-based протокол легко проходит через файрволы и прокси
- **Масштабируемость** - легко кэшируется CDN сетями

**Недостатки HLS:**
- **Высокая задержка** - обычно 15-30 секунд из-за буферизации сегментов
- **Сложность реализации** - требует создания и управления множественными сегментами

#### WebRTC (Web Real-Time Communication)

WebRTC представляет собой современный протокол для real-time коммуникации, который обеспечивает минимальную задержку и высокое качество передачи аудио. Протокол использует UDP для транспорта и включает встроенные механизмы адаптации к условиям сети.

```typescript
@Injectable()
export class WebRTCStreamingService {
  private peerConnections = new Map<string, RTCPeerConnection>();
  private localStream: MediaStream | null = null;
  
  async initializeAudioStream(audioSource: string): Promise<void> {
    // Создание MediaStream из аудиоисточника
    const audioContext = new AudioContext();
    const source = audioContext.createMediaElementSource(new Audio(audioSource));
    
    // Создание MediaStreamDestination для WebRTC
    const destination = audioContext.createMediaStreamDestination();
    source.connect(destination);
    
    this.localStream = destination.stream;
  }
  
  async createPeerConnection(
    userId: string,
    iceServers: RTCIceServer[]
  ): Promise<RTCPeerConnection> {
    const configuration: RTCConfiguration = {
      iceServers,
      iceCandidatePoolSize: 10,
      bundlePolicy: 'max-bundle',
      rtcpMuxPolicy: 'require',
    };
    
    const peerConnection = new RTCPeerConnection(configuration);
    
    // Настройка обработчиков событий
    peerConnection.onicecandidate = (event) => {
      if (event.candidate) {
        this.sendSignalingMessage(userId, {
          type: 'ice-candidate',
          candidate: event.candidate,
        });
      }
    };
    
    peerConnection.onconnectionstatechange = () => {
      console.log(`Connection state for ${userId}: ${peerConnection.connectionState}`);
      
      if (peerConnection.connectionState === 'failed') {
        this.handleConnectionFailure(userId);
      }
    };
    
    // Добавление аудиотрека
    if (this.localStream) {
      this.localStream.getAudioTracks().forEach(track => {
        peerConnection.addTrack(track, this.localStream!);
      });
    }
    
    // Настройка параметров кодирования для оптимизации качества
    const sender = peerConnection.getSenders().find(s => s.track?.kind === 'audio');
    if (sender) {
      const params = sender.getParameters();
      if (params.encodings.length === 0) {
        params.encodings.push({});
      }
      
      params.encodings[0].maxBitrate = 128000; // 128 kbps
      params.encodings[0].priority = 'high';
      
      await sender.setParameters(params);
    }
    
    this.peerConnections.set(userId, peerConnection);
    return peerConnection;
  }
  
  async handleOffer(userId: string, offer: RTCSessionDescriptionInit): Promise<void> {
    const peerConnection = this.peerConnections.get(userId);
    if (!peerConnection) {
      throw new Error(`No peer connection found for user ${userId}`);
    }
    
    await peerConnection.setRemoteDescription(offer);
    
    const answer = await peerConnection.createAnswer({
      offerToReceiveAudio: false,
      offerToReceiveVideo: false,
    });
    
    await peerConnection.setLocalDescription(answer);
    
    this.sendSignalingMessage(userId, {
      type: 'answer',
      answer: answer,
    });
  }
  
  async handleAnswer(userId: string, answer: RTCSessionDescriptionInit): Promise<void> {
    const peerConnection = this.peerConnections.get(userId);
    if (!peerConnection) return;
    
    await peerConnection.setRemoteDescription(answer);
  }
  
  async handleIceCandidate(userId: string, candidate: RTCIceCandidateInit): Promise<void> {
    const peerConnection = this.peerConnections.get(userId);
    if (!peerConnection) return;
    
    await peerConnection.addIceCandidate(candidate);
  }
  
  private handleConnectionFailure(userId: string): void {
    console.error(`Connection failed for user ${userId}, attempting reconnection`);
    
    // Автоматическое переподключение
    setTimeout(() => {
      this.reconnectPeer(userId);
    }, 1000);
  }
  
  private async reconnectPeer(userId: string): Promise<void> {
    const oldConnection = this.peerConnections.get(userId);
    if (oldConnection) {
      oldConnection.close();
      this.peerConnections.delete(userId);
    }
    
    // Создание нового соединения
    const newConnection = await this.createPeerConnection(userId, [
      { urls: 'stun:stun.l.google.com:19302' }
    ]);
    
    // Инициация нового handshake
    const offer = await newConnection.createOffer();
    await newConnection.setLocalDescription(offer);
    
    this.sendSignalingMessage(userId, {
      type: 'offer',
      offer: offer,
    });
  }
  
  private sendSignalingMessage(userId: string, message: any): void {
    // Отправка сигнального сообщения через WebSocket или другой канал
    this.signalingService.send(userId, message);
  }
  
  // Мониторинг качества соединения
  async getConnectionStats(userId: string): Promise<RTCStatsReport | null> {
    const peerConnection = this.peerConnections.get(userId);
    if (!peerConnection) return null;
    
    return await peerConnection.getStats();
  }
  
  async analyzeConnectionQuality(userId: string): Promise<ConnectionQuality> {
    const stats = await this.getConnectionStats(userId);
    if (!stats) {
      return { quality: 'unknown', latency: 0, packetLoss: 0, bitrate: 0 };
    }
    
    let latency = 0;
    let packetLoss = 0;
    let bitrate = 0;
    
    stats.forEach(report => {
      if (report.type === 'candidate-pair' && report.state === 'succeeded') {
        latency = report.currentRoundTripTime * 1000; // в миллисекундах
      }
      
      if (report.type === 'outbound-rtp' && report.kind === 'audio') {
        const packetsLost = report.packetsLost || 0;
        const packetsSent = report.packetsSent || 1;
        packetLoss = (packetsLost / packetsSent) * 100;
        bitrate = report.headerBytesSent * 8 / report.timestamp; // bps
      }
    });
    
    const quality = this.determineQuality(latency, packetLoss, bitrate);
    
    return { quality, latency, packetLoss, bitrate };
  }
  
  private determineQuality(latency: number, packetLoss: number, bitrate: number): 'excellent' | 'good' | 'fair' | 'poor' {
    if (latency < 100 && packetLoss < 1 && bitrate > 64000) return 'excellent';
    if (latency < 200 && packetLoss < 3 && bitrate > 32000) return 'good';
    if (latency < 500 && packetLoss < 5 && bitrate > 16000) return 'fair';
    return 'poor';
  }
}

interface ConnectionQuality {
  quality: 'excellent' | 'good' | 'fair' | 'poor' | 'unknown';
  latency: number;
  packetLoss: number;
  bitrate: number;
}
```

**Преимущества WebRTC:**
- **Минимальная задержка** - обычно менее 500 миллисекунд
- **Высокое качество** - адаптивные алгоритмы обеспечивают оптимальное качество
- **P2P коммуникация** - прямая передача между клиентами снижает нагрузку на сервер
- **Встроенная безопасность** - обязательное шифрование всех данных

**Недостатки WebRTC:**
- **Сложность реализации** - требует глубокого понимания WebRTC API
- **Ограниченная совместимость** - не все браузеры поддерживают полный функционал
- **Проблемы с NAT/Firewall** - может требовать TURN серверы для некоторых сетевых конфигураций

#### MPEG-DASH (Dynamic Adaptive Streaming over HTTP)

MPEG-DASH является открытым стандартом для адаптивного стриминга, разработанным как альтернатива проприетарному HLS. Протокол предоставляет большую гибкость в выборе кодеков и форматов контейнеров.

```typescript
@Injectable()
export class DASHStreamingService {
  async generateMPD(
    stationId: string,
    adaptationSets: AdaptationSet[]
  ): Promise<string> {
    const mpd = `<?xml version="1.0" encoding="UTF-8"?>
<MPD xmlns="urn:mpeg:dash:schema:mpd:2011"
     type="dynamic"
     minimumUpdatePeriod="PT30S"
     suggestedPresentationDelay="PT10S"
     availabilityStartTime="${new Date().toISOString()}"
     publishTime="${new Date().toISOString()}"
     timeShiftBufferDepth="PT5M"
     profiles="urn:mpeg:dash:profile:isoff-live:2011">
  
  <Period start="PT0S">
${adaptationSets.map(set => this.generateAdaptationSet(set)).join('\n')}
  </Period>
</MPD>`;
    
    return mpd;
  }
  
  private generateAdaptationSet(adaptationSet: AdaptationSet): string {
    return `    <AdaptationSet mimeType="${adaptationSet.mimeType}" 
                    codecs="${adaptationSet.codecs}"
                    startWithSAP="1"
                    segmentAlignment="true">
${adaptationSet.representations.map(rep => this.generateRepresentation(rep)).join('\n')}
    </AdaptationSet>`;
  }
  
  private generateRepresentation(representation: Representation): string {
    return `      <Representation id="${representation.id}"
                      bandwidth="${representation.bandwidth}"
                      audioSamplingRate="${representation.sampleRate}">
        <SegmentTemplate timescale="1000"
                        duration="6000"
                        startNumber="1"
                        media="${representation.id}_$Number$.m4s"
                        initialization="${representation.id}_init.m4s"/>
      </Representation>`;
  }
  
  async createInitializationSegment(
    audioConfig: AudioConfiguration
  ): Promise<Buffer> {
    // Создание initialization segment для DASH
    const mp4box = new MP4Box();
    
    // Настройка аудиотрека
    const trackId = mp4box.addTrack({
      type: 'audio',
      timescale: audioConfig.sampleRate,
      samplerate: audioConfig.sampleRate,
      channel_count: audioConfig.channels,
      samplesize: 16,
      codec: audioConfig.codec,
    });
    
    // Генерация initialization segment
    const initSegment = mp4box.initializeSegmentation();
    return Buffer.from(initSegment);
  }
  
  async createMediaSegment(
    audioData: Buffer,
    segmentNumber: number,
    duration: number
  ): Promise<Buffer> {
    // Создание media segment для DASH
    const mp4box = new MP4Box();
    
    const samples = this.parseAudioSamples(audioData);
    
    samples.forEach((sample, index) => {
      mp4box.addSample(1, sample, {
        duration: duration / samples.length,
        dts: index * (duration / samples.length),
        cts: index * (duration / samples.length),
        is_sync: true,
      });
    });
    
    const mediaSegment = mp4box.flush();
    return Buffer.from(mediaSegment);
  }
  
  private parseAudioSamples(audioData: Buffer): ArrayBuffer[] {
    // Упрощенная реализация парсинга аудиосэмплов
    const sampleSize = 1024; // Размер сэмпла в байтах
    const samples: ArrayBuffer[] = [];
    
    for (let i = 0; i < audioData.length; i += sampleSize) {
      const sampleData = audioData.subarray(i, Math.min(i + sampleSize, audioData.length));
      samples.push(sampleData.buffer);
    }
    
    return samples;
  }
}

interface AdaptationSet {
  mimeType: string;
  codecs: string;
  representations: Representation[];
}

interface Representation {
  id: string;
  bandwidth: number;
  sampleRate: number;
}

interface AudioConfiguration {
  codec: string;
  sampleRate: number;
  channels: number;
  bitrate: number;
}
```

### Выбор транспортных протоколов

#### TCP vs UDP для аудиостриминга

**TCP (Transmission Control Protocol):**

TCP обеспечивает надежную доставку данных с гарантией порядка и целостности пакетов. Для онлайн радио TCP подходит для передачи метаданных, управляющей информации и в случаях, где надежность важнее скорости.

```typescript
@Injectable()
export class TCPStreamingService {
  private server: net.Server;
  private clients: Map<string, net.Socket> = new Map();
  
  startServer(port: number): void {
    this.server = net.createServer((socket) => {
      const clientId = `${socket.remoteAddress}:${socket.remotePort}`;
      this.clients.set(clientId, socket);
      
      console.log(`TCP client connected: ${clientId}`);
      
      // Настройка TCP опций для оптимизации
      socket.setNoDelay(true); // Отключение алгоритма Nagle
      socket.setKeepAlive(true, 30000); // Keep-alive каждые 30 секунд
      
      socket.on('data', (data) => {
        this.handleClientData(clientId, data);
      });
      
      socket.on('close', () => {
        this.clients.delete(clientId);
        console.log(`TCP client disconnected: ${clientId}`);
      });
      
      socket.on('error', (error) => {
        console.error(`TCP client error: ${error.message}`);
        this.clients.delete(clientId);
      });
    });
    
    this.server.listen(port, () => {
      console.log(`TCP streaming server listening on port ${port}`);
    });
  }
  
  broadcastAudio(audioData: Buffer): void {
    const header = this.createTCPHeader(audioData.length);
    const packet = Buffer.concat([header, audioData]);
    
    for (const [clientId, socket] of this.clients) {
      if (socket.writable) {
        socket.write(packet, (error) => {
          if (error) {
            console.error(`Failed to send data to ${clientId}: ${error.message}`);
            this.clients.delete(clientId);
          }
        });
      }
    }
  }
  
  private createTCPHeader(dataLength: number): Buffer {
    const header = Buffer.alloc(8);
    header.writeUInt32BE(dataLength, 0); // Длина данных
    header.writeUInt32BE(Date.now(), 4); // Временная метка
    return header;
  }
  
  private handleClientData(clientId: string, data: Buffer): void {
    // Обработка данных от клиента (например, запросы качества)
    try {
      const message = JSON.parse(data.toString());
      this.processClientMessage(clientId, message);
    } catch (error) {
      console.error(`Invalid message from client ${clientId}`);
    }
  }
  
  private processClientMessage(clientId: string, message: any): void {
    switch (message.type) {
      case 'quality-request':
        this.handleQualityRequest(clientId, message.quality);
        break;
      case 'metadata-request':
        this.sendMetadata(clientId);
        break;
    }
  }
}
```

### Метаданные и синхронизация

#### ICY Metadata Protocol

ICY протокол является стандартом для передачи метаданных в аудиопотоках интернет-радио. Он обеспечивает синхронизацию информации о треках с аудиопотоком.

```typescript
@Injectable()
export class ICYMetadataService {
  private readonly METADATA_INTERVAL = 16384; // Интервал между метаданными в байтах
  
  createICYResponse(headers: Record<string, string>): string {
    let response = 'ICY 200 OK\r\n';
    
    // Стандартные ICY заголовки
    response += `icy-notice1: This stream requires Winamp or compatible player\r\n`;
    response += `icy-notice2: Powered by Custom Radio Server\r\n`;
    response += `icy-name: ${headers['icy-name'] || 'Unknown Station'}\r\n`;
    response += `icy-genre: ${headers['icy-genre'] || 'Various'}\r\n`;
    response += `icy-url: ${headers['icy-url'] || 'http://localhost'}\r\n`;
    response += `icy-pub: ${headers['icy-pub'] || '1'}\r\n`;
    response += `icy-br: ${headers['icy-br'] || '128'}\r\n`;
    
    // Поддержка метаданных
    if (headers['icy-metadata'] === '1') {
      response += `icy-metaint: ${this.METADATA_INTERVAL}\r\n`;
    }
    
    response += 'Content-Type: audio/mpeg\r\n';
    response += 'Connection: close\r\n';
    response += '\r\n';
    
    return response;
  }
  
  injectMetadata(audioStream: Buffer, metadata: TrackMetadata): Buffer {
    if (!metadata.title && !metadata.artist) {
      return audioStream;
    }
    
    const metadataString = this.formatICYMetadata(metadata);
    const metadataBlock = this.createMetadataBlock(metadataString);
    
    // Разделение аудиопотока на чанки с метаданными
    const chunks: Buffer[] = [];
    let offset = 0;
    
    while (offset < audioStream.length) {
      const chunkSize = Math.min(this.METADATA_INTERVAL, audioStream.length - offset);
      const chunk = audioStream.subarray(offset, offset + chunkSize);
      
      chunks.push(chunk);
      
      // Добавление метаданных после каждого чанка (кроме последнего)
      if (offset + chunkSize < audioStream.length) {
        chunks.push(metadataBlock);
      }
      
      offset += chunkSize;
    }
    
    return Buffer.concat(chunks);
  }
  
  private formatICYMetadata(metadata: TrackMetadata): string {
    let metaString = '';
    
    if (metadata.title && metadata.artist) {
      metaString += `StreamTitle='${metadata.artist} - ${metadata.title}';`;
    } else if (metadata.title) {
      metaString += `StreamTitle='${metadata.title}';`;
    }
    
    if (metadata.url) {
      metaString += `StreamUrl='${metadata.url}';`;
    }
    
    return metaString;
  }
  
  private createMetadataBlock(metadataString: string): Buffer {
    const metadataBytes = Buffer.from(metadataString, 'utf8');
    const length = Math.ceil(metadataBytes.length / 16);
    const paddedLength = length * 16;
    
    const block = Buffer.alloc(paddedLength + 1);
    block[0] = length; // Длина блока в 16-байтовых единицах
    metadataBytes.copy(block, 1);
    
    // Заполнение оставшегося места нулями
    for (let i = metadataBytes.length + 1; i < block.length; i++) {
      block[i] = 0;
    }
    
    return block;
  }
  
  parseICYRequest(request: string): ICYRequest {
    const lines = request.split('\r\n');
    const requestLine = lines[0];
    const headers: Record<string, string> = {};
    
    // Парсинг заголовков
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i];
      if (line.includes(':')) {
        const [key, value] = line.split(':', 2);
        headers[key.trim().toLowerCase()] = value.trim();
      }
    }
    
    return {
      method: requestLine.split(' ')[0],
      path: requestLine.split(' ')[1],
      headers,
      supportsMetadata: headers['icy-metadata'] === '1',
      userAgent: headers['user-agent'] || '',
    };
  }
  
  // Синхронизация метаданных с аудиопотоком
  async synchronizeWithAudio(
    audioStream: Readable,
    metadataStream: Observable<TrackMetadata>
  ): Promise<Readable> {
    const synchronizedStream = new PassThrough();
    let currentMetadata: TrackMetadata | null = null;
    let bytesWritten = 0;
    
    // Подписка на обновления метаданных
    metadataStream.subscribe(metadata => {
      currentMetadata = metadata;
      console.log(`Metadata updated: ${metadata.artist} - ${metadata.title}`);
    });
    
    audioStream.on('data', (chunk: Buffer) => {
      if (currentMetadata && bytesWritten % this.METADATA_INTERVAL === 0 && bytesWritten > 0) {
        // Вставка метаданных
        const metadataBlock = this.createMetadataBlock(this.formatICYMetadata(currentMetadata));
        synchronizedStream.write(metadataBlock);
      }
      
      synchronizedStream.write(chunk);
      bytesWritten += chunk.length;
    });
    
    audioStream.on('end', () => {
      synchronizedStream.end();
    });
    
    return synchronizedStream;
  }
}

interface ICYRequest {
  method: string;
  path: string;
  headers: Record<string, string>;
  supportsMetadata: boolean;
  userAgent: string;
}

interface TrackMetadata {
  title?: string;
  artist?: string;
  album?: string;
  url?: string;
  duration?: number;
  artwork?: string;
}
```

Эта комплексная система протоколов и технологий обеспечивает надежную основу для создания высококачественного онлайн радио сервиса с поддержкой различных клиентов и сетевых условий.


## Масштабирование и производительность
### Стратегии кэширования

Эффективное кэширование является ключевым фактором производительности онлайн радио сервиса. Различные типы контента требуют специфических стратегий кэширования.

**Многоуровневое кэширование:**

```typescript
@Injectable()
export class MultiLayerCachingService {
  private l1Cache: Map<string, CacheEntry> = new Map(); // Память
  private l2Cache: Redis; // Redis
  private l3Cache: FileSystemCache; // Файловая система
  private cdnCache: CDNCache; // CDN кэш
  
  constructor() {
    this.l2Cache = new Redis(process.env.REDIS_URL);
    this.l3Cache = new FileSystemCache('/var/cache/radio');
    this.cdnCache = new CDNCache();
  }
  
  async get(key: string, contentType: ContentType): Promise<Buffer | null> {
    // L1 Cache (Память) - самый быстрый
    const l1Result = this.l1Cache.get(key);
    if (l1Result && !this.isExpired(l1Result)) {
      this.updateAccessStats(key, 'L1_HIT');
      return l1Result.data;
    }
    
    // L2 Cache (Redis) - быстрый, распределенный
    const l2Result = await this.l2Cache.get(key);
    if (l2Result) {
      const data = Buffer.from(l2Result, 'base64');
      
      // Обратное заполнение L1 кэша
      this.l1Cache.set(key, {
        data,
        timestamp: Date.now(),
        ttl: this.getTTL(contentType),
        accessCount: 1,
      });
      
      this.updateAccessStats(key, 'L2_HIT');
      return data;
    }
    
    // L3 Cache (Файловая система) - медленнее, но большой объем
    const l3Result = await this.l3Cache.get(key);
    if (l3Result) {
      // Обратное заполнение верхних уровней
      await this.populateUpperCaches(key, l3Result, contentType);
      
      this.updateAccessStats(key, 'L3_HIT');
      return l3Result;
    }
    
    // CDN Cache - для статического контента
    if (contentType === ContentType.STATIC_AUDIO) {
      const cdnResult = await this.cdnCache.get(key);
      if (cdnResult) {
        // Заполнение всех уровней кэша
        await this.populateAllCaches(key, cdnResult, contentType);
        
        this.updateAccessStats(key, 'CDN_HIT');
        return cdnResult;
      }
    }
    
    this.updateAccessStats(key, 'CACHE_MISS');
    return null;
  }
  
  async set(key: string, data: Buffer, contentType: ContentType): Promise<void> {
    const ttl = this.getTTL(contentType);
    const cacheEntry: CacheEntry = {
      data,
      timestamp: Date.now(),
      ttl,
      accessCount: 0,
    };
    
    // Параллельное заполнение всех уровней кэша
    const cachePromises: Promise<void>[] = [];
    
    // L1 Cache (если размер позволяет)
    if (data.length <= this.getL1MaxSize()) {
      this.l1Cache.set(key, cacheEntry);
    }
    
    // L2 Cache
    cachePromises.push(
      this.l2Cache.setex(key, Math.floor(ttl / 1000), data.toString('base64'))
    );
    
    // L3 Cache (для больших файлов)
    if (data.length >= this.getL3MinSize()) {
      cachePromises.push(this.l3Cache.set(key, data, ttl));
    }
    
    // CDN Cache (для статического контента)
    if (contentType === ContentType.STATIC_AUDIO) {
      cachePromises.push(this.cdnCache.set(key, data, ttl));
    }
    
    await Promise.all(cachePromises);
  }
  
  private async populateUpperCaches(key: string, data: Buffer, contentType: ContentType): Promise<void> {
    const ttl = this.getTTL(contentType);
    
    // L1 Cache
    if (data.length <= this.getL1MaxSize()) {
      this.l1Cache.set(key, {
        data,
        timestamp: Date.now(),
        ttl,
        accessCount: 1,
      });
    }
    
    // L2 Cache
    await this.l2Cache.setex(key, Math.floor(ttl / 1000), data.toString('base64'));
  }
  
  private getTTL(contentType: ContentType): number {
    const ttlMap = {
      [ContentType.LIVE_STREAM]: 30 * 1000, // 30 секунд
      [ContentType.STATIC_AUDIO]: 7 * 24 * 60 * 60 * 1000, // 7 дней
      [ContentType.METADATA]: 5 * 60 * 1000, // 5 минут
      [ContentType.PLAYLIST]: 10 * 60 * 1000, // 10 минут
      [ContentType.ADVERTISEMENT]: 24 * 60 * 60 * 1000, // 24 часа
    };
    
    return ttlMap[contentType] || 60 * 60 * 1000; // По умолчанию 1 час
  }
  
  // Интеллектуальная очистка кэша на основе LRU и популярности
  async intelligentEviction(): Promise<void> {
    const l1Usage = this.getL1Usage();
    
    if (l1Usage > 0.85) { // 85% заполнения
      const candidates = Array.from(this.l1Cache.entries())
        .map(([key, entry]) => ({
          key,
          entry,
          score: this.calculateEvictionScore(entry),
        }))
        .sort((a, b) => a.score - b.score); // Сортировка по возрастанию (худшие первыми)
      
      // Удаление 20% наименее ценных записей
      const evictionCount = Math.floor(candidates.length * 0.2);
      for (let i = 0; i < evictionCount; i++) {
        this.l1Cache.delete(candidates[i].key);
      }
    }
  }
  
  private calculateEvictionScore(entry: CacheEntry): number {
    const age = Date.now() - entry.timestamp;
    const ageScore = age / entry.ttl; // Чем старше, тем хуже
    const popularityScore = 1 / (entry.accessCount + 1); // Чем популярнее, тем лучше
    
    return ageScore + popularityScore;
  }
}

enum ContentType {
  LIVE_STREAM = 'live_stream',
  STATIC_AUDIO = 'static_audio',
  METADATA = 'metadata',
  PLAYLIST = 'playlist',
  ADVERTISEMENT = 'advertisement',
}

interface CacheEntry {
  data: Buffer;
  timestamp: number;
  ttl: number;
  accessCount: number;
}
```

### Мониторинг производительности

Комплексный мониторинг обеспечивает раннее обнаружение проблем и автоматическую оптимизацию:

```typescript
@Injectable()
export class PerformanceMonitoringService {
  private metrics = new Map<string, PerformanceMetrics>();
  private alertThresholds = {
    latency: 200, // миллисекунды
    bufferRatio: 0.1, // 10% буферизации
    errorRate: 0.05, // 5% ошибок
    connectionDropRate: 0.02, // 2% обрывов соединения
    cpuUtilization: 0.8, // 80% CPU
    memoryUtilization: 0.85, // 85% памяти
  };
  
  async startRealTimeMonitoring(): Promise<void> {
    // Мониторинг каждые 10 секунд
    setInterval(async () => {
      await this.collectAndAnalyzeMetrics();
    }, 10000);
    
    // Глубокий анализ каждые 5 минут
    setInterval(async () => {
      await this.performDeepAnalysis();
    }, 5 * 60 * 1000);
  }
  
  private async collectAndAnalyzeMetrics(): Promise<void> {
    const stations = await this.getActiveStations();
    
    for (const station of stations) {
      const metrics = await this.collectStationMetrics(station.id);
      this.metrics.set(station.id, metrics);
      
      // Проверка пороговых значений
      const alerts = this.checkThresholds(station.id, metrics);
      if (alerts.length > 0) {
        await this.handleAlerts(station.id, alerts);
      }
      
      // Автоматическая оптимизация
      await this.autoOptimize(station.id, metrics);
    }
  }
  
  private async collectStationMetrics(stationId: string): Promise<PerformanceMetrics> {
    const [
      systemMetrics,
      networkMetrics,
      audioMetrics,
      cacheMetrics,
      userMetrics
    ] = await Promise.all([
      this.collectSystemMetrics(),
      this.collectNetworkMetrics(stationId),
      this.collectAudioMetrics(stationId),
      this.collectCacheMetrics(stationId),
      this.collectUserMetrics(stationId),
    ]);
    
    return {
      timestamp: Date.now(),
      stationId,
      system: systemMetrics,
      network: networkMetrics,
      audio: audioMetrics,
      cache: cacheMetrics,
      user: userMetrics,
      overallHealth: this.calculateOverallHealth(systemMetrics, networkMetrics, audioMetrics),
    };
  }
  
  private async collectSystemMetrics(): Promise<SystemMetrics> {
    const [cpuUsage, memoryUsage, diskUsage] = await Promise.all([
      this.getCPUUsage(),
      this.getMemoryUsage(),
      this.getDiskUsage(),
    ]);
    
    return {
      cpuUtilization: cpuUsage.percent / 100,
      memoryUtilization: memoryUsage.used / memoryUsage.total,
      diskUtilization: diskUsage.used / diskUsage.total,
      loadAverage: cpuUsage.loadAverage,
      uptime: process.uptime(),
    };
  }
  
  private async collectNetworkMetrics(stationId: string): Promise<NetworkMetrics> {
    const connections = await this.getActiveConnections(stationId);
    const bandwidth = await this.getBandwidthUsage(stationId);
    
    let totalLatency = 0;
    let connectionErrors = 0;
    
    for (const connection of connections) {
      const latency = await this.measureConnectionLatency(connection.id);
      totalLatency += latency;
      
      if (connection.hasErrors) {
        connectionErrors++;
      }
    }
    
    return {
      activeConnections: connections.length,
      averageLatency: connections.length > 0 ? totalLatency / connections.length : 0,
      bandwidthUsage: bandwidth.current,
      bandwidthCapacity: bandwidth.capacity,
      errorRate: connections.length > 0 ? connectionErrors / connections.length : 0,
      packetsLost: await this.getPacketLossRate(stationId),
    };
  }
  
  private async collectAudioMetrics(stationId: string): Promise<AudioMetrics> {
    const audioStream = await this.getAudioStreamInfo(stationId);
    
    return {
      bitrate: audioStream.bitrate,
      sampleRate: audioStream.sampleRate,
      channels: audioStream.channels,
      codec: audioStream.codec,
      bufferHealth: await this.getBufferHealth(stationId),
      dropouts: await this.getAudioDropouts(stationId),
      qualityScore: await this.calculateAudioQuality(audioStream),
    };
  }
  
  private checkThresholds(stationId: string, metrics: PerformanceMetrics): Alert[] {
    const alerts: Alert[] = [];
    
    // Проверка системных метрик
    if (metrics.system.cpuUtilization > this.alertThresholds.cpuUtilization) {
      alerts.push({
        type: 'HIGH_CPU',
        severity: 'WARNING',
        message: `High CPU utilization: ${(metrics.system.cpuUtilization * 100).toFixed(1)}%`,
        value: metrics.system.cpuUtilization,
        threshold: this.alertThresholds.cpuUtilization,
      });
    }
    
    if (metrics.system.memoryUtilization > this.alertThresholds.memoryUtilization) {
      alerts.push({
        type: 'HIGH_MEMORY',
        severity: 'CRITICAL',
        message: `High memory utilization: ${(metrics.system.memoryUtilization * 100).toFixed(1)}%`,
        value: metrics.system.memoryUtilization,
        threshold: this.alertThresholds.memoryUtilization,
      });
    }
    
    // Проверка сетевых метрик
    if (metrics.network.averageLatency > this.alertThresholds.latency) {
      alerts.push({
        type: 'HIGH_LATENCY',
        severity: 'WARNING',
        message: `High network latency: ${metrics.network.averageLatency.toFixed(0)}ms`,
        value: metrics.network.averageLatency,
        threshold: this.alertThresholds.latency,
      });
    }
    
    if (metrics.network.errorRate > this.alertThresholds.errorRate) {
      alerts.push({
        type: 'HIGH_ERROR_RATE',
        severity: 'CRITICAL',
        message: `High error rate: ${(metrics.network.errorRate * 100).toFixed(1)}%`,
        value: metrics.network.errorRate,
        threshold: this.alertThresholds.errorRate,
      });
    }
    
    return alerts;
  }
  
  private async autoOptimize(stationId: string, metrics: PerformanceMetrics): Promise<void> {
    // Автоматическая оптимизация на основе метрик
    
    // Оптимизация качества аудио при высокой нагрузке
    if (metrics.system.cpuUtilization > 0.7 || metrics.network.errorRate > 0.03) {
      await this.optimizeAudioQuality(stationId, 'reduce');
    }
    
    // Масштабирование при высокой нагрузке
    if (metrics.user.activeListeners > 1000 && metrics.system.cpuUtilization > 0.6) {
      await this.triggerAutoScaling(stationId, 'scale_up');
    }
    
    // Очистка кэша при высоком использовании памяти
    if (metrics.system.memoryUtilization > 0.8) {
      await this.optimizeCacheUsage(stationId);
    }
    
    // Переключение CDN при проблемах с сетью
    if (metrics.network.averageLatency > 300 || metrics.network.errorRate > 0.05) {
      await this.optimizeContentDelivery(stationId);
    }
  }
  
  private async optimizeAudioQuality(stationId: string, action: 'reduce' | 'increase'): Promise<void> {
    const currentSettings = await this.getAudioSettings(stationId);
    
    if (action === 'reduce') {
      const newBitrate = Math.max(64, currentSettings.bitrate * 0.8);
      await this.updateAudioSettings(stationId, { bitrate: newBitrate });
      console.log(`Reduced bitrate for station ${stationId} to ${newBitrate}kbps`);
    } else {
      const newBitrate = Math.min(320, currentSettings.bitrate * 1.2);
      await this.updateAudioSettings(stationId, { bitrate: newBitrate });
      console.log(`Increased bitrate for station ${stationId} to ${newBitrate}kbps`);
    }
  }
  
  private async triggerAutoScaling(stationId: string, action: 'scale_up' | 'scale_down'): Promise<void> {
    if (action === 'scale_up') {
      await this.scaleUpInfrastructure(stationId);
      console.log(`Scaling up infrastructure for station ${stationId}`);
    } else {
      await this.scaleDownInfrastructure(stationId);
      console.log(`Scaling down infrastructure for station ${stationId}`);
    }
  }
}

interface PerformanceMetrics {
  timestamp: number;
  stationId: string;
  system: SystemMetrics;
  network: NetworkMetrics;
  audio: AudioMetrics;
  cache: CacheMetrics;
  user: UserMetrics;
  overallHealth: number;
}

interface SystemMetrics {
  cpuUtilization: number;
  memoryUtilization: number;
  diskUtilization: number;
  loadAverage: number;
  uptime: number;
}

interface NetworkMetrics {
  activeConnections: number;
  averageLatency: number;
  bandwidthUsage: number;
  bandwidthCapacity: number;
  errorRate: number;
  packetsLost: number;
}

interface AudioMetrics {
  bitrate: number;
  sampleRate: number;
  channels: number;
  codec: string;
  bufferHealth: number;
  dropouts: number;
  qualityScore: number;
}

interface Alert {
  type: string;
  severity: 'INFO' | 'WARNING' | 'CRITICAL';
  message: string;
  value: number;
  threshold: number;
}
```

Эта комплексная система масштабирования и мониторинга обеспечивает высокую производительность и надежность онлайн радио сервиса, автоматически адаптируясь к изменяющимся условиям нагрузки и сетевым условиям.


## Заключение и рекомендации

### Ключевые принципы разработки онлайн радио

Создание высококачественного онлайн радио сервиса на базе NextJS и NestJS требует комплексного подхода к архитектуре, производительности и пользовательскому опыту. На основе проведенного исследования можно выделить следующие ключевые принципы:

**1. Модульная архитектура**

Разделение системы на независимые модули обеспечивает масштабируемость и упрощает поддержку. Frontend должен быть организован по компонентному принципу с четким разделением ответственности между слоями представления, бизнес-логики и управления состоянием. Backend следует структурировать как набор микросервисов, каждый из которых отвечает за конкретную область функциональности.

**2. Производительность как приоритет**

Онлайн радио предъявляет высокие требования к производительности и низкой задержке. Критически важно:
- Использовать эффективные алгоритмы буферизации
- Реализовать многоуровневое кэширование
- Оптимизировать сетевые протоколы для минимальной задержки
- Применять CDN для глобального распространения контента

**3. Адаптивность и отказоустойчивость**

Система должна автоматически адаптироваться к изменяющимся условиям:
- Адаптивное качество стрима в зависимости от скорости соединения
- Автоматическое переподключение при сбоях
- Балансировка нагрузки между серверами
- Graceful degradation при высокой нагрузке

**4. Real-time коммуникация**

WebSocket соединения обеспечивают двунаправленную коммуникацию для:
- Синхронизации метаданных в реальном времени
- Интерактивных функций (чат, голосования)
- Мониторинга качества соединения
- Push-уведомлений о событиях

### Рекомендуемый технологический стек

**Frontend (NextJS):**
```typescript
// Рекомендуемые зависимости
{
  "dependencies": {
    "next": "^14.0.0",
    "react": "^18.0.0",
    "zustand": "^4.4.0", // Управление состоянием
    "socket.io-client": "^4.7.0", // WebSocket клиент
    "hls.js": "^1.4.0", // HLS плеер
    "web-audio-api": "^0.2.2", // Аудио обработка
    "@tanstack/react-query": "^4.0.0", // Кэширование API запросов
    "framer-motion": "^10.0.0" // Анимации
  },
  "devDependencies": {
    "typescript": "^5.0.0",
    "@types/node": "^20.0.0",
    "eslint": "^8.0.0",
    "tailwindcss": "^3.0.0"
  }
}
```

**Backend (NestJS):**
```typescript
// Рекомендуемые зависимости
{
  "dependencies": {
    "@nestjs/core": "^10.0.0",
    "@nestjs/common": "^10.0.0",
    "@nestjs/websockets": "^10.0.0",
    "@nestjs/microservices": "^10.0.0",
    "socket.io": "^4.7.0",
    "redis": "^4.6.0",
    "ioredis": "^5.3.0",
    "fluent-ffmpeg": "^2.1.0",
    "music-metadata": "^7.14.0",
    "@nestjs/bull": "^10.0.0", // Очереди задач
    "@nestjs/schedule": "^4.0.0" // Планировщик задач
  },
  "devDependencies": {
    "typescript": "^5.0.0",
    "@types/node": "^20.0.0",
    "jest": "^29.0.0",
    "@nestjs/testing": "^10.0.0"
  }
}
```

### Архитектурные паттерны

**1. Event-Driven Architecture**

Использование событийной архитектуры для слабой связанности компонентов:

```typescript
// Пример событийной системы
@Injectable()
export class EventBus {
  private eventEmitter = new EventEmitter();
  
  emit(event: string, data: any): void {
    this.eventEmitter.emit(event, data);
  }
  
  on(event: string, handler: (data: any) => void): void {
    this.eventEmitter.on(event, handler);
  }
}

// Использование
@Injectable()
export class AudioStreamingService {
  constructor(private eventBus: EventBus) {
    this.eventBus.on('track.changed', this.handleTrackChange.bind(this));
  }
  
  private handleTrackChange(trackData: any): void {
    // Обработка смены трека
    this.updateStreamMetadata(trackData);
  }
}
```

**2. CQRS (Command Query Responsibility Segregation)**

Разделение команд и запросов для оптимизации производительности:

```typescript
// Команды для изменения состояния
export class PlayTrackCommand {
  constructor(
    public readonly stationId: string,
    public readonly trackId: string
  ) {}
}

@CommandHandler(PlayTrackCommand)
export class PlayTrackHandler implements ICommandHandler<PlayTrackCommand> {
  async execute(command: PlayTrackCommand): Promise<void> {
    // Логика воспроизведения трека
  }
}

// Запросы для получения данных
export class GetCurrentTrackQuery {
  constructor(public readonly stationId: string) {}
}

@QueryHandler(GetCurrentTrackQuery)
export class GetCurrentTrackHandler implements IQueryHandler<GetCurrentTrackQuery> {
  async execute(query: GetCurrentTrackQuery): Promise<Track> {
    // Логика получения текущего трека
    return await this.trackRepository.getCurrentTrack(query.stationId);
  }
}
```

### Оптимизация производительности

**1. Lazy Loading и Code Splitting**

```typescript
// Динамический импорт компонентов
const AudioPlayer = dynamic(() => import('../components/AudioPlayer'), {
  loading: () => <AudioPlayerSkeleton />,
  ssr: false, // Отключение SSR для аудиоплеера
});

// Code splitting по маршрутам
const StationPage = dynamic(() => import('../pages/station/[id]'));
```

**2. Мемоизация и оптимизация ререндеров**

```typescript
// Мемоизация компонентов
const TrackInfo = React.memo(({ track }: { track: Track }) => {
  return (
    <div>
      <h3>{track.title}</h3>
      <p>{track.artist}</p>
    </div>
  );
});

// Мемоизация селекторов
const selectCurrentTrack = useMemo(
  () => (state: AudioState) => state.currentTrack,
  []
);
```

**3. Виртуализация больших списков**

```typescript
import { FixedSizeList as List } from 'react-window';

const PlaylistVirtualized = ({ tracks }: { tracks: Track[] }) => {
  const Row = ({ index, style }: { index: number; style: any }) => (
    <div style={style}>
      <TrackItem track={tracks[index]} />
    </div>
  );

  return (
    <List
      height={600}
      itemCount={tracks.length}
      itemSize={60}
      width="100%"
    >
      {Row}
    </List>
  );
};
```

### Безопасность и защита

**1. Аутентификация и авторизация**

```typescript
// JWT стратегия
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor() {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_SECRET,
    });
  }

  async validate(payload: any) {
    return { userId: payload.sub, username: payload.username };
  }
}

// Rate limiting
@UseGuards(ThrottlerGuard)
@Throttle(10, 60) // 10 запросов в минуту
@Controller('api/stream')
export class StreamController {
  // Контроллер методы
}
```

**2. Защита от DDoS и злоупотреблений**

```typescript
@Injectable()
export class DDoSProtectionService {
  private requestCounts = new Map<string, number>();
  private blockedIPs = new Set<string>();
  
  isBlocked(ip: string): boolean {
    return this.blockedIPs.has(ip);
  }
  
  recordRequest(ip: string): boolean {
    const count = this.requestCounts.get(ip) || 0;
    const newCount = count + 1;
    
    this.requestCounts.set(ip, newCount);
    
    // Блокировка при превышении лимита
    if (newCount > 100) { // 100 запросов в минуту
      this.blockedIPs.add(ip);
      return false;
    }
    
    return true;
  }
}
```

### Мониторинг и логирование

**1. Структурированное логирование**

```typescript
import { Logger } from '@nestjs/common';

@Injectable()
export class AudioStreamingService {
  private readonly logger = new Logger(AudioStreamingService.name);
  
  async startStream(stationId: string): Promise<void> {
    this.logger.log({
      action: 'stream_start',
      stationId,
      timestamp: new Date().toISOString(),
      metadata: { bitrate: 128, format: 'mp3' }
    });
  }
}
```

**2. Метрики и аналитика**

```typescript
@Injectable()
export class MetricsService {
  private prometheus = require('prom-client');
  
  private streamConnections = new this.prometheus.Gauge({
    name: 'radio_stream_connections',
    help: 'Number of active stream connections',
    labelNames: ['station_id']
  });
  
  recordConnection(stationId: string): void {
    this.streamConnections.inc({ station_id: stationId });
  }
  
  recordDisconnection(stationId: string): void {
    this.streamConnections.dec({ station_id: stationId });
  }
}
```

### Развертывание и DevOps

**1. Контейнеризация**

```dockerfile
# Dockerfile для NextJS
FROM node:18-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npm run build

FROM node:18-alpine AS runner
WORKDIR /app
COPY --from=builder /app/next.config.js ./
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./package.json

EXPOSE 3000
CMD ["npm", "start"]
```

**2. Kubernetes конфигурация**

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: radio-frontend
spec:
  replicas: 3
  selector:
    matchLabels:
      app: radio-frontend
  template:
    metadata:
      labels:
        app: radio-frontend
    spec:
      containers:
      - name: frontend
        image: radio-frontend:latest
        ports:
        - containerPort: 3000
        env:
        - name: API_BASE_URL
          value: "http://radio-backend:3001"
        resources:
          requests:
            memory: "256Mi"
            cpu: "250m"
          limits:
            memory: "512Mi"
            cpu: "500m"
```

### Заключительные рекомендации

1. **Начинайте с MVP**: Реализуйте базовую функциональность и постепенно добавляйте сложные возможности
2. **Тестируйте производительность**: Регулярно проводите нагрузочное тестирование
3. **Мониторьте метрики**: Внедрите комплексную систему мониторинга с первого дня
4. **Планируйте масштабирование**: Архитектура должна поддерживать горизонтальное масштабирование
5. **Документируйте API**: Используйте OpenAPI/Swagger для документирования
6. **Автоматизируйте развертывание**: Настройте CI/CD пайплайны для автоматического развертывания
7. **Резервное копирование**: Регулярно создавайте резервные копии данных и конфигураций

Создание онлайн радио сервиса - это сложная техническая задача, требующая глубокого понимания аудиотехнологий, сетевых протоколов и современных веб-технологий. Следование изложенным в данном руководстве принципам и рекомендациям поможет создать надежный, масштабируемый и высокопроизводительный сервис, способный конкурировать с ведущими платформами в индустрии онлайн радио.

