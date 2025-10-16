# План Backend (MVP) для AI‑Радио

В этом документе зафиксирован детальный план реализации серверной части (Backend) для AI‑Радио на NestJS. План основан на анализе следующих материалов: `Техническое руководство по созданию онлайн радио на NextJS и NestJS.md`, `AI‑Радио - Техническая реализация.md`, `AI‑Радио - Вопросы по выбору технологий.md`.

## Таблица задач


| № | Задача                                                                                             | Статус       | Комментарий                                                                                                                     | Запрос                                                                                                                                                                   |
| ---- | ---------------------------------------------------------------------------------------------------------- | -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1  | Инициализировать монолит NestJS (структура, базовые модули) | Выполнено | Каркас проекта, базовые зависимости, конфиг                                                           | `backend.md.md выполни задачу в проекте [1] Инициализация NestJS монолита, после обнови Таблицу задач`        |
| 2  | Настроить конфигурацию окружений и валидацию env                 | ВЫполнено | Конфиг‑модуль, schema валидации, секреты                                                                      | `backend.md.md выполни задачу в проекте [2] Конфиг и валидация .env, после обнови Таблицу задач`                   |
| 3  | Реализовать LL‑HLS мастер‑плейлист (AAC, 64/128/192)                          | Выполнено | Эндпоинт GET`/hls/master.m3u8`, модуль `HlsModule`, Swagger тег `HLS`                                                     | `backend.md.md выполни задачу в проекте [3] LL-HLS мастер плейлист, после обнови Таблицу задач`                      |
| 4  | Реализовать LL‑HLS медиа‑плейлисты и partial segments                        | Выполнено | Эндпоинт GET`/hls/:br/index.m3u8`, генерация `#EXT-X-PART`/`#EXT-X-PRELOAD-HINT`                                          | `backend.md.md выполни задачу в проекте [4] LL-HLS медиа плейлисты и partials, после обнови Таблицу задач`          |
| 5  | Интегрировать ffmpeg для он‑лайн сегментации (AAC)                     | Выполнено | ffmpeg HLS fMP4 (CMAF) сегментация 1с; TranscodeModule; init/seg эндпоинты                                            | `backend.md.md выполни задачу в проекте [5] Интеграция ffmpeg для сегментации, после обнови Таблицу задач` |
| 6  | Организовать поставщик аудиоисточника (файлы/поток)         | Выполнено | MVP: без плейлиста; используется`audio/input.mp3` (или `AUDIO_SOURCE`), `TranscodeService` с `-stream_loop -1` | `backend.md.md выполни задачу в проекте [6] Поставщик источника аудио, после обнови Таблицу задач`          |
| 7  | Модуль метаданных и ID3 timed metadata в HLS                                           | Ожидает     | Добавлены`MetadataModule/Service`, `PROGRAM-DATE-TIME` и `EXT-X-DATERANGE` в media‑плейлист                            | `backend.md.md выполни задачу в проекте [7] Метаданные и ID3 Timed Metadata, после обнови Таблицу задач`                |
| 8  | API для текущего трека/плейлиста/слушателей                           | Ожидает     | SSR/Frontend используют эти эндпоинты                                                                                | `backend.md.md выполни задачу в проекте [8] API треки/плейлист/слушатели, после обнови Таблицу задач`        |
| 9  | Многоуровневое кэширование (L1 memory, Redis, FS)                               | Ожидает     | Плейлисты/сегменты, TTL и прогрев                                                                                 | `backend.md.md выполни задачу в проекте [9] Кэширование L1/L2/L3, после обнови Таблицу задач`                           |
| 10 | Интеграция с CDN (заголовки, пути, кэш‑политики)                     | Ожидает     | Правильные Cache‑Control/Surrogate‑Control                                                                                     | `backend.md.md выполни задачу в проекте [10] CDN интеграция и заголовки, после обнови Таблицу задач`           |
| 11 | Эндпоинты HLS: master, index, init, segment                                                     | Выполнено   | /hls/master.m3u8, /hls/:br/index.m3u8, m4s                                                                                                 | `backend.md.md выполни задачу в проекте [11] Эндпоинты HLS, после обнови Таблицу задач`                                   |
| 12 | Fallback прогрессивный MP3 с Range                                                         | Ожидает     | Совместимость плееров, резервный канал                                                                   | `backend.md.md выполни задачу в проекте [12] Progressive MP3 + Range, после обнови Таблицу задач`                                  |
| 13 | Безопасность: JWT для админ‑API, Throttler, CORS                                    | Ожидает     | Админ‑операции закрыты, публичный HLS ограничен                                                     | `backend.md.md выполни задачу в проекте [13] Безопасность и лимиты, после обнови Таблицу задач`                 |
| 14 | Структурные логи и трассировки                                                | Ожидает     | JSON логи, корреляция запросов                                                                                       | `backend.md.md выполни задачу в проекте [14] Структурные логи, после обнови Таблицу задач`                          |
| 15 | Метрики Prometheus (сегменты, ошибки, задержки)                             | Ожидает     | Дашборды Grafana, алерты порогов                                                                                      | `backend.md.md выполни задачу в проекте [15] Метрики Prometheus, после обнови Таблицу задач`                                |
| 16 | Надежность ffmpeg (watchdog/перезапуск, backoff)                                     | Ожидает     | Автовосстановление конвейера                                                                                    | `backend.md.md выполни задачу в проекте [16] Watchdog ffmpeg, после обнови Таблицу задач`                                          |
| 17 | Docker/Compose для локального запуска (Redis)                                        | Ожидает     | Сборка образа, готовность к деплою                                                                            | `backend.md.md выполни задачу в проекте [17] Docker и Compose, после обнови Таблицу задач`                                        |
| 18 | Тесты: e2e HLS smoke, нагрузочные сценарии                                       | Ожидает     | k6/Gatling, профиль задержек                                                                                                | `backend.md.md выполни задачу в проекте [18] Тесты e2e и нагрузка, после обнови Таблицу задач`                       |
| 19 | Документация OpenAPI для админ‑API                                                  | Ожидает     | Спецификация и примеры                                                                                                 | `backend.md.md выполни задачу в проекте [19] OpenAPI админ API, после обнови Таблицу задач`                                   |
| 20 | План пост‑MVP: микросервисы и WebSocket (опц.)                                  | Ожидает     | Выделение стриминга/метаданных                                                                                 | `backend.md.md выполни задачу в проекте [20] План пост-MVP, после обнови Таблицу задач`                                    |

