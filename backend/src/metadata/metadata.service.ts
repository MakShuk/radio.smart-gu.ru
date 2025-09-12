import { Injectable } from '@nestjs/common';

import { DateRangeInfo, SegmentInfo } from 'hls/hls.types';

export interface CurrentTrackInfo {
  id: string;
  title: string;
  artist?: string;
  album?: string;
  artworkUrl?: string;
}

@Injectable()
export class MetadataService {
  private readonly defaultTrack: CurrentTrackInfo = {
    id: 'track-default',
    title: 'AI Radio — Nonstop',
    artist: 'Smart Guru',
    album: 'Live Stream',
  };

  getCurrentTrack(): CurrentTrackInfo {
    return this.defaultTrack;
  }

  buildDateRangesForSegments(segments: SegmentInfo[]): DateRangeInfo[] {
    if (!segments.length) return [];
    const withPdt = segments.filter((s) => Boolean(s.programDateTimeIso));
    if (withPdt.length === 0) return [];
    const sortedByTime = [...withPdt].sort((a, b) => (a.programDateTimeIso! < b.programDateTimeIso! ? -1 : 1));
    const startDate = sortedByTime[0].programDateTimeIso!;
    const last = sortedByTime[sortedByTime.length - 1];
    const endDate = new Date(new Date(last.programDateTimeIso!).getTime() + Math.round(last.duration * 1000))
      .toISOString();

    const track = this.getCurrentTrack();
    const attrs: Record<string, string | number | boolean> = {
      TITLE: track.title,
    };
    if (track.artist) attrs.ARTIST = track.artist;
    if (track.album) attrs.ALBUM = track.album;
    if (track.artworkUrl) attrs.ARTWORK_URL = track.artworkUrl;

    const range: DateRangeInfo = {
      id: `track:${track.id}`,
      classId: 'com.smartguru.track',
      startDate,
      endDate,
      xClientAttributes: attrs,
    };
    return [range];
  }
}


