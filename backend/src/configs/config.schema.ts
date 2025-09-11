import * as Joi from 'joi';

import { ENV_VALUES } from './constants';

export const configValidationSchema = Joi.object({
  PORT: Joi.number()
    .port()
    .default(ENV_VALUES.DEFAULT_VALUES.PORT)
    .description('Application port number'),

  NODE_ENV: Joi.string()
    .valid(...Object.values(ENV_VALUES.NODE_ENVIRONMENTS))
    .default(ENV_VALUES.DEFAULT_VALUES.NODE_ENV)
    .description('Node environment'),

  JWT_SECRET: Joi.string()
    .min(32)
    .required()
    .description('JWT access token secret key (minimum 32 characters for security)'),

  JWT_REFRESH_SECRET: Joi.string()
    .min(32)
    .required()
    .description('JWT refresh token secret key (minimum 32 characters for security)'),

  JWT_EXPIRATION_TIME: Joi.string()
    .pattern(/^\d+[smhdwy]$/)
    .default(ENV_VALUES.DEFAULT_VALUES.JWT_EXPIRATION_TIME)
    .description('JWT access token expiration time (e.g., 30s, 15m, 1h, 7d)'),

  JWT_REFRESH_EXPIRATION_TIME: Joi.string()
    .pattern(/^\d+[smhdwy]$/)
    .default(ENV_VALUES.DEFAULT_VALUES.JWT_REFRESH_EXPIRATION_TIME)
    .description('JWT refresh token expiration time (e.g., 7d, 30d)'),

  COOKIE_SECURE: Joi.boolean()
    .default(ENV_VALUES.DEFAULT_VALUES.COOKIE_SECURE)
    .description('Enable secure flag for cookies (true for production)'),

  ALLOWED_ORIGINS: Joi.string()
    .default(ENV_VALUES.DEFAULT_VALUES.ALLOWED_ORIGINS)
    .description('Comma-separated list of allowed CORS origins'),

  // Rate limiting настройки
  THROTTLE_TTL: Joi.number()
    .integer()
    .min(1000)
    .default(60000)
    .description('Rate limiting time window in milliseconds'),

  THROTTLE_LIMIT: Joi.number()
    .integer()
    .min(1)
    .default(100)
    .description('Maximum number of requests within the time window (general API endpoints)'),

  THROTTLE_AUTH_LIMIT: Joi.number()
    .integer()
    .min(1)
    .default(5)
    .description('Maximum number of authentication requests within the time window'),

  THROTTLE_REGISTER_LIMIT: Joi.number()
    .integer()
    .min(1)
    .default(3)
    .description('Maximum number of registration requests within the time window'),

  THROTTLE_PROFILE_LIMIT: Joi.number()
    .integer()
    .min(1)
    .default(50)
    .description('Maximum number of profile read requests within the time window'),

  BCRYPT_SALT_ROUNDS: Joi.number()
    .integer()
    .min(4)
    .max(20)
    .default(ENV_VALUES.DEFAULT_VALUES.BCRYPT_SALT_ROUNDS)
    .description(
      'Number of salt rounds for bcrypt password hashing (higher = more secure but slower)',
    ),

  ENABLE_REQUEST_LOGGING: Joi.boolean()
    .default(ENV_VALUES.DEFAULT_VALUES.ENABLE_REQUEST_LOGGING)
    .description('Enable request logging middleware'),

  // FFmpeg/HLS
  FFMPEG_PATH: Joi.string()
    .default(ENV_VALUES.DEFAULT_VALUES.FFMPEG_PATH)
    .description('Path to ffmpeg executable'),
  HLS_OUTPUT_DIR: Joi.string()
    .default(ENV_VALUES.DEFAULT_VALUES.HLS_OUTPUT_DIR)
    .description('Directory to store generated HLS segments'),
  HLS_SEGMENT_DURATION: Joi.number()
    .positive()
    .default(ENV_VALUES.DEFAULT_VALUES.HLS_SEGMENT_DURATION)
    .description('Segment duration in seconds'),
  HLS_PART_DURATION: Joi.number()
    .positive()
    .default(ENV_VALUES.DEFAULT_VALUES.HLS_PART_DURATION)
    .description('LL-HLS part duration in seconds'),
  HLS_LIST_SIZE: Joi.number()
    .integer()
    .min(1)
    .default(ENV_VALUES.DEFAULT_VALUES.HLS_LIST_SIZE)
    .description('Maximum number of segments to keep in HLS playlist (rolling window)'),
  HLS_DELETE_THRESHOLD: Joi.number()
    .integer()
    .min(1)
    .default(ENV_VALUES.DEFAULT_VALUES.HLS_DELETE_THRESHOLD)
    .description('How far behind playlist size segments can be before deletion starts'),
  HLS_DELETE_SEGMENTS: Joi.boolean()
    .default(ENV_VALUES.DEFAULT_VALUES.HLS_DELETE_SEGMENTS)
    .description('Enable ffmpeg to delete old segments automatically'),
  AUDIO_SOURCE: Joi.string()
    .default(ENV_VALUES.DEFAULT_VALUES.AUDIO_SOURCE)
    .description('Default audio source (file path or URL)')
});
