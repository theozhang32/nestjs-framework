import { z } from 'zod';
import { optionalText } from '../../../common/schemas/ids.js';
import { pageQuerySchema } from '../../../common/schemas/page.query.js';

export const configListQuerySchema = pageQuerySchema.extend({
  configName: optionalText.meta({
    description: '参数名称',
    example: '主框架页-默认皮肤样式名称',
  }),
  configKey: optionalText.meta({
    description: '参数键名',
    example: 'sys.index.skinName',
  }),
  configType: z
    .enum(['Y', 'N'])
    .optional()
    .meta({ description: '系统内置（Y是 N否）', example: 'Y' }),
  beginTime: optionalText.meta({
    description: '开始时间',
    example: '2024-01-01',
  }),
  endTime: optionalText.meta({
    description: '结束时间',
    example: '2024-12-31',
  }),
});

export type ConfigListQuery = z.infer<typeof configListQuerySchema>;

const configFields = {
  configName: z
    .string()
    .trim()
    .min(1)
    .max(100)
    .meta({ description: '参数名称', example: '主框架页-默认皮肤样式名称' }),
  configKey: z
    .string()
    .trim()
    .min(1)
    .max(100)
    .meta({ description: '参数键名', example: 'sys.index.skinName' }),
  configValue: z
    .string()
    .trim()
    .max(500)
    .default('')
    .meta({ description: '参数键值', example: 'skin-blue' }),
  configType: z
    .enum(['Y', 'N'])
    .default('N')
    .meta({ description: '系统内置（Y是 N否）', example: 'N' }),
  remark: z
    .string()
    .trim()
    .max(500)
    .nullable()
    .optional()
    .meta({ description: '备注' }),
};

export const createConfigSchema = z.object(configFields);
export type CreateConfig = z.infer<typeof createConfigSchema>;

export const updateConfigSchema = z.object({
  configId: z
    .number()
    .int()
    .positive()
    .meta({ description: '参数主键', example: 1 }),
  ...configFields,
});
export type UpdateConfig = z.infer<typeof updateConfigSchema>;

/** 参数响应 */
export const configViewSchema = z.object({
  configId: z.number().int().meta({ description: '参数主键', example: 1 }),
  configName: z
    .string()
    .meta({ description: '参数名称', example: '主框架页-默认皮肤样式名称' }),
  configKey: z
    .string()
    .meta({ description: '参数键名', example: 'sys.index.skinName' }),
  configValue: z
    .string()
    .meta({ description: '参数键值', example: 'skin-blue' }),
  configType: z
    .enum(['Y', 'N'])
    .meta({ description: '系统内置（Y是 N否）', example: 'Y' }),
  createBy: z.string().meta({ description: '创建者', example: 'admin' }),
  createTime: z
    .string()
    .nullable()
    .meta({ description: '创建时间', example: '2024-01-01 12:00:00' }),
  updateBy: z.string().meta({ description: '更新者', example: 'admin' }),
  updateTime: z
    .string()
    .nullable()
    .meta({ description: '更新时间', example: '2024-01-01 12:00:00' }),
  remark: z.string().nullable().meta({ description: '备注' }),
});
