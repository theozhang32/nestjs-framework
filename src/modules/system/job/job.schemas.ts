import { z } from 'zod';
import { optionalText } from '../../../common/schemas/ids.js';
import { pageQuerySchema } from '../../../common/schemas/page.query.js';

function optionalStatus(description: string) {
  return z
    .preprocess(
      (value) => (value === '' || value == null ? undefined : value),
      z.enum(['0', '1']).optional(),
    )
    .meta({ description, example: '0' });
}

const jobNameQuery = optionalText.meta({
  description: '任务名称',
  example: '系统默认（无参）',
});
const jobGroupQuery = optionalText.meta({
  description: '任务组名',
  example: 'DEFAULT',
});
const invokeTargetQuery = optionalText.meta({
  description: '调用目标字符串',
  example: 'ryTask.ryNoParams',
});

export const jobListQuerySchema = pageQuerySchema.extend({
  jobName: jobNameQuery,
  jobGroup: jobGroupQuery,
  status: optionalStatus('任务状态（0 正常 1 暂停）'),
  invokeTarget: invokeTargetQuery,
});
export type JobListQuery = z.infer<typeof jobListQuerySchema>;

export const jobLogListQuerySchema = pageQuerySchema.extend({
  jobName: jobNameQuery,
  jobGroup: jobGroupQuery,
  status: optionalStatus('执行状态（0 正常 1 失败）'),
  invokeTarget: invokeTargetQuery,
  beginTime: optionalText.meta({
    description: '开始时间',
    example: '2024-01-01',
  }),
  endTime: optionalText.meta({
    description: '结束时间',
    example: '2024-12-31',
  }),
});
export type JobLogListQuery = z.infer<typeof jobLogListQuerySchema>;

const jobFields = {
  jobName: z.string().trim().min(1).max(64).meta({
    description: '任务名称',
    example: '系统默认（无参）',
  }),
  jobGroup: z.string().trim().min(1).max(64).default('DEFAULT').meta({
    description: '任务组名',
    example: 'DEFAULT',
  }),
  invokeTarget: z.string().trim().min(1).max(500).meta({
    description: '调用目标字符串',
    example: 'ryTask.ryNoParams',
  }),
  cronExpression: z.string().trim().min(1).max(255).meta({
    description: 'cron 执行表达式',
    example: '0/10 * * * * ?',
  }),
  misfirePolicy: z.enum(['0', '1', '2', '3']).default('3').meta({
    description:
      '计划策略（0 默认 1 立即触发执行 2 触发一次执行 3 不触发立即执行）',
    example: '3',
  }),
  concurrent: z.enum(['0', '1']).default('1').meta({
    description: '是否并发执行（0 允许 1 禁止）',
    example: '1',
  }),
  remark: z.string().trim().max(500).nullable().optional().meta({
    description: '备注',
  }),
};

export const createJobSchema = z.object(jobFields);
export type CreateJob = z.infer<typeof createJobSchema>;

export const updateJobSchema = z.object({
  jobId: z
    .number()
    .int()
    .positive()
    .meta({ description: '任务 ID', example: 1 }),
  status: z.enum(['0', '1']).meta({
    description: '任务状态（0 正常 1 暂停）',
    example: '0',
  }),
  ...jobFields,
});
export type UpdateJob = z.infer<typeof updateJobSchema>;

export const changeJobStatusSchema = z.object({
  jobId: z
    .number()
    .int()
    .positive()
    .meta({ description: '任务 ID', example: 1 }),
  status: z.enum(['0', '1']).meta({
    description: '任务状态（0 正常 1 暂停）',
    example: '1',
  }),
});
export type ChangeJobStatus = z.infer<typeof changeJobStatusSchema>;

export const runJobSchema = z.object({
  jobId: z
    .number()
    .int()
    .positive()
    .meta({ description: '任务 ID', example: 1 }),
  jobGroup: z.string().trim().max(64).optional().meta({
    description: '任务组名',
    example: 'DEFAULT',
  }),
});
export type RunJob = z.infer<typeof runJobSchema>;

const dateTimeExample = '2024-01-01 12:00:00';

/** 定时任务响应 */
export const jobViewSchema = z.object({
  jobId: z.number().int().meta({ description: '任务 ID', example: 1 }),
  jobName: z.string().meta({
    description: '任务名称',
    example: '系统默认（无参）',
  }),
  jobGroup: z.string().meta({ description: '任务组名', example: 'DEFAULT' }),
  invokeTarget: z.string().meta({
    description: '调用目标字符串',
    example: 'ryTask.ryNoParams',
  }),
  cronExpression: z.string().meta({
    description: 'cron 执行表达式',
    example: '0/10 * * * * ?',
  }),
  misfirePolicy: z.string().meta({
    description:
      '计划策略（0 默认 1 立即触发执行 2 触发一次执行 3 不触发立即执行）',
    example: '3',
  }),
  concurrent: z.string().meta({
    description: '是否并发执行（0 允许 1 禁止）',
    example: '1',
  }),
  status: z.string().meta({
    description: '任务状态（0 正常 1 暂停）',
    example: '0',
  }),
  nextValidTime: z.string().nullable().meta({
    description: '下次执行时间',
    example: dateTimeExample,
  }),
  createBy: z.string().meta({ description: '创建者', example: 'admin' }),
  createTime: z.string().nullable().meta({
    description: '创建时间',
    example: dateTimeExample,
  }),
  updateBy: z.string().meta({ description: '更新者', example: 'admin' }),
  updateTime: z.string().nullable().meta({
    description: '更新时间',
    example: dateTimeExample,
  }),
  remark: z.string().nullable().meta({ description: '备注' }),
});

/** 调度日志响应 */
export const jobLogViewSchema = z.object({
  jobLogId: z.number().int().meta({ description: '日志序号', example: 1 }),
  jobName: z.string().meta({
    description: '任务名称',
    example: '系统默认（无参）',
  }),
  jobGroup: z.string().meta({ description: '任务组名', example: 'DEFAULT' }),
  invokeTarget: z.string().meta({
    description: '调用目标字符串',
    example: 'ryTask.ryNoParams',
  }),
  jobMessage: z.string().nullable().meta({
    description: '日志信息',
    example: '任务执行成功',
  }),
  status: z.string().meta({
    description: '执行状态（0 正常 1 失败）',
    example: '0',
  }),
  exceptionInfo: z.string().meta({ description: '异常信息', example: '' }),
  startTime: z.string().nullable().meta({
    description: '开始时间',
    example: dateTimeExample,
  }),
  endTime: z.string().nullable().meta({
    description: '结束时间',
    example: dateTimeExample,
  }),
  createTime: z.string().nullable().meta({
    description: '创建时间',
    example: dateTimeExample,
  }),
});