---

## 1. Цели и рамки MVP Backend

- Минимальная задержка и стабильность потока: LL‑HLS (Low‑Latency HLS) с сегментами fMP4 (CMAF), целевая задержка ~2–4 с.
- Совместимость: AAC в HLS для широкой поддержки; fallback прогрессивный MP3 с HTTP Range.
- Адаптивность: 3 профиля качества 64/128/192 kbps, клиент выбирает через hls.js.
- Надежность: автоперезапуск конвейера ffmpeg, экспоненциальный бэкофф.
- Операционная готовность: кэширование, метрики, логи, базовая безопасность.

## 2. Архитектура и модули NestJS

- AppModule: композиция модулей, конфиг, глобальные фильтры/интерцепторы/гварды.
- ConfigModule: загрузка `.env`, schema‑валидация, маппинг в типизированный конфиг.
- HlsModule: генерация master/media плейлистов, выдача init/segment (m4s), заголовки.
- TranscodeModule: управление процессами ffmpeg, профилями (64/128/192), watchdog.
- SourceModule: абстракция поставщиков (файлы каталога, внешний поток), очередь треков.
- MetadataModule: парсинг ID3, текущее состояние трека, timed metadata для HLS.
- CacheModule: L1 (в памяти), L2 (Redis), L3 (файловая система для сегментов).
- MetricsModule: Prometheus коллекторы и эндпоинт `/metrics`.
- SecurityModule: JWT для админ‑API, Throttler, CORS, базовые политики.
- AdminModule: CRUD плейлистов/расписаний, управление станциями (MVP минимум).

Схема потока: Source → Transcode(ffmpeg) → Segmenter/Packager → Cache/FS → HTTP(HLS) → CDN → Клиент.

## 3. Эндпоинты и контракты

Публичные HLS:

- GET `/hls/master.m3u8` — мастер‑плейлист с представлениями (64/128/192, AAC).
- GET `/hls/:br/index.m3u8` — медиа‑плейлист (LL‑HLS, EVENT/Live, `#EXT-X-PART`).
- GET `/hls/:br/init.m4s` — инициализационный сегмент CMAF.
- GET `/hls/:br/seg-:seq.m4s` — сегмент fMP4 (поддержка частичных при LL).

