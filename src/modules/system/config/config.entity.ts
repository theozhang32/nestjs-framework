import { defineEntity, p } from '@mikro-orm/core';
import {
  auditedProperties,
  remarkProperties,
} from '../../../common/entities/audited.properties.js';
import { ConfigRepository } from './config.repository.js';

/** 参数配置 — sys_config */
export const ConfigSchema = defineEntity({
  name: 'Config',
  tableName: 'sys_config',
  repository: () => ConfigRepository,
  properties: {
    configId: p.integer().primary().autoincrement(),
    configName: p.string().length(100).default(''),
    configKey: p.string().length(100).default(''),
    configValue: p.string().length(500).default(''),
    configType: p.string().length(1).default('N').columnType('char(1)'),
    ...auditedProperties,
    ...remarkProperties,
  },
});

export class Config extends ConfigSchema.class {
  /** 系统内置参数不可随意删改语义由业务层约束 */
  isBuiltIn(): boolean {
    return this.configType === 'Y';
  }
}

ConfigSchema.setClass(Config);
