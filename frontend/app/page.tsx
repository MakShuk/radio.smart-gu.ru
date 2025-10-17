"use client";
import React, { useEffect, useMemo, useState } from "react";
import { useAudioContext } from "@/contexts/AudioContext";
import { envConfig } from "@/config/env.config";
import Image from "next/image";

import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { ChevronDown } from "@/components/ui/chevron-down";

export default function Home() {
  const { isPlaying, play, pause, volume, setVolume, muted, toggleMute, setSource, source } = useAudioContext();
  const [streamUrl, setStreamUrl] = useState<string>("");
  const [isPlayerOpen, setIsPlayerOpen] = useState(false);
  const defaultUrl = useMemo(() => {
    const explicit = process.env.NEXT_PUBLIC_STREAM_URL || "";
    if (explicit) return explicit;
    const base = envConfig.API_BASE_URL?.replace(/\/$/, "") || "http://localhost:5691";
    return `${base}/hls/master.m3u8`;
  }, []);
  useEffect(() => {
    if (defaultUrl) setStreamUrl(defaultUrl);
  }, [defaultUrl]);
  const handlePlayPause = async () => {
    if (!isPlaying) {
      if (!source) {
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
        setTimeout(() => {
          void play();
        }, 0);
      } else {
        await play();
      }
      return;
    }
    pause();
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-zinc-900 dark:via-zinc-950 dark:to-zinc-900 p-0">
      <div className="mx-auto max-w-5xl px-4 sm:px-8 py-8">
        {/* Hero Section */}
        <section className="flex flex-col md:flex-row items-center justify-between gap-8 md:gap-12 mb-10">
          <div className="flex-1 flex flex-col items-center md:items-start text-center md:text-left">
            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-zinc-900 dark:text-white mb-4 drop-shadow-lg">
              AI Радио
            </h1>
            <p className="text-lg sm:text-xl text-zinc-600 dark:text-zinc-300 mb-6 max-w-lg">
              Добро пожаловать на современное онлайн радио с искусственным интеллектом! Слушайте любимую музыку в высоком качестве, где бы вы ни были.
            </p>
            <div className="flex flex-wrap gap-3 justify-center md:justify-start">
              <Button
                variant="default"
                size="lg"
                className="shadow-lg text-base px-8 py-3"
                onClick={handlePlayPause}
              >
                {isPlaying ? "Пауза" : "Слушать радио"}
              </Button>
              <Button
                variant="outline"
                size="lg"
                className="text-base px-8 py-3"
                onClick={() => window.open('https://t.me/ai_radio', '_blank')}
              >
                Telegram
              </Button>
            </div>
          </div>
          <div className="flex-1 flex justify-center md:justify-end">
            <div className="rounded-2xl shadow-xl overflow-hidden border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-2 w-full max-w-xs sm:max-w-sm md:max-w-md">
              <Image
                src="/full-logo.png"
                alt="AI Radio Logo"
                width={400}
                height={400}
                className="w-full h-auto object-contain"
                priority
              />
            </div>
          </div>
        </section>

        {/* AI Radio Section with Collapsible Player */}
        <section className="w-full flex flex-col items-center">
          <Card className="w-full max-w-2xl shadow-lg">
            <Collapsible open={isPlayerOpen} onOpenChange={setIsPlayerOpen}>
              <CollapsibleTrigger asChild>
                <CardHeader className="p-6 pb-2 cursor-pointer hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-xl font-bold">AI Радио</CardTitle>
                    <ChevronDown className={`h-5 w-5 transition-transform duration-200 ${isPlayerOpen ? 'rotate-180' : ''}`} />
                  </div>
                  <p className="text-zinc-600 dark:text-zinc-300 mt-2">
                    Добро пожаловать на современное онлайн радио с искусственным интеллектом! Слушайте любимую музыку в высоком качестве, где бы вы ни были.
                  </p>
                  <div className="flex flex-wrap gap-3 mt-4">
                    <Button
                      variant="default"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        handlePlayPause();
                      }}
                    >
                      {isPlaying ? "Пауза" : "Слушать радио"}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        window.open('https://t.me/ai_radio', '_blank');
                      }}
                    >
                      Telegram
                    </Button>
                  </div>
                </CardHeader>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <CardContent className="p-6 pt-0 space-y-6">
                  <div className="flex flex-wrap gap-2 justify-center">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setStreamUrl(`${(envConfig.API_BASE_URL || "http://localhost:5691").replace(/\/$/, "")}/hls/master.m3u8`)}
                    >
                      Автовыбор (Master)
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setStreamUrl(`${(envConfig.API_BASE_URL || "http://localhost:5691").replace(/\/$/, "")}/hls/64/index.m3u8`)}
                    >
                      64 kbps
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setStreamUrl(`${(envConfig.API_BASE_URL || "http://localhost:5691").replace(/\/$/, "")}/hls/128/index.m3u8`)}
                    >
                      128 kbps
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setStreamUrl(`${(envConfig.API_BASE_URL || "http://localhost:5691").replace(/\/$/, "")}/hls/192/index.m3u8`)}
                    >
                      192 kbps
                    </Button>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 justify-center">
                    <Button variant="default" size="lg" onClick={handlePlayPause}>
                      {isPlaying ? "Пауза" : "Играть"}
                    </Button>
                    <Button variant="outline" size="lg" onClick={toggleMute} disabled={!source}>
                      {muted ? "Включить звук" : "Без звука"}
                    </Button>
                  </div>

                  <div className="flex items-center gap-4 justify-center">
                    <div className="flex-1 min-w-40 max-w-xs">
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
                    <span className="w-12 text-right text-base font-semibold">{Math.round(volume * 100)}%</span>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 justify-center">
                    <Badge variant={isPlaying ? "default" : "outline"}>
                      {isPlaying ? "Идёт воспроизведение" : "Остановлено"}
                    </Badge>
                    {source?.title ? (
                      <Badge variant="secondary">{source.title}</Badge>
                    ) : null}
                  </div>
                </CardContent>
              </CollapsibleContent>
            </Collapsible>
          </Card>
        </section>
      </div>
    </main>
  );
}