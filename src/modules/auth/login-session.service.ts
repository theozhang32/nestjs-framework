import { Cache, CACHE_MANAGER } from '@nestjs/cache-manager';
import { Inject, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { AppConfigService } from '../../core/config/app-config.service.js';
import {
  LOGIN_TOKEN_KEY,
  ONLINE_SESSIONS_KEY,
} from '../system/shared/cache-keys.js';
import {
  type CreateLoginSessionInput,
  type LoginSession,
} from './login-session.js';

/**
 * 登录会话缓存：login_tokens:{uuid} + online:sessions 索引。
 * 只依赖 CACHE_MANAGER，后续换 Redis 无需改调用方。
 */
@Injectable()
export class LoginSessionService {
  constructor(
    @Inject(CACHE_MANAGER) private readonly cache: Cache,
    private readonly appConfig: AppConfigService,
  ) {}

  /** 创建登录会话并写入缓存 */
  async create(input: CreateLoginSessionInput): Promise<LoginSession> {
    const tokenId = randomUUID();
    const loginTime = Date.now();
    const ttlMs = this.appConfig.jwtExpireMinutes * 60 * 1000;
    const { browser, os } = parseUserAgent(input.userAgent);
    const session: LoginSession = {
      tokenId,
      userId: input.userId,
      userName: input.userName,
      deptName: input.deptName ?? '',
      ipaddr: input.ipaddr,
      loginLocation: guessLoginLocation(input.ipaddr),
      browser,
      os,
      loginTime,
      expireTime: loginTime + ttlMs,
    };
    await this.cache.set(LOGIN_TOKEN_KEY + tokenId, session, ttlMs);
    await this.addToIndex(tokenId);
    return session;
  }

  /** 按令牌标识读取登录会话 */
  async get(tokenId: string): Promise<LoginSession | undefined> {
    if (!tokenId) {
      return undefined;
    }
    return this.cache.get<LoginSession>(LOGIN_TOKEN_KEY + tokenId);
  }

  /** 删除登录会话及其在线索引 */
  async remove(tokenId: string): Promise<void> {
    if (!tokenId) {
      return;
    }
    await this.cache.del(LOGIN_TOKEN_KEY + tokenId);
    await this.removeFromIndex(tokenId);
  }

  /**
   * 列出仍存活的会话；索引里过期残留会顺带清掉。
   */
  async list(filter?: {
    ipaddr?: string;
    userName?: string;
  }): Promise<LoginSession[]> {
    const tokenIds = (await this.cache.get<string[]>(ONLINE_SESSIONS_KEY)) ?? [];
    if (tokenIds.length === 0) {
      return [];
    }

    const alive: LoginSession[] = [];
    const stale: string[] = [];
    for (const tokenId of tokenIds) {
      const session = await this.get(tokenId);
      if (!session) {
        stale.push(tokenId);
        continue;
      }
      if (filter?.ipaddr && filter.ipaddr !== session.ipaddr) {
        continue;
      }
      if (filter?.userName && filter.userName !== session.userName) {
        continue;
      }
      alive.push(session);
    }

    if (stale.length > 0) {
      const next = tokenIds.filter((id) => !stale.includes(id));
      if (next.length === 0) {
        await this.cache.del(ONLINE_SESSIONS_KEY);
      } else {
        await this.cache.set(ONLINE_SESSIONS_KEY, next, 0);
      }
    }

    // 新登录在索引末尾；列表按登录时间倒序更贴近若依 reverse 后的观感
    alive.sort((a, b) => b.loginTime - a.loginTime);
    return alive;
  }

  private async addToIndex(tokenId: string): Promise<void> {
    const keys = (await this.cache.get<string[]>(ONLINE_SESSIONS_KEY)) ?? [];
    if (!keys.includes(tokenId)) {
      keys.push(tokenId);
      await this.cache.set(ONLINE_SESSIONS_KEY, keys, 0);
    }
  }

  private async removeFromIndex(tokenId: string): Promise<void> {
    const keys = (await this.cache.get<string[]>(ONLINE_SESSIONS_KEY)) ?? [];
    const next = keys.filter((id) => id !== tokenId);
    if (next.length === keys.length) {
      return;
    }
    if (next.length === 0) {
      await this.cache.del(ONLINE_SESSIONS_KEY);
      return;
    }
    await this.cache.set(ONLINE_SESSIONS_KEY, next, 0);
  }
}

function parseUserAgent(userAgent?: string): { browser: string; os: string } {
  if (!userAgent) {
    return { browser: '', os: '' };
  }
  const ua = userAgent;

  let os = 'Unknown';
  if (ua.includes('Windows')) os = 'Windows';
  else if (ua.includes('Mac OS') || ua.includes('Macintosh')) os = 'Mac OS X';
  else if (ua.includes('Android')) os = 'Android';
  else if (ua.includes('iPhone') || ua.includes('iPad')) os = 'iOS';
  else if (ua.includes('Linux')) os = 'Linux';

  let browser = 'Unknown';
  if (ua.includes('Edg/')) browser = 'Edge';
  else if (ua.includes('Chrome/')) browser = 'Chrome';
  else if (ua.includes('Firefox/')) browser = 'Firefox';
  else if (ua.includes('Safari/') && !ua.includes('Chrome/')) browser = 'Safari';
  else if (ua.includes('MSIE') || ua.includes('Trident/')) browser = 'IE';

  return { browser, os };
}

function guessLoginLocation(ip: string): string {
  if (
    ip === '127.0.0.1' ||
    ip === '::1' ||
    ip.startsWith('192.168.') ||
    ip.startsWith('10.') ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(ip)
  ) {
    return '内网IP';
  }
  return '';
}
