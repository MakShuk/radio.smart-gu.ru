import { Injectable } from '@nestjs/common';

import { MasterPlaylistOptions, MasterVariantInfo, MediaPlaylistOptions, PartInfo } from './hls.types';

@Injectable()
export class HlsService {
  generateMasterPlaylist(options: MasterPlaylistOptions): string {
    const lines: string[] = [];

    lines.push('#EXTM3U');
    lines.push(`#EXT-X-VERSION:${options.version ?? 7}`);

    if (options.allowCache === false) {
      lines.push('#EXT-X-ALLOW-CACHE:NO');
    }
    if (options.independentSegments ?? true) {
      lines.push('#EXT-X-INDEPENDENT-SEGMENTS');
    }
    if (options.lowLatency) {
      lines.push('#EXT-X-SERVER-CONTROL:CAN-BLOCK-RELOAD=YES,PART-HOLD-BACK=1.0');
    }

    const toBandwidth = (kbps: number): number => Math.round(kbps * 1000);

    options.variants.forEach((v: MasterVariantInfo) => {
      const average = v.averageBandwidth || toBandwidth(v.bitrateKbps);
      const peak = v.peakBandwidth || Math.round(average * 1.1);
      const attrs: string[] = [
        `AVERAGE-BANDWIDTH=${average}`,
        `BANDWIDTH=${peak}`,
        `CODECS="${v.codecs}"`,
      ];
      if (v.resolution) {
        attrs.push(`RESOLUTION=${v.resolution}`);
      }
      const header = `#EXT-X-STREAM-INF:${attrs.join(',')}`;
      lines.push(header);
      const uri = `${options.baseUrl}/${v.bitrateKbps}/index.m3u8`;
      lines.push(uri);
    });

    return lines.join('\n') + '\n';
  }

  generateMediaPlaylist(options: MediaPlaylistOptions): string {
    const lines: string[] = [];

    const version = options.version ?? 7;
    const allowCache = options.allowCache ?? false;
    const independentSegments = options.independentSegments ?? true;

    lines.push('#EXTM3U');
    lines.push(`#EXT-X-VERSION:${version}`);
    if (allowCache === false) {
      lines.push('#EXT-X-ALLOW-CACHE:NO');
    }
    if (independentSegments) {
      lines.push('#EXT-X-INDEPENDENT-SEGMENTS');
    }

    if (options.serverControl?.canBlockReload || options.serverControl?.partHoldBack || options.serverControl?.holdBack) {
      const attrs: string[] = [];
      if (options.serverControl?.canBlockReload) attrs.push('CAN-BLOCK-RELOAD=YES');
      if (typeof options.serverControl?.partHoldBack === 'number') attrs.push(`PART-HOLD-BACK=${options.serverControl.partHoldBack}`);
      if (typeof options.serverControl?.holdBack === 'number') attrs.push(`HOLD-BACK=${options.serverControl.holdBack}`);
      if (attrs.length) lines.push(`#EXT-X-SERVER-CONTROL:${attrs.join(',')}`);
    }

    const ceil = (n: number) => Math.ceil(n);
    const target = ceil(options.targetDuration);
    lines.push(`#EXT-X-TARGETDURATION:${target}`);
    if (options.partTargetDuration) {
      lines.push(`#EXT-X-PART-INF:PART-TARGET=${options.partTargetDuration}`);
    }

    if (options.playlistType) {
      lines.push(`#EXT-X-PLAYLIST-TYPE:${options.playlistType}`);
    }

    lines.push(`#EXT-X-MEDIA-SEQUENCE:${options.mediaSequence}`);
    if (options.mapUri) {
      lines.push(`#EXT-X-MAP:URI="${options.mapUri}"`);
    }

    if (options.dateRanges && options.dateRanges.length > 0) {
      for (const dr of options.dateRanges) {
        const attrs: string[] = [`ID="${escapeAttr(dr.id)}"`];
        if (dr.classId) attrs.push(`CLASS="${escapeAttr(dr.classId)}"`);
        if (dr.startDate) attrs.push(`START-DATE="${dr.startDate}"`);
        if (dr.endDate) attrs.push(`END-DATE="${dr.endDate}"`);
        if (typeof dr.duration === 'number') attrs.push(`DURATION=${dr.duration}`);
        if (typeof dr.plannedDuration === 'number') attrs.push(`PLANNED-DURATION=${dr.plannedDuration}`);
        if (dr.endOnNext) attrs.push('END-ON-NEXT=YES');
        if (dr.scte35Cmd) attrs.push(`SCTE35-CMD=${dr.scte35Cmd}`);
        if (dr.scte35Out) attrs.push(`SCTE35-OUT=${dr.scte35Out}`);
        if (dr.scte35In) attrs.push(`SCTE35-IN=${dr.scte35In}`);
        if (dr.xClientAttributes) {
          for (const [k, v] of Object.entries(dr.xClientAttributes)) {
            const key = k.startsWith('X-') ? k : `X-${k}`;
            if (typeof v === 'boolean') {
              attrs.push(`${key}=${v ? 'YES' : 'NO'}`);
            } else if (typeof v === 'number') {
              attrs.push(`${key}=${v}`);
            } else {
              attrs.push(`${key}="${escapeAttr(String(v))}"`);
            }
          }
        }
        lines.push(`#EXT-X-DATERANGE:${attrs.join(',')}`);
      }
    }

    const writeParts = (parts?: PartInfo[]) => {
      if (!parts || parts.length === 0) return;
      for (const p of parts) {
        const attrs: string[] = [`DURATION=${p.duration}`, `URI="${p.uri}"`];
        if (p.independent) attrs.push('INDEPENDENT=YES');
        lines.push(`#EXT-X-PART:${attrs.join(',')}`);
      }
    };

    for (const seg of options.segments) {
      if (seg.programDateTimeIso) {
        lines.push(`#EXT-X-PROGRAM-DATE-TIME:${seg.programDateTimeIso}`);
      }
      writeParts(seg.parts);
      lines.push(`#EXTINF:${seg.duration.toFixed(3)},`);
      lines.push(seg.uri);
    }

    if (options.preloadPartUri) {
      lines.push(`#EXT-X-PRELOAD-HINT:TYPE=PART,URI="${options.preloadPartUri}"`);
    }

    return lines.join('\n') + '\n';
  }
}
function escapeAttr(value: string): string {
  return value.replace(/"/g, '\\"');
}