Fallback поток:

- GET `/stream/fallback.mp3` — прогрессивный MP3 с HTTP Range.

Сервисные:

- GET `/api/current-track` — текущий трек/артист/тайминги.
- GET `/api/playlist` — текущий список треков (MVP: статичное расписание).
- GET `/metrics` — метрики Prometheus.
- Admin (JWT): POST `/admin/playlist`, PUT/DELETE, POST `/admin/stream/reload`.

Заголовки:

- LL‑HLS/сегменты: `Cache-Control: public, max-age=1, s-maxage=1, stale-while-revalidate=5`.
- Master/Index: `Cache-Control: no-store` (для быстрой смены).
- CORS: разрешить фронтенд домены; ETag/Last-Modified для init сегмента.

## 4. Транскодирование и сегментация (ffmpeg)

- Вход: локальные файлы (WAV/MP3/AAC) → единый PCM/или прямой транскод в AAC.
- Профили: 64/128/192 kbps, 44.1 kHz, стерео; кодек `aac`.
- Выход: CMAF (fMP4) сегменты длительностью 1 с (LL), `#EXT-X-PART` ~ 0.333 с.
- Надежность: отдельный процесс на качество; мониторинг stdout/stderr; рестарт по сбою.
- Буфер: кольцевой буфер N последних сегментов (например, 10–12) на FS и в памяти.

Примечания по LL‑HLS:

- Использовать EVENT/Live плейлист, `#EXT-X-SERVER-CONTROL:CAN-BLOCK-RELOAD=YES` (по возможности), частичные сегменты.
- Генерация плейлистов сервером: медиа‑индекс должен обновляться атомарно; номер последовательности SEQ монотонен.

## 5. Источник аудио (Source)

- MVP (текущий этап): один файл `./audio/input.mp3`, воспроизведение по кругу. Путь может быть переопределён через переменную окружения `AUDIO_SOURCE`.
- Реализация: `TranscodeService.ensureStarted()` берёт `AUDIO_SOURCE` или по умолчанию `audio/input.mp3` и запускает ffmpeg с `-stream_loop -1` для непрерывного воспроизведения.
- Плейлисты (m3u/json) будут добавлены позже.
- Опционально: внешний Icecast/HTTP поток как источник (перекладка в AAC/CMAF).
- Точки интеграции: хук смены трека → MetadataModule → обновление timed metadata (будет активирован при добавлении плейлистов/метаданных).

## 6. Метаданные и синхронизация

- Источник правды: плейлист/расписание, парсинг ID3 (title/artist/album/artwork).
- Timed metadata: вставка в HLS (ID3 PRIV/TXXX), синхронизация с границами сегментов.
- Публичное API: `/api/current-track` для SSR фронтенда, кэш Redis (TTL 3–5 с).

## 7. Кэширование и CDN

- L1 (память): последние N плейлистов/инициализаций/сегментов для горячих запросов.
- L2 (Redis): плейлисты и индексы сегментов, быстрый доступ в кластерном окружении.
- L3 (FS): сами сегменты fMP4 и init.m4s (атомарная запись/подмена).
- CDN: раздача сегментов и init.m4s; правильные TTL; master/index — no-store или минимальный TTL.

## 8. Безопасность

- JWT: защита админ‑API; публичные HLS остаются общедоступными.
- Throttler: ограничения RPS на master/index для защиты от абьюза.
- CORS/CSP: домены фронтенда; HTTPS на уровне CDN/Ingress.
- Базовая защита от DDoS: простые эвристики/бан IP при превышениях.

## 9. Логирование и метрики

- Логи JSON: action, station, bitrate, seq, latency, result, error.
- Метрики Prometheus:
  - `radio_hls_segments_served_total{bitrate}`
  - `radio_hls_segment_generate_ms_bucket` (гистограмма)
  - `radio_stream_errors_total{type}` (ffmpeg, io, cache)
  - `radio_current_listeners` (оценка по хиту плейлиста/сегментов)

## 10. Надежность и авто‑восстановление

- Watchdog: мониторинг процессов ffmpeg; рестарт с экспоненциальным бэкоффом.
- Самодиагностика: алерт при отсутствии новых сегментов > X секунд.
- Горячая ротация источника: безопасная смена трека на границе сегмента.

