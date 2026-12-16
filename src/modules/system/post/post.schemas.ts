import { z } from 'zod';
import { optionalText } from '../../../common/schemas/ids.js';
import { pageQuerySchema } from '../../../common/schemas/page.query.js';

export const postListQuerySchema = pageQuerySchema.extend({
  postCode: optionalText.meta({ description: '岗位编码', example: 'ceo' }),
  postName: optionalText.meta({ description: '岗位名称', example: '董事长' }),
  status: z
    .enum(['0', '1'])
    .optional()
    .meta({ description: '状态（0正常 1停用）', example: '0' }),
});

export type PostListQuery = z.infer<typeof postListQuerySchema>;

const postFields = {
  postCode: z
    .string()
    .trim()
    .min(1)
    .max(64)
    .meta({ description: '岗位编码', example: 'ceo' }),
  postName: z
    .string()
    .trim()
    .min(1)
    .max(50)
    .meta({ description: '岗位名称', example: '董事长' }),
  postSort: z.number().int().meta({ description: '显示顺序', example: 1 }),
  status: z
    .enum(['0', '1'])
    .default('0')
    .meta({ description: '状态（0正常 1停用）', example: '0' }),
  remark: z
    .string()
    .trim()
    .max(500)
    .nullable()
    .optional()
    .meta({ description: '备注' }),
};

export const createPostSchema = z.object(postFields);
export type CreatePost = z.infer<typeof createPostSchema>;

export const updatePostSchema = z.object({
  postId: z
    .number()
    .int()
    .positive()
    .meta({ description: '岗位 ID', example: 1 }),
  ...postFields,
});
export type UpdatePost = z.infer<typeof updatePostSchema>;

/** 岗位响应 */
export const postViewSchema = z.object({
  postId: z.number().int().meta({ description: '岗位 ID', example: 1 }),
  postCode: z.string().meta({ description: '岗位编码', example: 'ceo' }),
  postName: z.string().meta({ description: '岗位名称', example: '董事长' }),
  postSort: z.number().int().meta({ description: '显示顺序', example: 1 }),
  status: z
    .enum(['0', '1'])
    .meta({ description: '状态（0正常 1停用）', example: '0' }),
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
