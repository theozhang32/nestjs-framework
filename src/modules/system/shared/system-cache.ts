import { Cache, CACHE_MANAGER } from '@nestjs/cache-manager';
import { Inject, Injectable } from '@nestjs/common';
import {
  CAPTCHA_CODE_KEY,
  PWD_ERR_CNT_KEY,
  SYS_CONFIG_INDEX,
  SYS_CONFIG_KEY,
  SYS_DICT_INDEX,
  SYS_DICT_KEY,
} from './cache-keys.js';

/**
 * 系统域缓存封装：键前缀与若依一致；refresh 时通过索引清理旧键。
 * 底层是 @nestjs/cache-manager，当前为内存，后续换 Redis 无需改调用方。
 */
@Injectable()
export class SystemCache {
  constructor(@Inject(CACHE_MANAGER) private readonly cache: Cache) {}

  async getConfig(configKey: string): Promise<string | undefined> {
    return this.cache.get<string>(SYS_CONFIG_KEY + configKey);
  }

  async setConfig(configKey: string, value: string): Promise<void> {
    await this.cache.set(SYS_CONFIG_KEY + configKey, value, 0);
    await this.addToIndex(SYS_CONFIG_INDEX, configKey);
  }

  async delConfig(configKey: string): Promise<void> {
    await this.cache.del(SYS_CONFIG_KEY + configKey);
    await this.removeFromIndex(SYS_CONFIG_INDEX, configKey);
  }

  /** 清空 sys_config:* 后写入全量 */
  async replaceConfigs(entries: Array<{ key: string; value: string }>): Promise<void> {
    await this.clearIndexed(SYS_CONFIG_INDEX, SYS_CONFIG_KEY);
    for (const entry of entries) {
      await this.cache.set(SYS_CONFIG_KEY + entry.key, entry.value, 0);
    }
    await this.cache.set(
      SYS_CONFIG_INDEX,
      entries.map((entry) => entry.key),
      0,
    );
  }

  async getDict<T>(dictType: string): Promise<T | undefined> {
    return this.cache.get<T>(SYS_DICT_KEY + dictType);
  }

  async setDict<T>(dictType: string, value: T): Promise<void> {
    await this.cache.set(SYS_DICT_KEY + dictType, value, 0);
    await this.addToIndex(SYS_DICT_INDEX, dictType);
  }

  async delDict(dictType: string): Promise<void> {
    await this.cache.del(SYS_DICT_KEY + dictType);
    await this.removeFromIndex(SYS_DICT_INDEX, dictType);
  }

  async replaceDicts<T>(
    entries: Array<{ type: string; value: T }>,
  ): Promise<void> {
    await this.clearIndexed(SYS_DICT_INDEX, SYS_DICT_KEY);
    for (const entry of entries) {
      await this.cache.set(SYS_DICT_KEY + entry.type, entry.value, 0);
    }
    await this.cache.set(
      SYS_DICT_INDEX,
      entries.map((entry) => entry.type),
      0,
    );
  }

  async getPwdErrCnt(userName: string): Promise<number> {
    return (await this.cache.get<number>(PWD_ERR_CNT_KEY + userName)) ?? 0;
  }

  async setPwdErrCnt(userName: string, count: number): Promise<void> {
    await this.cache.set(PWD_ERR_CNT_KEY + userName, count, 0);
  }

  async clearPwdErrCnt(userName: string): Promise<void> {
    await this.cache.del(PWD_ERR_CNT_KEY + userName);
  }

  async getCaptcha(uuid: string): Promise<string | undefined> {
    return this.cache.get<string>(CAPTCHA_CODE_KEY + uuid);
  }

  async setCaptcha(uuid: string, code: string, ttlMs: number): Promise<void> {
    await this.cache.set(CAPTCHA_CODE_KEY + uuid, code, ttlMs);
  }

  async delCaptcha(uuid: string): Promise<void> {
    await this.cache.del(CAPTCHA_CODE_KEY + uuid);
  }

  private async clearIndexed(indexKey: string, prefix: string): Promise<void> {
    const keys = (await this.cache.get<string[]>(indexKey)) ?? [];
    if (keys.length > 0) {
      await this.cache.mdel(keys.map((key) => prefix + key));
    }
    await this.cache.del(indexKey);
  }

  private async addToIndex(indexKey: string, member: string): Promise<void> {
    const keys = (await this.cache.get<string[]>(indexKey)) ?? [];
    if (!keys.includes(member)) {
      keys.push(member);
      await this.cache.set(indexKey, keys, 0);
    }
  }

  private async removeFromIndex(indexKey: string, member: string): Promise<void> {
    const keys = (await this.cache.get<string[]>(indexKey)) ?? [];
    const next = keys.filter((key) => key !== member);
    if (next.length === keys.length) {
      return;
    }
    if (next.length === 0) {
      await this.cache.del(indexKey);
      return;
    }
    await this.cache.set(indexKey, next, 0);
  }
}
