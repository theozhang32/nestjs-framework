import { config } from 'dotenv';
import { defineConfig } from 'vitest/config';

config();

// e2e 默认安静；需要 SQL 时再手动 export LOG_LEVEL=debug
process.env.LOG_LEVEL = process.env.E2E_LOG_LEVEL ?? 'error';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['test/**/*.e2e-spec.ts'],
    fileParallelism: false,
    env: {
      NODE_ENV: 'test',
      DATABASE_URL:
        process.env.DATABASE_URL ??
        'mysql://root:cm9vdA==@127.0.0.1:3306/nestjs',
      REDIS_URL: process.env.REDIS_URL ?? 'redis://127.0.0.1:6379',
      JWT_SECRET:
        process.env.JWT_SECRET ?? 'test-jwt-secret-at-least-32-chars!!',
      JWT_EXPIRE_MINUTES: process.env.JWT_EXPIRE_MINUTES ?? '30',
      UPLOAD_DIR: process.env.UPLOAD_DIR ?? './upload',
      APP_URL: process.env.APP_URL ?? 'http://localhost:3000',
      CAPTCHA_ENABLED: process.env.CAPTCHA_ENABLED ?? 'true',
      LOG_LEVEL: process.env.LOG_LEVEL ?? 'error',
    },
  },
});
