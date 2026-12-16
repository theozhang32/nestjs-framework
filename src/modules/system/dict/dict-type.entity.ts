import { defineEntity, p } from '@mikro-orm/core';
import {
  auditedProperties,
  remarkProperties,
} from '../../../common/entities/audited.properties.js';
import { DictTypeRepository } from './dict-type.repository.js';

/** 字典类型（聚合根）— sys_dict_type */
export const DictTypeSchema = defineEntity({
  name: 'DictType',
  tableName: 'sys_dict_type',
  repository: () => DictTypeRepository,
  uniques: [{ properties: ['dictType'] }],
  properties: {
    dictId: p.bigint('number').primary().autoincrement(),
    dictName: p.string().length(100).default(''),
    dictType: p.string().length(100).default(''),
    status: p.string().length(1).default('0').columnType('char(1)'),
    ...auditedProperties,
    ...remarkProperties,
  },
});

export class DictType extends DictTypeSchema.class {
  isEnabled(): boolean {
    return this.status === '0';
  }
}

DictTypeSchema.setClass(DictType);
