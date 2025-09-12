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
  dateRanges?: DateRangeInfo[]; // optional timed metadata ranges
}

export interface DateRangeInfo {
  id: string; // REQUIRED
  classId?: string; // optional CLASS attribute
  startDate?: string; // ISO 8601, EXT-X-PROGRAM-DATE-TIME aligned if possible
  endDate?: string; // ISO 8601
  duration?: number; // seconds, if endDate is not provided
  plannedDuration?: number; // seconds
  endOnNext?: boolean; // END-ON-NEXT=YES
  scte35Cmd?: string; // SCTE35-CMD base64
  scte35Out?: string; // SCTE35-OUT base64
  scte35In?: string; // SCTE35-IN base64
  xClientAttributes?: Record<string, string | number | boolean>; // X-CUSTOM attributes
}


// DTOs for playlist control
export interface PlaylistTrackDto {
  uri: string; // file path or URL
}

export interface SetPlaylistDto {
  tracks: PlaylistTrackDto[];
  loop?: boolean;
}

export interface SetSingleDto {
  uri: string;
  loop?: boolean;
}


