import { defineEntity, p } from '@mikro-orm/core';
import { OperLogRepository } from './operlog.repository.js';

/** 操作日志 — sys_oper_log */
export const OperLogSchema = defineEntity({
  name: 'OperLog',
  tableName: 'sys_oper_log',
  repository: () => OperLogRepository,
  indexes: [
    { name: 'idx_sys_oper_log_bt', properties: ['businessType'] },
    { name: 'idx_sys_oper_log_s', properties: ['status'] },
    { name: 'idx_sys_oper_log_ot', properties: ['operTime'] },
  ],
  properties: {
    operId: p.bigint('number').primary().autoincrement(),
    title: p.string().length(50).default(''),
    businessType: p.integer().default(0),
    method: p.string().length(200).default(''),
    requestMethod: p.string().length(10).default(''),
    operatorType: p.integer().default(0),
    operName: p.string().length(50).default(''),
    deptName: p.string().length(50).default(''),
    operUrl: p.string().length(255).default(''),
    operIp: p.string().length(128).default(''),
    operLocation: p.string().length(255).default(''),
    operParam: p.string().length(2000).default(''),
    jsonResult: p.string().length(2000).default(''),
    status: p.integer().default(0),
    errorMsg: p.string().length(2000).default(''),
    operTime: p.datetime().nullable(),
    costTime: p.bigint('number').default(0),
  },
});

export class OperLog extends OperLogSchema.class {
  isSuccess(): boolean {
    return this.status === 0;
  }
}

OperLogSchema.setClass(OperLog);
