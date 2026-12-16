import { z } from 'zod';
import { optionalText } from '../../../common/schemas/ids.js';
import { pageQuerySchema } from '../../../common/schemas/page.query.js';

export const dictTypeListQuerySchema = pageQuerySchema.extend({
  dictName: optionalText.meta({ description: '字典名称', example: '用户性别' }),
  dictType: optionalText.meta({
    description: '字典类型',
    example: 'sys_user_sex',
  }),
  status: z
    .enum(['0', '1'])
    .optional()
    .meta({ description: '状态（0 正常 1 停用）', example: '0' }),
  beginTime: optionalText.meta({
    description: '开始时间',
    example: '2026-01-01',
  }),
  endTime: optionalText.meta({
    description: '结束时间',
    example: '2026-01-31',
  }),
});

export type DictTypeListQuery = z.infer<typeof dictTypeListQuerySchema>;

const dictTypeFields = {
  dictName: z.string().trim().min(1).max(100).meta({
    description: '字典名称',
    example: '用户性别',
  }),
  dictType: z.string().trim().min(1).max(100).meta({
    description: '字典类型',
    example: 'sys_user_sex',
  }),
  status: z.enum(['0', '1']).default('0').meta({
    description: '状态（0 正常 1 停用）',
    example: '0',
  }),
  remark: z.string().trim().max(500).nullable().optional().meta({
    description: '备注',
    example: '用户性别列表',
  }),
};

export const createDictTypeSchema = z.object(dictTypeFields);
export type CreateDictType = z.infer<typeof createDictTypeSchema>;

export const updateDictTypeSchema = z.object({
  dictId: z
    .number()
    .int()
    .positive()
    .meta({ description: '字典主键', example: 1 }),
  ...dictTypeFields,
});
export type UpdateDictType = z.infer<typeof updateDictTypeSchema>;

export const dictDataListQuerySchema = pageQuerySchema.extend({
  dictType: optionalText.meta({
    description: '字典类型',
    example: 'sys_user_sex',
  }),
  dictLabel: optionalText.meta({ description: '字典标签', example: '男' }),
  status: z
    .enum(['0', '1'])
    .optional()
    .meta({ description: '状态（0 正常 1 停用）', example: '0' }),
});

export type DictDataListQuery = z.infer<typeof dictDataListQuerySchema>;

const dictDataFields = {
  dictSort: z.number().int().default(0).meta({
    description: '字典排序',
    example: 1,
  }),
  dictLabel: z.string().trim().min(1).max(100).meta({
    description: '字典标签',
    example: '男',
  }),
  dictValue: z.string().trim().min(1).max(100).meta({
    description: '字典键值',
    example: '0',
  }),
  dictType: z.string().trim().min(1).max(100).meta({
    description: '字典类型',
    example: 'sys_user_sex',
  }),
  cssClass: z.string().trim().max(100).nullable().optional().meta({
    description: '样式属性',
    example: '',
  }),
  listClass: z.string().trim().max(100).nullable().optional().meta({
    description: '回显样式',
    example: 'default',
  }),
  isDefault: z.enum(['Y', 'N']).default('N').meta({
    description: '是否默认（Y 是 N 否）',
    example: 'N',
  }),
  status: z.enum(['0', '1']).default('0').meta({
    description: '状态（0 正常 1 停用）',
    example: '0',
  }),
  remark: z.string().trim().max(500).nullable().optional().meta({
    description: '备注',
    example: '',
  }),
};

export const createDictDataSchema = z.object(dictDataFields);
export type CreateDictData = z.infer<typeof createDictDataSchema>;

export const updateDictDataSchema = z.object({
  dictCode: z
    .number()
    .int()
    .positive()
    .meta({ description: '字典编码', example: 1 }),
  ...dictDataFields,
});
export type UpdateDictData = z.infer<typeof updateDictDataSchema>;

const dateTimeExample = '2026-01-01 12:00:00';

export const dictTypeViewSchema = z.object({
  dictId: z.number().int().meta({ description: '字典主键', example: 1 }),
  dictName: z.string().meta({ description: '字典名称', example: '用户性别' }),
  dictType: z
    .string()
    .meta({ description: '字典类型', example: 'sys_user_sex' }),
  status: z.string().meta({
    description: '状态（0 正常 1 停用）',
    example: '0',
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
  remark: z.string().nullable().meta({
    description: '备注',
    example: '用户性别列表',
  }),
});

export const dictDataViewSchema = z.object({
  dictCode: z.number().int().meta({ description: '字典编码', example: 1 }),
  dictSort: z.number().int().meta({ description: '字典排序', example: 1 }),
  dictLabel: z.string().meta({ description: '字典标签', example: '男' }),
  dictValue: z.string().meta({ description: '字典键值', example: '0' }),
  dictType: z
    .string()
    .meta({ description: '字典类型', example: 'sys_user_sex' }),
  cssClass: z
    .string()
    .nullable()
    .meta({ description: '样式属性', example: '' }),
  listClass: z
    .string()
    .nullable()
    .meta({ description: '回显样式', example: 'default' }),
  isDefault: z.string().meta({
    description: '是否默认（Y 是 N 否）',
    example: 'N',
  }),
  status: z.string().meta({
    description: '状态（0 正常 1 停用）',
    example: '0',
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
  remark: z.string().nullable().meta({ description: '备注', example: '' }),
});
