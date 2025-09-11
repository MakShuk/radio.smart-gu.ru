export type HlsBitrate = 64 | 128 | 192;

export interface MasterVariantInfo {
  bitrateKbps: HlsBitrate;
  averageBandwidth: number;
  peakBandwidth: number;
  codecs: string;
  resolution?: string;
  audioGroupId?: string;
}

export interface MasterPlaylistOptions {
  baseUrl: string;
  variants: MasterVariantInfo[];
  allowCache?: boolean;
  independentSegments?: boolean;
  lowLatency?: boolean;
  version?: number;
}


export interface PartInfo {
  duration: number; // seconds, fractional
  uri: string;
  independent?: boolean;
}

export interface SegmentInfo {
  sequenceNumber: number;
  duration: number; // seconds
  uri: string;
  parts?: PartInfo[];
  programDateTimeIso?: string; // ISO string for EXT-X-PROGRAM-DATE-TIME
}

export type MediaPlaylistType = 'EVENT' | 'LIVE';

export interface ServerControlOptions {
  canBlockReload?: boolean;
  partHoldBack?: number; // seconds
  holdBack?: number; // seconds
}

export interface MediaPlaylistOptions {
  bitrateKbps: HlsBitrate;
  targetDuration: number; // seconds
  partTargetDuration: number; // seconds
  mediaSequence: number;
  allowCache?: boolean;
  independentSegments?: boolean;
  version?: number;
  playlistType?: MediaPlaylistType;
  serverControl?: ServerControlOptions;
  mapUri?: string; // EXT-X-MAP for CMAF init segment
  segments: SegmentInfo[];
  preloadPartUri?: string; // EXT-X-PRELOAD-HINT for next PART
}


