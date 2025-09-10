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


