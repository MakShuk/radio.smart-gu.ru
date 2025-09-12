"use client";
import React, { useEffect, useMemo, useState } from "react";
import { useAudioContext } from "@/contexts/AudioContext";
import { envConfig } from "@/config/env.config";
import Image from "next/image";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";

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

          <Card>
            <CardHeader className="p-4">
              <CardTitle className="text-base">Онлайн Радио — Плеер</CardTitle>
            </CardHeader>
            <CardContent className="p-4 space-y-4">
              <div>
                <div className="relative">
                  <Label htmlFor="stream-url" className="sr-only">URL потока</Label>
                  <Input
                    id="stream-url"
                    className="w-full"
                    value={streamUrl}
                    onChange={(e) => setStreamUrl(e.target.value)}
                    placeholder="Вставьте URL потока (m3u8/mp3)"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button onClick={handleConnect}>Подключить</Button>
                <Button variant="outline" onClick={handleDisconnect}>Отключить</Button>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setStreamUrl(`${(envConfig.API_BASE_URL || "http://localhost:5686").replace(/\/$/, "")}/hls/master.m3u8`)}
                >
                  Автовыбор (Master)
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setStreamUrl(`${(envConfig.API_BASE_URL || "http://localhost:5686").replace(/\/$/, "")}/hls/64/index.m3u8`)}
                >
                  64 kbps
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setStreamUrl(`${(envConfig.API_BASE_URL || "http://localhost:5686").replace(/\/$/, "")}/hls/128/index.m3u8`)}
                >
                  128 kbps
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setStreamUrl(`${(envConfig.API_BASE_URL || "http://localhost:5686").replace(/\/$/, "")}/hls/192/index.m3u8`)}
                >
                  192 kbps
                </Button>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Button variant="outline" onClick={togglePlay} disabled={!source}>
                  {isPlaying ? "Пауза" : "Играть"}
                </Button>
                <Button variant="outline" onClick={toggleMute} disabled={!source}>
                  {muted ? "Включить звук" : "Без звука"}
                </Button>
              </div>

              <div className="flex items-center gap-3">
                <div className="flex-1 min-w-40">
                  <Label htmlFor="volume" className="sr-only">Громкость</Label>
                  <Slider
                    id="volume"
                    min={0}
                    max={100}
                    step={1}
                    value={[Math.round(volume * 100)]}
                    onValueChange={(v) => setVolume(((v?.[0] ?? 0) as number) / 100)}
                    disabled={!source}
                  />
                </div>
                <span className="w-9 text-right text-sm">{Math.round(volume * 100)}%</span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={isPlaying ? "default" : "outline"}>
                  {isPlaying ? "Идёт воспроизведение" : "Остановлено"}
                </Badge>
                {source?.title ? (
                  <Badge variant="secondary">{source.title}</Badge>
                ) : null}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  );
}