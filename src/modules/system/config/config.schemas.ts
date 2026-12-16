import { z } from 'zod';
import { optionalText } from '../../../common/schemas/ids.js';
import { pageQuerySchema } from '../../../common/schemas/page.query.js';

export const configListQuerySchema = pageQuerySchema.extend({
  configName: optionalText,
  configKey: optionalText,
  configType: z.enum(['Y', 'N']).optional(),
  beginTime: optionalText,
  endTime: optionalText,
});

export type ConfigListQuery = z.infer<typeof configListQuerySchema>;

const configFields = {
  configName: z.string().trim().min(1).max(100),
  configKey: z.string().trim().min(1).max(100),
  configValue: z.string().trim().max(500).default(''),
  configType: z.enum(['Y', 'N']).default('N'),
  remark: z.string().trim().max(500).nullable().optional(),
};

export const createConfigSchema = z.object(configFields);
export type CreateConfig = z.infer<typeof createConfigSchema>;

export const updateConfigSchema = z.object({
  configId: z.number().int().positive(),
  ...configFields,
});
export type UpdateConfig = z.infer<typeof updateConfigSchema>;
