"use client";
import React, { useEffect, useMemo, useState } from "react";
import { useAudioContext } from "@/contexts/AudioContext";
import { envConfig } from "@/config/env.config";
import Image from "next/image";

export default function Home() {
  const { isPlaying, togglePlay, volume, setVolume, muted, toggleMute, setSource, source } =
    useAudioContext();

  const [streamUrl, setStreamUrl] = useState<string>("");

  const defaultUrl = useMemo(() => {
    const explicit = process.env.NEXT_PUBLIC_STREAM_URL || "";
    if (explicit) return explicit;
    const base = envConfig.API_BASE_URL?.replace(/\/$/, "") || "http://localhost:5686";
    return `${base}/hls/master.m3u8`;
  }, []);

  useEffect(() => {
    if (defaultUrl) setStreamUrl(defaultUrl);
  }, [defaultUrl]);

  const handleConnect = () => {
    if (!streamUrl) return;
    const title = streamUrl.includes("/master.m3u8")
      ? "Онлайн Радио — Автовыбор"
      : streamUrl.includes("/64/")
      ? "Онлайн Радио 64 kbps"
      : streamUrl.includes("/192/")
      ? "Онлайн Радио 192 kbps"
      : "Онлайн Радио 128 kbps";
    const mimeType = /\.m3u8($|\?)/i.test(streamUrl) ? "application/vnd.apple.mpegurl" : undefined;
    setSource({ url: streamUrl, title, mimeType });
  };

  const handleDisconnect = () => {
    setSource(null);
  };

  return (
    <main className="min-h-screen p-6">
      <div className="mx-auto max-w-5xl">
        <div className="mb-6">
          <h1 className="text-2xl font-semibold">Главная страница</h1>
          <p className="text-sm text-zinc-500 mt-2">Добро пожаловать!</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded border border-transparent">
            <div className="p-2 text-center">
              <Image
                src="/full-logo.png"
                alt="AI Radio Logo"
                width={800}
                height={800}
                style={{ width: "100%", height: "auto" }}
                priority
              />
            </div>
          </div>

          <div className="rounded border border-zinc-200 dark:border-zinc-800">
            <div className="p-4 space-y-4">
              <h2 className="text-base font-medium">Онлайн Радио — Плеер</h2>

              <div>
                <div className="relative">
                  <input
                    className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    value={streamUrl}
                    onChange={(e) => setStreamUrl(e.target.value)}
                    placeholder="Вставьте URL потока (m3u8/mp3)"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-3 py-2 text-white text-sm hover:bg-blue-700 disabled:opacity-50"
                  onClick={handleConnect}
                >
                  Подключить
                </button>
                <button
                  className="inline-flex items-center gap-2 rounded-md border border-zinc-300 dark:border-zinc-700 px-3 py-2 text-sm hover:bg-zinc-50 dark:hover:bg-zinc-900"
                  onClick={handleDisconnect}
                >
                  Отключить
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  className="rounded-md border px-3 py-1.5 text-sm hover:bg-zinc-50 dark:hover:bg-zinc-900"
                  onClick={() => setStreamUrl(`${(envConfig.API_BASE_URL || "http://localhost:5686").replace(/\/$/, "")}/hls/master.m3u8`)}
                >
                  Автовыбор (Master)
                </button>
                <button
                  className="rounded-md border px-3 py-1.5 text-sm hover:bg-zinc-50 dark:hover:bg-zinc-900"
                  onClick={() => setStreamUrl(`${(envConfig.API_BASE_URL || "http://localhost:5686").replace(/\/$/, "")}/hls/64/index.m3u8`)}
                >
                  64 kbps
                </button>
                <button
                  className="rounded-md border px-3 py-1.5 text-sm hover:bg-zinc-50 dark:hover:bg-zinc-900"
                  onClick={() => setStreamUrl(`${(envConfig.API_BASE_URL || "http://localhost:5686").replace(/\/$/, "")}/hls/128/index.m3u8`)}
                >
                  128 kbps
                </button>
                <button
                  className="rounded-md border px-3 py-1.5 text-sm hover:bg-zinc-50 dark:hover:bg-zinc-900"
                  onClick={() => setStreamUrl(`${(envConfig.API_BASE_URL || "http://localhost:5686").replace(/\/$/, "")}/hls/192/index.m3u8`)}
                >
                  192 kbps
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  className="rounded-md border px-3 py-1.5 text-sm hover:bg-zinc-50 dark:hover:bg-zinc-900 disabled:opacity-50"
                  onClick={togglePlay}
                  disabled={!source}
                >
                  {isPlaying ? "Пауза" : "Играть"}
                </button>
                <button
                  className="rounded-md border px-3 py-1.5 text-sm hover:bg-zinc-50 dark:hover:bg-zinc-900 disabled:opacity-50"
                  onClick={toggleMute}
                  disabled={!source}
                >
                  {muted ? "Включить звук" : "Без звука"}
                </button>
              </div>

              <div className="flex items-center gap-3">
                <input
                  className="flex-1 min-w-40"
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(volume * 100)}
                  onChange={(e) => setVolume(Number(e.target.value) / 100)}
                  disabled={!source}
                />
                <span className="w-9 text-right text-sm">{Math.round(volume * 100)}%</span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center rounded px-2 py-1 text-xs ${
                    isPlaying
                      ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300"
                      : "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                  }`}
                >
                  {isPlaying ? "Идёт воспроизведение" : "Остановлено"}
                </span>
                {source?.title ? (
                  <span className="inline-flex items-center rounded bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300 px-2 py-1 text-xs">
                    {source.title}
                  </span>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}