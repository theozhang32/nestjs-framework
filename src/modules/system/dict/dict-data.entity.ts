import { defineEntity, p } from '@mikro-orm/core';
import {
  auditedProperties,
  remarkProperties,
} from '../../../common/entities/audited.properties.js';
import { DictDataRepository } from './dict-data.repository.js';

/**
 * 字典数据 — sys_dict_data
 * 通过 dict_type 字符串关联字典类型（无 FK，与若依一致）。
 */
export const DictDataSchema = defineEntity({
  name: 'DictData',
  tableName: 'sys_dict_data',
  repository: () => DictDataRepository,
  uniques: [{ name: 'uk_dict_type_value', properties: ['dictType', 'dictValue'] }],
  properties: {
    dictCode: p.bigint('number').primary().autoincrement(),
    dictSort: p.integer().default(0),
    dictLabel: p.string().length(100).default(''),
    dictValue: p.string().length(100).default(''),
    dictType: p.string().length(100).default(''),
    cssClass: p.string().length(100).nullable(),
    listClass: p.string().length(100).nullable(),
    isDefault: p.string().length(1).default('N').columnType('char(1)'),
    status: p.string().length(1).default('0').columnType('char(1)'),
    ...auditedProperties,
    ...remarkProperties,
  },
});

export class DictData extends DictDataSchema.class {
  isEnabled(): boolean {
    return this.status === '0';
  }

  isDefaultValue(): boolean {
    return this.isDefault === 'Y';
  }
}

DictDataSchema.setClass(DictData);
