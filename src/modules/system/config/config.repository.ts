import {
  FilterQuery,
  UniqueConstraintViolationException,
} from '@mikro-orm/core';
import { EntityRepository } from '@mikro-orm/mysql';
import { parseDateEnd, parseDateTime } from '../../../common/datetime.js';
import { BizException } from '../../../common/errors/biz.exception.js';
import { SystemErrorCodes } from '../error-codes.js';
import { likeContains } from '../../../common/orm/like.js';
import { resolveOrder } from '../../../common/orm/order.js';
import { Config } from './config.entity.js';
import { ConfigListQuery } from './config.schemas.js';

const CONFIG_ORDER = [
  'configId',
  'configName',
  'configKey',
  'configType',
  'createTime',
] as const;

export type ConfigWrite = {
  configName: string;
  configKey: string;
  configValue: string;
  configType: string;
  remark: string | null;
  operatorName: string;
};

export class ConfigRepository extends EntityRepository<Config> {
  findPage(query: ConfigListQuery): Promise<[Config[], number]> {
    let where: FilterQuery<Config> = {
      ...(query.configName
        ? { configName: { $like: likeContains(query.configName) } }
        : {}),
      ...(query.configKey
        ? { configKey: { $like: likeContains(query.configKey) } }
        : {}),
      ...(query.configType ? { configType: query.configType } : {}),
    };
    const createTime = this.createTimeRange(query.beginTime, query.endTime);
    if (createTime) {
      where = { $and: [where, { createTime }] };
    }
    return this.findAndCount(where, {
      limit: query.pageSize,
      offset: (query.pageNum - 1) * query.pageSize,
      orderBy: resolveOrder(query.orderByColumn, query.isAsc, CONFIG_ORDER, {
        configId: 'asc',
      }),
    });
  }

  listAll(): Promise<Config[]> {
    return this.findAll({ orderBy: { configId: 'asc' } });
  }

  findById(configId: number): Promise<Config | null> {
    return this.findOne({ configId });
  }

  findByKey(configKey: string): Promise<Config | null> {
    return this.findOne({ configKey });
  }

  async add(input: ConfigWrite): Promise<Config> {
    const config = this.create({
      configName: input.configName,
      configKey: input.configKey,
      configValue: input.configValue,
      configType: input.configType,
      createBy: input.operatorName,
      createTime: new Date(),
      updateBy: '',
      remark: input.remark,
    });
    try {
      await this.em.flush();
    } catch (error) {
      this.rethrowUnique(error);
    }
    return config;
  }

  async update(configId: number, input: ConfigWrite): Promise<boolean> {
    const config = await this.findById(configId);
    if (!config) {
      return false;
    }
    config.configName = input.configName;
    config.configKey = input.configKey;
    config.configValue = input.configValue;
    config.configType = input.configType;
    config.remark = input.remark;
    config.updateBy = input.operatorName;
    config.updateTime = new Date();
    try {
      await this.em.flush();
    } catch (error) {
      this.rethrowUnique(error);
    }
    return true;
  }

  deleteById(configId: number): Promise<number> {
    return this.nativeDelete({ configId });
  }

  private createTimeRange(begin?: string, end?: string) {
    if (!begin && !end) {
      return undefined;
    }
    return {
      ...(begin ? { $gte: parseDateTime(begin) } : {}),
      ...(end ? { $lte: parseDateEnd(end) } : {}),
    };
  }

  private rethrowUnique(error: unknown): never {
    if (error instanceof UniqueConstraintViolationException) {
      throw new BizException(SystemErrorCodes.CONFIG_KEY_EXISTS);
    }
    throw error;
  }
}
