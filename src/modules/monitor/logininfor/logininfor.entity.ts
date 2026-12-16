import { defineEntity, p } from '@mikro-orm/core';
import { LogininforRepository } from './logininfor.repository.js';

/** 系统访问记录 — sys_logininfor */
export const LogininforSchema = defineEntity({
  name: 'Logininfor',
  tableName: 'sys_logininfor',
  repository: () => LogininforRepository,
  indexes: [
    { name: 'idx_sys_logininfor_s', properties: ['status'] },
    { name: 'idx_sys_logininfor_lt', properties: ['loginTime'] },
  ],
  properties: {
    infoId: p.bigint('number').primary().autoincrement(),
    userName: p.string().length(50).default(''),
    ipaddr: p.string().length(128).default(''),
    loginLocation: p.string().length(255).default(''),
    browser: p.string().length(50).default(''),
    os: p.string().length(50).default(''),
    status: p.string().length(1).default('0').columnType('char(1)'),
    msg: p.string().length(255).default(''),
    loginTime: p.datetime().nullable(),
  },
});

export class Logininfor extends LogininforSchema.class {
  isSuccess(): boolean {
    return this.status === '0';
  }
}

LogininforSchema.setClass(Logininfor);
