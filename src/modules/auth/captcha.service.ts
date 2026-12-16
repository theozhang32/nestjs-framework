import { Injectable } from '@nestjs/common';
import { randomBytes, randomInt } from 'node:crypto';
import { AppConfigService } from '../../core/config/app-config.service.js';
import { ConfigService } from '../system/config/config.service.js';
import { SystemCache } from '../system/shared/system-cache.js';

const CAPTCHA_TTL_MS = 2 * 60 * 1000;

export type CaptchaImage = {
  captchaEnabled: boolean;
  uuid?: string;
  img?: string;
};

@Injectable()
export class CaptchaService {
  constructor(
    private readonly cache: SystemCache,
    private readonly appConfig: AppConfigService,
    private readonly configs: ConfigService,
  ) {}

  /** 判断验证码是否开启 */
  async isEnabled(): Promise<boolean> {
    const fromDb = await this.configs.valueByKey('sys.account.captchaEnabled');
    if (fromDb === 'true' || fromDb === 'false') {
      return fromDb === 'true';
    }
    return this.appConfig.captchaEnabled;
  }

  /** 生成算术验证码并写入缓存 */
  async create(): Promise<CaptchaImage> {
    const enabled = await this.isEnabled();
    if (!enabled) {
      return { captchaEnabled: false };
    }
    const a = randomInt(1, 9);
    const b = randomInt(1, 9);
    const code = String(a + b);
    const uuid = randomBytes(16).toString('hex');
    await this.cache.setCaptcha(uuid, code.toLowerCase(), CAPTCHA_TTL_MS);
    // 简单 SVG，前端按契约当 Base64 图（无 data: 前缀）使用
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="100" height="40"><rect width="100%" height="100%" fill="#f5f5f5"/><text x="50%" y="55%" dominant-baseline="middle" text-anchor="middle" font-size="18" fill="#333">${a}+${b}=?</text></svg>`;
    const img = Buffer.from(svg).toString('base64');
    return { captchaEnabled: true, uuid, img };
  }

  /** 校验验证码，通过后立即失效 */
  async verify(uuid: string, code: string): Promise<boolean> {
    if (!(await this.isEnabled())) {
      return true;
    }
    if (!uuid || !code) {
      return false;
    }
    const expected = await this.cache.getCaptcha(uuid);
    await this.cache.delCaptcha(uuid);
    if (!expected) {
      return false;
    }
    return expected === code.trim().toLowerCase();
  }
}
