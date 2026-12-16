import { z } from 'zod';

const isAscSchema = z
  .enum(['asc', 'desc', 'ascending', 'descending'])
  .optional()
  .meta({
    description: '排序方向：asc/desc（兼容 ascending/descending）',
    example: 'asc',
  })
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
  pageNum: z.coerce
    .number()
    .int()
    .min(1)
    .default(1)
    .meta({ description: '页码', example: 1 }),
  pageSize: z.coerce
    .number()
    .int()
    .min(1)
    .default(10)
    .meta({ description: '每页条数', example: 10 }),
  orderByColumn: z
    .string()
    .trim()
    .min(1)
    .optional()
    .meta({ description: '排序列名', example: 'createTime' }),
  isAsc: isAscSchema,
});

export type PageQuery = z.infer<typeof pageQuerySchema>;
