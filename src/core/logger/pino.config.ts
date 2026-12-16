import type { Params } from 'nestjs-pino';

const isProd = process.env.NODE_ENV === 'production';
const isTest =
  process.env.NODE_ENV === 'test' || process.env.VITEST === 'true';

/** nestjs-pino / pino-http 根配置：生产 JSON，本地 pretty */
export const pinoParams: Params = {
  pinoHttp: {
    level: process.env.LOG_LEVEL ?? (isProd ? 'info' : 'debug'),
    redact: {
      paths: [
        'req.headers.authorization',
        'req.body.password',
        'password',
        'authorization',
      ],
      censor: '[REDACTED]',
    },
    transport:
      isProd || isTest
        ? undefined
        : {
            target: 'pino-pretty',
            options: {
              colorize: true,
              singleLine: true,
              translateTime: 'SYS:standard',
            },
          },
  },
};
