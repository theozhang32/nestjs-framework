import { z } from 'zod';

const isAscSchema = z
  .enum(['asc', 'desc', 'ascending', 'descending'])
  .optional()
  .transform((value) => {
    if (value === 'ascending') {
      return 'asc' as const;
    }
    if (value === 'descending') {
      return 'desc' as const;
    }
    return value ?? 'asc';
  });

/** 若依分页查询：pageNum / pageSize / orderByColumn / isAsc */
export const pageQuerySchema = z.object({
  pageNum: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).default(10),
  orderByColumn: z.string().trim().min(1).optional(),
  isAsc: isAscSchema,
});

export type PageQuery = z.infer<typeof pageQuerySchema>;
