import { z } from 'zod';

export const idSchema = z.coerce.number().int().positive();

/** 路径上的逗号分隔主键，如 `1,2,3` */
export const idListSchema = z
  .string()
  .trim()
  .min(1)
  .transform((value, ctx) => {
    const ids = value.split(',').map((part) => Number(part.trim()));
    if (ids.length === 0 || ids.some((id) => !Number.isInteger(id) || id <= 0)) {
      ctx.addIssue({ code: 'custom', message: '编号格式不正确' });
      return z.NEVER;
    }
    return ids;
  });

export const optionalText = z
  .string()
  .optional()
  .transform((value) => {
    const trimmed = value?.trim();
    return trimmed ? trimmed : undefined;
  });

export const optionalId = z.preprocess(
  (value) => (value === '' || value == null ? undefined : value),
  z.coerce.number().int().positive().optional(),
);

/** 0 / 1，兼容布尔 */
export const tinyFlagSchema = z
  .union([z.literal(0), z.literal(1), z.boolean()])
  .transform((value) => (value === true || value === 1 ? 1 : 0));
