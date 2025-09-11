"use client";
import React, { useEffect, useMemo, useState } from "react";
import {
  Row,
  Col,
  Card,
  Typography,
  Button,
  Space,
  Slider,
  Input,
  Tag,
} from "antd";
import {
  PlayCircleOutlined,
  PauseCircleOutlined,
  SoundOutlined,
  AudioMutedOutlined,
  LinkOutlined,
  AudioOutlined,
} from "@ant-design/icons";
import { useAudioContext } from "@/contexts/AudioContext";
import { envConfig } from "@/config/env.config";
import Image from "next/image";

const { Title, Paragraph } = Typography;

export default function Home() {
  const { isPlaying, togglePlay, volume, setVolume, muted, toggleMute, setSource, source } =
    useAudioContext();

  const [streamUrl, setStreamUrl] = useState<string>("");

  const defaultUrl = useMemo(() => {
    // Предпочитаем явный URL, иначе собираем из API_BASE_URL
    const explicit = process.env.NEXT_PUBLIC_STREAM_URL || "";
    if (explicit) return explicit;
    const base = envConfig.API_BASE_URL?.replace(/\/$/, "") || "http://localhost:5686";
    return `${base}/hls/128/index.m3u8`;
  }, []);

  useEffect(() => {
    if (defaultUrl) setStreamUrl(defaultUrl);
  }, [defaultUrl]);

  const handleConnect = () => {
    if (!streamUrl) return;
    const title = streamUrl.includes("/64/")
      ? "Онлайн Радио 64 kbps"
      : streamUrl.includes("/192/")
      ? "Онлайн Радио 192 kbps"
      : "Онлайн Радио 128 kbps";
    setSource({ url: streamUrl, title });
  };

  const handleDisconnect = () => {
    setSource(null);
  };

  return (
    <main className="min-h-screen p-6">
      <Row justify="center" gutter={[24, 24]}>
        <Col xs={24} md={20} lg={16}>
          <Card variant="borderless" style={{ boxShadow: "none", borderRadius: 0, background: "transparent" }}>
            <Title level={2} style={{ marginBottom: 0 }}>
              Главная страница
            </Title>
            <Paragraph type="secondary" style={{ marginTop: 8 }}>
              Добро пожаловать!
            </Paragraph>
            <Row gutter={[16, 16]}>
              <Col xs={24} sm={12}>
                <Card
                  size="small"
                  variant="borderless"
                  style={{ boxShadow: "none", borderRadius: 0, background: "transparent" }}
                  styles={{ body: { padding: 8, textAlign: "center" } }}
                >
                  <Image
                    src="/full-logo.png"
                    alt="AI Radio Logo"
                    width={800}
                    height={800}
                    style={{ width: "100%", height: "auto" }}
                    priority
                  />
                </Card>
              </Col>
              <Col xs={24} sm={12}>
                <Card size="small" title="Онлайн Радио — Плеер" variant="outlined">
                  <Space direction="vertical" style={{ width: "100%" }} size="middle">
                    <Input
                      value={streamUrl}
                      onChange={(e) => setStreamUrl(e.target.value)}
                      allowClear
                      placeholder="Вставьте URL потока (m3u8/mp3)"
                      prefix={<LinkOutlined />}
                    />
                    <Space wrap>
                      <Button type="primary" icon={<AudioOutlined />} onClick={handleConnect}>
                        Подключить
                      </Button>
                      <Button onClick={handleDisconnect}>Отключить</Button>
                    </Space>
                    <Space wrap>
                      <Button onClick={() => setStreamUrl(`${(envConfig.API_BASE_URL || "http://localhost:5686").replace(/\/$/, "")}/hls/64/index.m3u8`)}>
                        64 kbps
                      </Button>
                      <Button onClick={() => setStreamUrl(`${(envConfig.API_BASE_URL || "http://localhost:5686").replace(/\/$/, "")}/hls/128/index.m3u8`)}>
                        128 kbps
                      </Button>
                      <Button onClick={() => setStreamUrl(`${(envConfig.API_BASE_URL || "http://localhost:5686").replace(/\/$/, "")}/hls/192/index.m3u8`)}>
                        192 kbps
                      </Button>
                    </Space>
                    <Space wrap>
                      <Button
                        type="default"
                        icon={isPlaying ? <PauseCircleOutlined /> : <PlayCircleOutlined />}
                        onClick={togglePlay}
                        disabled={!source}
                      >
                        {isPlaying ? "Пауза" : "Играть"}
                      </Button>
                      <Button
                        icon={muted ? <AudioMutedOutlined /> : <SoundOutlined />}
                        onClick={toggleMute}
                        disabled={!source}
                      >
                        {muted ? "Включить звук" : "Без звука"}
                      </Button>
                    </Space>
                    <div>
                      <Space style={{ width: "100%" }}>
                        <SoundOutlined />
                        <Slider
                          style={{ flex: 1, minWidth: 160 }}
                          value={Math.round(volume * 100)}
                          onChange={(val) => setVolume((Array.isArray(val) ? val[0] : val) / 100)}
                          disabled={!source}
                        />
                        <span style={{ minWidth: 36, textAlign: "right" }}>{Math.round(volume * 100)}%</span>
                      </Space>
                    </div>
                    <Space>
                      <Tag color={isPlaying ? "green" : "default"}>
                        {isPlaying ? "Идёт воспроизведение" : "Остановлено"}
                      </Tag>
                      {source?.title ? <Tag color="blue">{source.title}</Tag> : null}
                    </Space>
                  </Space>
                </Card>
              </Col>
            </Row>
          </Card>
        </Col>
      </Row>
    </main>
  );
}