## 11. Тестирование

- e2e smoke: мастер → индекс → init → N сегментов (валидность плейлистов/манифестов).
- Нагрузка: k6 — конкурентные скачивания сегментов; профилирование задержек.
- Совместимость: hls.js в актуальных браузерах; Safari (native HLS).

## 12. Развертывание

- Dockerfile (prod) + docker‑compose (NestJS, Redis, том для сегментов).
- Внешние переменные: пути к источникам, битрейты, длительность сегмента, размеры буфера.
- Логи и метрики доступны в контейнере; readiness/liveness пробы (если Kubernetes позже).

## 13. Риски и допущения

- Полный LL‑HLS (с `#EXT-X-PRELOAD-HINT`/blocking reload) зависит от клиентской/серверной поддержки — MVP ориентируется на малую длину сегмента и быстрые обновления.
- Генерация CMAF и стабильность ключевых кадров требует корректных параметров кодирования (keyint ~1s).
- Внешние источники (радио‑потоки) могут ухудшать стабильность — MVP начинает с локальных файлов.

## 14. Пост‑MVP (дорожная карта)

- Вынос Transcode/Packager в отдельный микросервис; шина сообщений (Redis/NATS).
- Реал‑тайм канал (WebSocket) для живых метаданных/чатов (по необходимости).
- Расширенные форматы (Opus/DASH) и дополнительная аналитика.
- Авто‑масштабирование, мульти‑станции, region‑aware CDN.

---

Обновляйте Таблицу задач выше по мере выполнения. Для запроса выполнения используйте формат в столбце «Запрос».

## Тестовый план (пункты 1–6)

Цель: локально проверить реализацию пунктов 1–6 — запуск NestJS, валидацию env, генерацию LL‑HLS master/media плейлистов, онлайн‑сегментацию ffmpeg и работу источника аудио.

### 0) Предусловия

- Node.js 20+
- Установленный FFmpeg и доступный в PATH

  - winget: `winget install --id=Gyan.FFmpeg -e`
  - или Chocolatey: `choco install ffmpeg -y`
  - проверить: `ffmpeg -version`

  Итог:$ ffmpeg -version
  ffmpeg version 8.0-full_build-www.gyan.dev Copyright (c) 2000-2025 the FFmpeg developers
  built with gcc 15.2.0 (Rev8, Built by MSYS2 project)
  configuration: --enable-gpl --enable-version3 --enable-static --disable-w32threads --disable-autodetect --enable-fontconfig --enable-iconv --enable-gnutls --enable-lcms2 --enable-libxml2 --enable-gmp --enable-bzlib --enable-lzma --enable-libsnappy --enable-zlib --enable-librist --enable-libsrt --enable-libssh --enable-libzmq --enable-avisynth --enable-libbluray --enable-libcaca --enable-libdvdnav --enable-libdvdread --enable-sdl2 --enable-libaribb24 --enable-libaribcaption --enable-libdav1d --enable-libdavs2 --enable-libopenjpeg --enable-libquirc --enable-libuavs3d --enable-libxevd --enable-libzvbi --enable-liboapv --enable-libqrencode --enable-librav1e --enable-libsvtav1 --enable-libvvenc --enable-libwebp --enable-libx264 --enable-libx265 --enable-libxavs2 --enable-libxeve --enable-libxvid --enable-libaom --enable-libjxl --enable-libvpx --enable-mediafoundation --enable-libass --enable-frei0r --enable-libfreetype --enable-libfribidi --enable-libharfbuzz --enable-liblensfun --enable-libvidstab --enable-libvmaf --enable-libzimg --enable-amf --enable-cuda-llvm --enable-cuvid --enable-dxva2 --enable-d3d11va --enable-d3d12va --enable-ffnvcodec --enable-libvpl --enable-nvdec --enable-nvenc --enable-vaapi --enable-libshaderc --enable-vulkan --enable-libplacebo --enable-opencl --enable-libcdio --enable-openal --enable-libgme --enable-libmodplug --enable-libopenmpt --enable-libopencore-amrwb --enable-libmp3lame --enable-libshine --enable-libtheora --enable-libtwolame --enable-libvo-amrwbenc --enable-libcodec2 --enable-libilbc --enable-libgsm --enable-liblc3 --enable-libopencore-amrnb --enable-libopus --enable-libspeex --enable-libvorbis --enable-ladspa --enable-libbs2b --enable-libflite --enable-libmysofa --enable-librubberband --enable-libsoxr --enable-chromaprint --enable-whisper
  libavutil      60.  8.100 / 60.  8.100
  libavcodec     62. 11.100 / 62. 11.100
  libavformat    62.  3.100 / 62.  3.100
  libavdevice    62.  1.100 / 62.  1.100
  libavfilter    11.  4.100 / 11.  4.100
  libswscale      9.  1.100 /  9.  1.100
  libswresample   6.  1.100 /  6.  1.100

