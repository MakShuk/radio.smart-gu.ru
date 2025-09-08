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
    ALLOWED_ORIGINS: 'http://localhost:3000',
  },
} as const;
