export const ENV_VALUES = {
  NODE_ENVIRONMENTS: {
    DEVELOPMENT: 'development',
    PRODUCTION: 'production',
  },
  DEFAULT_VALUES: {
    PORT: 3000,
    NODE_ENV: 'development',
    JWT_EXPIRATION_TIME: '15m',
    JWT_REFRESH_EXPIRATION_TIME: '7d',
    COOKIE_SECURE: false,
    BCRYPT_SALT_ROUNDS: 12,
    ENABLE_REQUEST_LOGGING: false,
    ALLOWED_ORIGINS: 'http://localhost:2997',
    FFMPEG_PATH: 'ffmpeg',
    HLS_OUTPUT_DIR: 'storage/hls',
    HLS_SEGMENT_DURATION: 1,
    HLS_PART_DURATION: 0.333,
    HLS_LIST_SIZE: 30,
    HLS_DELETE_THRESHOLD: 1,
    HLS_DELETE_SEGMENTS: true,
    AUDIO_SOURCE: 'audio/input.mp3',
  },
} as const;