### 1) Подготовить аудио и переменные окружения

- Положить тестовый файл в `backend/audio/input.mp3` (создать папку `audio` при необходимости).
- Создать файл `backend/envs/.env.development` со значениями ниже (секреты не короче 32 симв.):

```ini
NODE_ENV=development
BACKEND_PORT=5691

# Минимум 32 символа каждое
JWT_SECRET=dev_secret_key_dev_secret_key_1234567890
JWT_REFRESH_SECRET=dev_refresh_secret_key_1234567890

# CORS (для локального теста)
ALLOWED_ORIGINS=http://localhost:3000

# FFmpeg/HLS
FFMPEG_PATH=ffmpeg
HLS_OUTPUT_DIR=storage/hls
HLS_SEGMENT_DURATION=1
HLS_PART_DURATION=0.333

# Источник аудио (относительный путь, абсолютный путь или HTTP URL)
AUDIO_SOURCE=audio/input.mp3
```

### 2) Установить зависимости и запустить Backend

```powershell
cd backend
npm install
npm run start:dev
```

Ожидаемо: сервер слушает порт 5691 без ошибок валидации env.

### 3) Проверить мастер‑плейлист (п.3)

В новом окне терминала:

```powershell
$base = "http://localhost:5691"
curl.exe -s $base/hls/master.m3u8
```

Убедиться, что присутствуют варианты:

- `/hls/64/index.m3u8`
- `/hls/128/index.m3u8`
- `/hls/192/index.m3u8`

Итог: #EXTM3U
#EXT-X-VERSION:7
#EXT-X-ALLOW-CACHE:NO
#EXT-X-INDEPENDENT-SEGMENTS
#EXT-X-SERVER-CONTROL:CAN-BLOCK-RELOAD=YES,PART-HOLD-BACK=1.0
#EXT-X-STREAM-INF:AVERAGE-BANDWIDTH=64000,BANDWIDTH=70400,CODECS="mp4a.40.2"
/hls/64/index.m3u8
#EXT-X-STREAM-INF:AVERAGE-BANDWIDTH=128000,BANDWIDTH=140800,CODECS="mp4a.40.2"
/hls/128/index.m3u8
#EXT-X-STREAM-INF:AVERAGE-BANDWIDTH=192000,BANDWIDTH=211200,CODECS="mp4a.40.2"
/hls/192/index.m3u8

### 4) Запустить сегментацию и проверить media‑плейлист (п.4)

Первый запрос к индексу запускает ffmpeg (если ещё не запущен):

```powershell
curl.exe -s $base/hls/64/index.m3u8
Start-Sleep -Seconds 3
curl.exe -s $base/hls/64/index.m3u8
```

Итог: PS C:\Users\maksh\development\radio.smart-guru> curl.exe -s $base/hls/64/index.m3u8
#EXTM3U
#EXT-X-VERSION:7
#EXT-X-ALLOW-CACHE:NO
#EXT-X-INDEPENDENT-SEGMENTS
#EXT-X-SERVER-CONTROL:CAN-BLOCK-RELOAD=YES,PART-HOLD-BACK=1,HOLD-BACK=3
#EXT-X-TARGETDURATION:1
#EXT-X-PART-INF:PART-TARGET=0.333
#EXT-X-PLAYLIST-TYPE:EVENT
#EXT-X-MEDIA-SEQUENCE:1757567687
#EXT-X-MAP:URI="/hls/64/init.m4s"
PS C:\Users\maksh\development\radio.smart-guru> Start-Sleep -Seconds 3
PS C:\Users\maksh\development\radio.smart-guru> curl.exe -s $base/hls/64/index.m3u8
#EXTM3U
#EXT-X-VERSION:7
#EXT-X-ALLOW-CACHE:NO
#EXT-X-INDEPENDENT-SEGMENTS
#EXT-X-SERVER-CONTROL:CAN-BLOCK-RELOAD=YES,PART-HOLD-BACK=1,HOLD-BACK=3
#EXT-X-TARGETDURATION:1
#EXT-X-PART-INF:PART-TARGET=0.333
#EXT-X-PLAYLIST-TYPE:EVENT
#EXT-X-MEDIA-SEQUENCE:1757567690

