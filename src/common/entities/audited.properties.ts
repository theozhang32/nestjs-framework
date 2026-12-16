import { p } from '@mikro-orm/core';

/** 若依公共审计字段：create_by / create_time / update_by / update_time */
export const auditedProperties = {
  createBy: p.string().length(64).default(''),
  createTime: p.datetime().nullable(),
  updateBy: p.string().length(64).default(''),
  updateTime: p.datetime().nullable(),
} as const;

/** 软删标志：0 存在，2 删除 */
export const softDeleteProperties = {
  delFlag: p.string().length(1).default('0').columnType('char(1)'),
} as const;

/** 备注 */
export const remarkProperties = {
  remark: p.string().length(500).nullable(),
} as const;
