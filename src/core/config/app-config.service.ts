import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from './env.schema.js';

/** 类型化应用配置：数据库、Redis、JWT、上传目录、验证码开关 */
@Injectable()
export class AppConfigService {
  constructor(private readonly config: ConfigService<Env, true>) {}

  get port(): number {
    return this.config.get('PORT', { infer: true });
  }

  get databaseUrl(): string {
    return this.config.get('DATABASE_URL', { infer: true });
  }

  get redisUrl(): string {
    return this.config.get('REDIS_URL', { infer: true });
  }

  get jwtSecret(): string {
    return this.config.get('JWT_SECRET', { infer: true });
  }

  get jwtExpireMinutes(): number {
    return this.config.get('JWT_EXPIRE_MINUTES', { infer: true });
  }

  get loginMaxRetry(): number {
    return this.config.get('LOGIN_MAX_RETRY', { infer: true });
  }

  get uploadDir(): string {
    return this.config.get('UPLOAD_DIR', { infer: true });
  }

  get appUrl(): string {
    return this.config.get('APP_URL', { infer: true });
  }

  get captchaEnabled(): boolean {
    return this.config.get('CAPTCHA_ENABLED', { infer: true });
  }

  get logLevel(): string | undefined {
    return this.config.get('LOG_LEVEL', { infer: true });
  }
}