### 5) Проверить init и сегменты (п.5)

Проверить заголовки и скачать файлы:

```powershell
# Заголовки init
curl.exe -I $base/hls/64/init.m4s
# Загрузка файлов
curl.exe -s $base/hls/64/init.m4s -o init_64.m4s
curl.exe -s $base/hls/64/seg-1.m4s -o seg1_64.m4s
```

Убедиться, что в `backend/storage/hls/64` появляются `init.m4s` и `seg-*.m4s`:

```powershell
Get-ChildItem .\storage\hls\64 | Select-Object -First 10
```

Итог:

PS C:\Users\maksh\development\radio.smart-guru> # Заголовки init
PS C:\Users\maksh\development\radio.smart-guru> curl.exe -I $base/hls/64/init.m4s
HTTP/1.1 500 Internal Server Error
Content-Security-Policy: default-src 'self';style-src 'self' 'unsafe-inline';script-src 'self';img-src 'self' data: https:;connect-src 'self';frame-src 'none';object-src 'none';base-uri 'self';form-action 'self';font-src 'self' https: data:;frame-ancestors 'self';script-src-attr 'none';upgrade-insecure-requests
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Resource-Policy: same-origin
Origin-Agent-Cluster: ?1
Referrer-Policy: no-referrer
X-Content-Type-Options: nosniff
X-DNS-Prefetch-Control: off
X-Download-Options: noopen
X-Frame-Options: DENY
X-Permitted-Cross-Domain-Policies: none
X-XSS-Protection: 0
Vary: Origin
Access-Control-Allow-Credentials: true
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 99
X-RateLimit-Reset: 60
Cache-Control: public, max-age=60, s-maxage=60, stale-while-revalidate=120
Content-Type: video/iso.segment; charset=utf-8
Content-Length: 658
ETag: W/"292-p6oqO6ZiRf98J7Sbc+Dx7Ke2akI"
Date: Thu, 11 Sep 2025 05:15:41 GMT
Connection: keep-alive
Keep-Alive: timeout=5

PS C:\Users\maksh\development\radio.smart-guru> # Загрузка файлов
PS C:\Users\maksh\development\radio.smart-guru> curl.exe -s base/hls/64/init.m4s -o init_64.m4s
PS C:\Users\maksh\development\radio.smart-guru> curl.exe -s $base/hls/64/seg-1.m4s -o seg1_64.m4s
PS C:\Users\maksh\development\radio.smart-guru>

### 6) Проверить работу источника аудио (п.6)

Вариант A — заменить файл‑источник:

- Заменить `backend/audio/input.mp3` на другой файл.
- Перезапустить backend (`Ctrl+C`, затем `npm run start:dev`).
- Убедиться, что сегменты генерируются заново (свежие таймстемпы в `storage/hls/64`).

Вариант B — указать внешний поток/файл:

- В `envs/.env.development` установить `AUDIO_SOURCE` на абсолютный путь или HTTP‑URL.
- Перезапустить backend и повторить проверки из шагов 4–5.

### Негативные сценарии (по желанию)

- Сделать `JWT_SECRET` короче 32 символов → запуск должен упасть на валидации env.
- Указать неверный `FFMPEG_PATH` → ошибки запуска ffmpeg, медиаплейлисты пустые.

### Примечания

- Первый запрос к `/hls/:br/index.m3u8` инициирует ffmpeg; подождать 2–5 секунд перед повторным запросом.
- Для локальных проверок проще запускать `npm run start:dev` (в текущем docker-compose порт наружу не публикуется).
- Swagger (если включён): `http://localhost:5691/admin/api/docs`.
- Для фронтенда можно использовать `hls.js` и URL `http://localhost:5691/hls/master.m3u8`.
