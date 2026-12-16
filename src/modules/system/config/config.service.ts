import { MikroORM, RequestContext } from '@mikro-orm/core';
import { Injectable, OnModuleInit, StreamableFile } from '@nestjs/common';
import { parseDateEnd, parseDateTime } from '../../../common/datetime.js';
import { excelFile, writeExcel } from '../../../common/excel/excel.js';
import { BizException } from '../../../common/errors/biz.exception.js';
import { GlobalErrorCodes } from '../../../common/errors/global-error-codes.js';
import { SystemErrorCodes } from '../error-codes.js';
import { SystemCache } from '../shared/system-cache.js';
import { configExportColumns } from './config.excel.js';
import { toConfigView, ConfigView } from './config.mapper.js';
import { ConfigRepository } from './config.repository.js';
import {
  CreateConfig,
  ConfigListQuery,
  UpdateConfig,
} from './config.schemas.js';

const EXPORT_PAGE_SIZE = 10_000;

@Injectable()
export class ConfigService implements OnModuleInit {
  constructor(
    private readonly orm: MikroORM,
    private readonly configs: ConfigRepository,
    private readonly cache: SystemCache,
  ) {}

  /** 应用启动时把参数加载进缓存。 */
  async onModuleInit(): Promise<void> {
    await RequestContext.create(this.orm.em, () => this.refreshCache());
  }

  /** 按条件分页查询参数。 */
  async list(query: ConfigListQuery) {
    this.assertRange(query.beginTime, query.endTime);
    const [rows, total] = await this.configs.findPage(query);
    return { rows: rows.map(toConfigView), total };
  }

  /** 按当前筛选导出参数 Excel。 */
  async export(query: ConfigListQuery): Promise<StreamableFile> {
    this.assertRange(query.beginTime, query.endTime);
    const [rows] = await this.configs.findPage({
      ...query,
      pageNum: 1,
      pageSize: EXPORT_PAGE_SIZE,
    });
    const buffer = await writeExcel(
      '参数数据',
      configExportColumns,
      rows.map(toConfigView),
    );
    return excelFile(buffer, '参数数据.xlsx');
  }

  /** 查询参数详情。 */
  async findOne(configId: number): Promise<ConfigView> {
    return toConfigView(await this.require(configId));
  }

  /** 按键名读取参数值，优先走缓存。 */
  async valueByKey(configKey: string): Promise<string> {
    const cached = await this.cache.getConfig(configKey);
    if (cached != null) {
      return cached;
    }
    const row = await this.configs.findByKey(configKey);
    if (!row) {
      return '';
    }
    await this.cache.setConfig(configKey, row.configValue);
    return row.configValue;
  }

  /** 新增参数并写入缓存。 */
  async create(input: CreateConfig, operatorName = ''): Promise<void> {
    await this.assertUnique(input.configKey, input.configName);
    await this.configs.add({
      configName: input.configName,
      configKey: input.configKey,
      configValue: input.configValue,
      configType: input.configType,
      remark: input.remark ?? null,
      operatorName,
    });
    await this.cache.setConfig(input.configKey, input.configValue);
  }

  /** 修改参数并更新缓存。 */
  async update(input: UpdateConfig, operatorName = ''): Promise<void> {
    const current = await this.require(input.configId);
    await this.assertUnique(input.configKey, input.configName, input.configId);
    await this.configs.update(input.configId, {
      configName: input.configName,
      configKey: input.configKey,
      configValue: input.configValue,
      configType: input.configType,
      remark: input.remark ?? null,
      operatorName,
    });
    if (current.configKey !== input.configKey) {
      await this.cache.delConfig(current.configKey);
    }
    await this.cache.setConfig(input.configKey, input.configValue);
  }

  /** 删除参数并清除缓存。 */
  async remove(configIds: number[]): Promise<void> {
    for (const configId of configIds) {
      const config = await this.require(configId);
      if (config.configType === 'Y') {
        throw new BizException(SystemErrorCodes.CONFIG_BUILTIN_DELETE_DENIED, config.configKey);
      }
      await this.configs.deleteById(configId);
      await this.cache.delConfig(config.configKey);
    }
  }

  /** 用库中全部参数重建缓存。 */
  async refreshCache(): Promise<void> {
    const rows = await this.configs.listAll();
    await this.cache.replaceConfigs(
      rows.map((row) => ({ key: row.configKey, value: row.configValue })),
    );
  }

  private async require(configId: number) {
    const config = await this.configs.findById(configId);
    if (!config) {
      throw new BizException(SystemErrorCodes.CONFIG_NOT_EXISTS);
    }
    return config;
  }

  private async assertUnique(
    configKey: string,
    configName: string,
    configId?: number,
  ) {
    const existing = await this.configs.findByKey(configKey);
    if (existing && existing.configId !== configId) {
      throw new BizException(
        SystemErrorCodes.CONFIG_KEY_DUPLICATE,
        configId == null ? '新增' : '修改',
        configName,
      );
    }
  }

  private assertRange(begin?: string, end?: string) {
    try {
      if (begin) {
        parseDateTime(begin);
      }
      if (end) {
        parseDateEnd(end);
      }
    } catch {
      throw new BizException(GlobalErrorCodes.TIME_FORMAT_INVALID);
    }
  }
}
