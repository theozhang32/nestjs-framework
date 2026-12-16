import { z } from 'zod';

export const idSchema = z.coerce
  .number()
  .int()
  .positive()
  .meta({ description: '主键 ID', example: 1 });

/** 路径上的逗号分隔主键，如 `1,2,3` */
export const idListSchema = z
  .string()
  .trim()
  .min(1)
  .meta({ description: '逗号分隔的主键列表', example: '1,2,3' })
  .transform((value, ctx) => {
    const ids = value.split(',').map((part) => Number(part.trim()));
    if (ids.length === 0 || ids.some((id) => !Number.isInteger(id) || id <= 0)) {
      ctx.addIssue({ code: 'custom', message: '编号格式不正确' });
      return z.NEVER;
    }
    return ids;
  });

/** 可选查询文本：缺省/空串 → undefined。`.optional()` 须在 `.transform()` 之外，否则 Zod 4 会把键推断成必填的 `T | undefined`。 */
export const optionalText = z
  .string()
  .transform((value) => {
    const trimmed = value.trim();
    return trimmed ? trimmed : undefined;
  })
  .optional()
  .meta({ description: '可选文本（空串视为未传）' });

export const optionalId = z
  .preprocess(
    (value) => (value === '' || value == null ? undefined : value),
    z.coerce.number().int().positive().optional(),
  )
  .meta({ description: '可选主键 ID', example: 1 });

/** 0 / 1，兼容布尔 */
export const tinyFlagSchema = z
  .union([z.literal(0), z.literal(1), z.boolean()])
  .meta({ description: '0/1 标志（兼容布尔）', example: 1 })
  .transform((value) => (value === true || value === 1 ? 1 : 0));
