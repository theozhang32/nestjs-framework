import { z } from 'zod';
import { optionalText } from '../../../common/schemas/ids.js';
import { pageQuerySchema } from '../../../common/schemas/page.query.js';

export const dictTypeListQuerySchema = pageQuerySchema.extend({
  dictName: optionalText,
  dictType: optionalText,
  status: z.enum(['0', '1']).optional(),
  beginTime: optionalText,
  endTime: optionalText,
});

export type DictTypeListQuery = z.infer<typeof dictTypeListQuerySchema>;

const dictTypeFields = {
  dictName: z.string().trim().min(1).max(100),
  dictType: z.string().trim().min(1).max(100),
  status: z.enum(['0', '1']).default('0'),
  remark: z.string().trim().max(500).nullable().optional(),
};

export const createDictTypeSchema = z.object(dictTypeFields);
export type CreateDictType = z.infer<typeof createDictTypeSchema>;

export const updateDictTypeSchema = z.object({
  dictId: z.number().int().positive(),
  ...dictTypeFields,
});
export type UpdateDictType = z.infer<typeof updateDictTypeSchema>;

export const dictDataListQuerySchema = pageQuerySchema.extend({
  dictType: optionalText,
  dictLabel: optionalText,
  status: z.enum(['0', '1']).optional(),
});

export type DictDataListQuery = z.infer<typeof dictDataListQuerySchema>;

const dictDataFields = {
  dictSort: z.number().int().default(0),
  dictLabel: z.string().trim().min(1).max(100),
  dictValue: z.string().trim().min(1).max(100),
  dictType: z.string().trim().min(1).max(100),
  cssClass: z.string().trim().max(100).nullable().optional(),
  listClass: z.string().trim().max(100).nullable().optional(),
  isDefault: z.enum(['Y', 'N']).default('N'),
  status: z.enum(['0', '1']).default('0'),
  remark: z.string().trim().max(500).nullable().optional(),
};

export const createDictDataSchema = z.object(dictDataFields);
export type CreateDictData = z.infer<typeof createDictDataSchema>;

export const updateDictDataSchema = z.object({
  dictCode: z.number().int().positive(),
  ...dictDataFields,
});
export type UpdateDictData = z.infer<typeof updateDictDataSchema>;
