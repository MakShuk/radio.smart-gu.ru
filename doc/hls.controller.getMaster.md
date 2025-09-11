### HLS Controller — подробная последовательность работы `getMaster`

Этот эндпоинт формирует и отдаёт мастер‑плейлист HLS для аудио‑потока с несколькими вариантами битрейта. Реализация находится в `backend/src/hls/hls.controller.ts` и использует сервис `HlsService` из `backend/src/hls/hls.service.ts`.

---

### Кратко
- **URL**: `GET /hls/master.m3u8`
- **Код ответа**: 200
- **Заголовки ответа**:
  - `Content-Type: application/vnd.apple.mpegurl`
  - `Cache-Control: no-store`
- **Доступ**: помечен как `@Public()` — глобальная аутентификация/авторизация не требуется.
- **Назначение**: вернуть текст M3U8 с вариантами 64/128/192 kbps (AAC), оптимизированный под LL‑HLS (наличие `#EXT-X-SERVER-CONTROL`).

---

### Пошагово, что происходит при вызове `GET /hls/master.m3u8`
1. **Маршрутизация и доступ**
   - Запрос попадает в контроллер `HlsController` по пути `hls/master.m3u8`.
   - Декоратор `@Public()` позволяет пройти без проверок аутентификации/ролей.
   - Декораторы `@Header(...)` задают фиксированные заголовки `Content-Type` и `Cache-Control`.

2. **Формирование опций мастер‑плейлиста**
   - Внутри `getMaster()` создаётся объект `MasterPlaylistOptions`:
     - `baseUrl: '/hls'` — базовый префикс для URI каждой вариации.
     - `lowLatency: true` — включение LL‑HLS (добавляет `#EXT-X-SERVER-CONTROL`).
     - `allowCache: false` — явный запрет кеширования на уровне плейлиста (`#EXT-X-ALLOW-CACHE:NO`).
     - `independentSegments: true` — независимые сегменты (`#EXT-X-INDEPENDENT-SEGMENTS`).
     - `variants` — массив вариантов качества: 64, 128, 192 kbps с заданными `averageBandwidth`, `peakBandwidth`, `codecs`.

3. **Делегирование в сервис**
   - Контроллер вызывает `hlsService.generateMasterPlaylist(options)` и передаёт вышеуказанные опции.

4. **Генерация мастер‑плейлиста в `HlsService`**
   В методе `generateMasterPlaylist` формируется массив строк `lines`, которые затем объединяются в итоговый M3U8:
   - Добавляются обязательные директивы:
     - `#EXTM3U`
     - `#EXT-X-VERSION:7` (если `version` не задан, берётся 7 по умолчанию)
   - С учётом опций добавляются:
     - `#EXT-X-ALLOW-CACHE:NO` при `allowCache === false`
     - `#EXT-X-INDEPENDENT-SEGMENTS` при `independentSegments === true` (или по умолчанию)
     - `#EXT-X-SERVER-CONTROL:CAN-BLOCK-RELOAD=YES,PART-HOLD-BACK=1.0` при `lowLatency === true`
   - Для каждого варианта из `options.variants` вычисляются атрибуты строки `#EXT-X-STREAM-INF`:
     - `AVERAGE-BANDWIDTH` — берётся из `averageBandwidth`, иначе считается как `bitrateKbps * 1000`.
     - `BANDWIDTH` — берётся из `peakBandwidth`, иначе равен `Math.round(average * 1.1)`.
     - `CODECS` — как задано в варианте (в нашем случае `"mp4a.40.2"`).
     - При наличии `resolution` добавляется `RESOLUTION=...`.
   - После каждой `#EXT-X-STREAM-INF` добавляется соответствующий URI варианта:
     - Формула: `${baseUrl}/${bitrateKbps}/index.m3u8` (у нас это `/hls/64/index.m3u8`, `/hls/128/index.m3u8`, `/hls/192/index.m3u8`).
   - Все строки склеиваются через `\n` и возвращаются как одна строка с завершающим переводом строки.

5. **Формирование HTTP‑ответа**
   - Контроллер возвращает полученную строку.
   - NestJS отправляет её клиенту с заранее установленными заголовками и кодом 200.

---

### Итоговый пример `master.m3u8` для текущих опций
```m3u
#EXTM3U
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
```

Примечание: значения `AVERAGE-BANDWIDTH` и `BANDWIDTH` в этом примере взяты напрямую из указанных в контроллере `averageBandwidth` и `peakBandwidth`. Если их убрать из конфигурации вариантов, сервис рассчитает их автоматически от `bitrateKbps`.

---

### Как адаптировать под ваши нужды
- **Изменить битрейт/набор вариантов**: правьте массив `variants` в контроллере.
- **Добавить `RESOLUTION`**: добавьте поле `resolution` в вариант, чтобы плеер мог использовать визуальные подсказки (актуально для видео или визуальных HUD‑слоёв).
- **Отключить LL‑HLS**: установите `lowLatency: false` — строка `#EXT-X-SERVER-CONTROL` исчезнет.
- **Изменить кеширование**: уберите `allowCache: false`, если хотите разрешить кэш (но учтите актуальность для live‑радио).

---

### Ссылки на исходники
- Контроллер: `backend/src/hls/hls.controller.ts`
- Типы опций/вариантов: `backend/src/hls/hls.types.ts`
- Генерация мастер‑плейлиста: `backend/src/hls/hls.service.ts`


---

### Итог
- **Что делает**: формирует и возвращает мастер‑плейлист `master.m3u8` с вариантами 64/128/192 kbps, настроенный под LL‑HLS.
- **Зачем нужен**: это точка входа для плеера; на её основе клиент выбирает подходящее качество и может адаптивно переключаться между потоками в зависимости от сети.
- **Роль в общей реализации**: связывает фронтенд и серверную раздачу HLS. Централизует политику LL‑HLS и кеширования, а также задаёт маршруты к вариантам `/hls/{bitrate}/index.m3u8`, после чего плеер следует к вариантным плейлистам и медиасегментам.


