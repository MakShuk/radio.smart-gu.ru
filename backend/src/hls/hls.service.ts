import { Injectable } from '@nestjs/common';

import { MasterPlaylistOptions, MasterVariantInfo } from './hls.types';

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
}


