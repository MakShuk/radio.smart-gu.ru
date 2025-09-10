## Фронтенд: работа с LL‑HLS мастер‑плейлистом

В бэкенде доступен публичный эндпоинт:

- GET `/hls/master.m3u8` — мастер‑плейлист с представлениями 64/128/192 kbps (AAC), Content‑Type: `application/vnd.apple.mpegurl`, `Cache-Control: no-store`.

### Как подключиться на фронтенде

- Safari (iOS/macOS) поддерживает HLS нативно. Можно указать `src` на `.m3u8` для `<audio>`.
- В остальных браузерах используйте `hls.js`.

#### Вариант 1: Нативный HLS (Safari)

```tsx
<audio controls src="/hls/master.m3u8" preload="auto" />
```

#### Вариант 2: hls.js (Chrome/Firefox/Edge)

```tsx
import Hls from 'hls.js';
import { useEffect, useRef } from 'react';

export function HlsAudioPlayer() {
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (audio.canPlayType('application/vnd.apple.mpegurl')) {
      audio.src = '/hls/master.m3u8';
      return;
    }

    if (Hls.isSupported()) {
      const hls = new Hls({
        lowLatencyMode: true,
        backBufferLength: 30,
        progressive: true,
      });
      hls.loadSource('/hls/master.m3u8');
      hls.attachMedia(audio);

      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        audio.play().catch(() => {});
      });

      return () => hls.destroy();
    }
  }, []);

  return <audio ref={audioRef} controls preload="auto" />;
}
```

### Интеграция с существующим AudioContext

Пример, как использовать ваш `AudioProvider`:

```tsx
import { useEffect } from 'react';
import { useAudioContext } from '@/contexts/AudioContext';

export function PlayRadioButton() {
  const { setSource, play } = useAudioContext();

  useEffect(() => {
    setSource({ url: '/hls/master.m3u8', mimeType: 'application/vnd.apple.mpegurl', title: 'AI‑Radio' });
  }, [setSource]);

  return (
    <button onClick={() => play()}>
      ▶️ Играть
    </button>
  );
}
```

Если используете `hls.js`, не задавайте `src` напрямую. Вместо этого подключайте hls к элементу:

```tsx
import Hls from 'hls.js';
import { useEffect } from 'react';
import { useAudioContext } from '@/contexts/AudioContext';

export function UseHlsWithContext() {
  const { audioElementRef } = useAudioContext();

  useEffect(() => {
    const audio = audioElementRef.current;
    if (!audio) return;

    if (audio.canPlayType('application/vnd.apple.mpegurl')) {
      audio.src = '/hls/master.m3u8';
      return;
    }

    if (Hls.isSupported()) {
      const hls = new Hls({ lowLatencyMode: true });
      hls.loadSource('/hls/master.m3u8');
      hls.attachMedia(audio);
      return () => hls.destroy();
    }
  }, [audioElementRef]);

  return null;
}
```

### Настройки окружения

В `frontend/config/env.config.ts` уже задан `API_BASE_URL`. Если фронт и бэк работают на одном домене через прокси, используйте относительный путь `/hls/master.m3u8`.

Если требуется абсолютный путь, укажите `NEXT_PUBLIC_API_URL` и обращайтесь к `${NEXT_PUBLIC_API_URL}/hls/master.m3u8`.

### Полезные заголовки/кеширование

- Мастер‑плейлист отдаётся с `Cache-Control: no-store` — браузер всегда запрашивает актуальную версию.
- Воспроизведение LL‑HLS требует частых обновлений плейлиста/сегментов — не блокируйте `Range`/`CORS` на CDN/прокси.

### Проверка

1. Откройте `/api` (Swagger) и убедитесь, что есть тег `HLS` и эндпоинт `GET /hls/master.m3u8`.
2. В браузере откройте `http://localhost:5686/hls/master.m3u8` и проверьте, что текст M3U8 возвращается.
3. Подключите один из вариантов плеера выше.


